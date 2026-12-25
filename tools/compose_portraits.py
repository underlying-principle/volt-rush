"""Fit the four new roster source renders onto the 1920x1080 roster frame.

Run from the repository root (NumPy + OpenCV). Sources live in tools/portraits/.
"""
import cv2, numpy as np

W, H = 1920, 1080

def smooth(a, b, x):
    t = np.clip((x - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)

def cover(img, top=0.0):
    s = max(W / img.shape[1], H / img.shape[0])
    r = cv2.resize(img, None, fx=s, fy=s, interpolation=cv2.INTER_LANCZOS4)
    y = int((r.shape[0] - H) * top)
    x = (r.shape[1] - W) // 2
    return r[y:y + H, x:x + W]

def tall(img, head_x, target_x=0.64, height=1220):
    """Portrait-orientation render: place on the right, extend both sides into the garage."""
    s = height / img.shape[0]
    r = cv2.resize(img, None, fx=s, fy=s, interpolation=cv2.INTER_LANCZOS4)[:H]
    w = r.shape[1]
    x0 = int(W * target_x - head_x * w)
    left, right = x0, W - x0 - w
    ext = cv2.copyMakeBorder(r, 0, 0, left, max(right, 0), cv2.BORDER_REFLECT_101)[:, :W]
    soft = cv2.GaussianBlur(ext, (0, 0), 9)
    X = np.arange(W)[None, :, None].astype(float)
    inside = smooth(x0, x0 + 130, X) * (1 - smooth(x0 + w - 40, x0 + w, X))
    out = ext * inside + soft * (1 - inside)
    # fall into shadow toward the frame edges, like the rest of the roster
    shade = (0.12 + 0.88 * smooth(x0 - 420, x0 + 120, X)) * (1 - 0.35 * smooth(x0 + w, W, X))
    return np.clip(out * shade, 0, 255).astype(np.uint8)

for name in ["amara", "priya", "tane", "erik"]:
    src = cv2.imread(f"tools/portraits/{name}.jpg")
    out = tall(src, 0.55) if src.shape[0] > src.shape[1] else cover(src, 0.08)
    cv2.imwrite(f"public/drivers/{name}.webp", out, [cv2.IMWRITE_WEBP_QUALITY, 92])
