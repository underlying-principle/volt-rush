"""Build victory-ceremony layers from the roster portraits (no new faces are invented).

public/victory/<name>-fg.webp  the racer cut out of their own roster portrait
public/victory/<name>-bg.webp  garage + car with the racer painted out
public/victory/rig.js          facial + body anchor points measured on the portrait

Run from the repository root: mediapipe 0.10.21, numpy, opencv-contrib-python 4.11.
"""
import cv2, json, numpy as np, mediapipe as mp
from pathlib import Path
import importlib.util

W, H = 1920, 1080
# approximate face centre per portrait, in 0..1 frame coordinates
HEADS = {"maya": (.668, .19), "dante": (.618, .165), "elena": (.667, .168), "luca": (.652, .18),
         "amara": (.59, .19), "priya": (.625, .165), "tane": (.618, .232), "erik": (.613, .172)}

spec = importlib.util.spec_from_file_location("rd", "tools/render_drivers.py")
src = Path("tools/render_drivers.py").read_text()
ns = {}
start = src.index("SILHOUETTES = {")
depth, i = 0, src.index("{", start)
while True:
    depth += {"{": 1, "}": -1}.get(src[i], 0)
    i += 1
    if depth == 0:
        break
exec(src[start:i], ns)
SIL = ns["SILHOUETTES"]

mesh = mp.solutions.face_mesh.FaceMesh(static_image_mode=True, refine_landmarks=True)
seg = mp.solutions.selfie_segmentation.SelfieSegmentation(model_selection=0)
out = Path("public/victory"); out.mkdir(exist_ok=True)
rigs = {}
for name, (hx, hy) in HEADS.items():
    img = cv2.imread(f"public/drivers/{name}.webp")
    cx, cy = int(hx * W), int(hy * H)
    # landmarks on an upscaled head crop
    s = 340
    x0, y0 = cx - s // 2, max(0, cy - s // 2)
    crop = cv2.resize(img[y0:y0 + s, x0:x0 + s], (680, 680), interpolation=cv2.INTER_CUBIC)
    found = mesh.process(cv2.cvtColor(crop, cv2.COLOR_BGR2RGB)).multi_face_landmarks
    assert found, name
    lm = found[0].landmark
    pt = lambda k: [round((x0 + lm[k].x * s) / W, 5), round((y0 + lm[k].y * s) / H, 5)]
    # segmentation on the character half of the frame, refined with GrabCut
    lo, hi = max(0, cx - 540), min(W, cx + 540)
    part = img[:, lo:hi]
    prob = np.zeros((H, W), np.float32)
    prob[:, lo:hi] = seg.process(cv2.cvtColor(part, cv2.COLOR_BGR2RGB)).segmentation_mask
    person = prob.copy()
    if name in SIL:
        poly = (np.array(SIL[name]) * 1.92).astype(np.int32)
        hard = np.zeros((H, W), np.uint8); cv2.fillPoly(hard, [poly], 255)
        prob = np.maximum(prob, (hard > 0) * .75)
    k = lambda n: cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (n, n))
    base = (prob > .5).astype(np.uint8)
    gc = np.full((H, W), cv2.GC_BGD, np.uint8)
    gc[cv2.dilate(base, k(41)) > 0] = cv2.GC_PR_BGD
    gc[base > 0] = cv2.GC_PR_FGD
    gc[cv2.erode((prob > .9).astype(np.uint8), k(17)) > 0] = cv2.GC_FGD
    half = (W // 2, H // 2)
    small = cv2.resize(gc, half, interpolation=cv2.INTER_NEAREST)
    bgm, fgm = np.zeros((1, 65)), np.zeros((1, 65))
    cv2.grabCut(cv2.resize(img, half), small, None, bgm, fgm, 4, cv2.GC_INIT_WITH_MASK)
    mask = np.isin(small, (cv2.GC_FGD, cv2.GC_PR_FGD)).astype(np.uint8) * 255
    mask = cv2.resize(mask, (W, H), interpolation=cv2.INTER_LINEAR)
    n, lab, stats, _ = cv2.connectedComponentsWithStats((mask > 127).astype(np.uint8))
    mask = np.where(lab == 1 + np.argmax(stats[1:, cv2.CC_STAT_AREA]), mask, 0).astype(np.uint8)
    # trim same-coloured car bodywork that GrabCut can mistake for the suit
    if name in SIL:
        limit = np.zeros((H, W), np.uint8); cv2.fillPoly(limit, [(np.array(SIL[name]) * 1.92).astype(np.int32)], 255)
        grow = 61 if name == "maya" else 27
        mask = np.minimum(mask, cv2.dilate(limit, k(grow)))
    if name != "maya":  # maya holds a helmet the person model does not count as "person"
        mask = np.minimum(mask, cv2.dilate((person > .6).astype(np.uint8) * 255, k(19)))
    for x1, y1, x2, y2 in {"tane": [(.40, .63, .508, .80)], "amara": [(.42, .575, .49, .70)]}.get(name, []):
        mask[int(y1 * H):int(y2 * H), int(x1 * W):int(x2 * W)] = 0
    alpha = cv2.GaussianBlur(mask, (0, 0), 1.3)
    cv2.imwrite(f"{out}/{name}-fg.webp", np.dstack([img, alpha]), [cv2.IMWRITE_WEBP_QUALITY, 90])
    hole = cv2.dilate((mask > 40).astype(np.uint8) * 255, k(25))
    filled = cv2.inpaint(cv2.resize(img, half), cv2.resize(hole, half, interpolation=cv2.INTER_NEAREST), 7, cv2.INPAINT_TELEA)
    filled = cv2.resize(cv2.GaussianBlur(filled, (0, 0), 2.5), (W, H))
    soft = (cv2.GaussianBlur(hole, (0, 0), 6) / 255.)[..., None]
    bg = (filled * soft + img * (1 - soft)).astype(np.uint8)
    cv2.imwrite(f"{out}/{name}-bg.webp", bg, [cv2.IMWRITE_WEBP_QUALITY, 86])
    rigs[name] = {"eyeL": [pt(33), pt(159), pt(133), pt(145)], "eyeR": [pt(362), pt(386), pt(263), pt(374)],
                  "mouth": [pt(61), pt(13), pt(291)], "brow": [pt(105), pt(334)], "chin": pt(152), "top": pt(10), "nose": pt(1)}
    prev = cv2.addWeighted(img, .35, np.zeros_like(img), 0, 0)
    a = alpha[..., None] / 255.
    cv2.imwrite(f"/tmp/view/{name}-cut.jpg", cv2.resize((img * a + np.array([0, 160, 0]) * (1 - a)).astype(np.uint8), (640, 360)))
    print(name, "ok", round(float((mask > 127).mean()), 3))
(out / "rig.js").write_text("// Generated by tools/build_victory.py\nexport const rigs=" + json.dumps(rigs, separators=(",", ":")) + ";\n")
