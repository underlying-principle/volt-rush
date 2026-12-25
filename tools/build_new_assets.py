"""Card, face crop, scene still and steering-grip art for amara, priya, tane, erik.

Run after compose_portraits.py and build_victory.py.
"""
import cv2, json, re, numpy as np

rigs = json.loads(re.search(r"rigs=(\{.*\});", open("public/victory/rig.js").read()).group(1))
GLOVE = {"amara": (255, 122, 24), "priya": (224, 40, 150), "tane": (24, 176, 96), "erik": (214, 222, 236)}

def square(img, cx, cy, s):
    pad = cv2.copyMakeBorder(img, s, s, s, s, cv2.BORDER_REPLICATE)
    x, y = int(cx - s / 2) + s, int(cy - s / 2) + s
    return cv2.resize(pad[y:y + s, x:x + s], (420, 420), interpolation=cv2.INTER_LANCZOS4)

grip = cv2.imread("public/grip-maya.webp", cv2.IMREAD_UNCHANGED)
hsv = cv2.cvtColor(grip[..., :3], cv2.COLOR_BGR2HSV).astype(float)
gold = np.clip((hsv[..., 1] - 70) / 60, 0, 1) * ((hsv[..., 0] > 12) & (hsv[..., 0] < 36))
# leave the wheel's 12 o'clock stripe to the in-game trim tint
for name, rgb in GLOVE.items():
    img = cv2.imread(f"public/drivers/{name}.webp")
    r = rigs[name]
    cx = (r["top"][0] + r["chin"][0]) / 2 * 1920
    cy = (r["top"][1] + r["chin"][1]) / 2 * 1080
    face = (r["chin"][1] - r["top"][1]) * 1080
    cv2.imwrite(f"public/{name}-face.jpg", square(img, cx, cy, int(face * 2.1)), [cv2.IMWRITE_JPEG_QUALITY, 93])
    cv2.imwrite(f"public/drivers/{name}-card.webp", square(img, cx, cy + face * .35, int(face * 2.7)), [cv2.IMWRITE_WEBP_QUALITY, 90])
    big = cv2.resize(img, (2720, 1530), interpolation=cv2.INTER_LANCZOS4)
    cv2.imwrite(f"public/{name}.jpg", big, [cv2.IMWRITE_JPEG_QUALITY, 84])
    value = np.clip(hsv[..., 2] / 215, 0, 1.15)[..., None]
    paint = np.clip(np.array(rgb[::-1]) * value, 0, 255)
    out = grip.copy()
    out[..., :3] = (paint * gold[..., None] + grip[..., :3] * (1 - gold[..., None])).astype(np.uint8)
    cv2.imwrite(f"public/grip-{name}.webp", out, [cv2.IMWRITE_WEBP_QUALITY, 92])
