"""Rebuild the four Volt Rush portrait meshes from the repository root.

Offline asset tool only. Python 3.11, mediapipe 0.10.21, numpy 1.26.4,
scipy 1.17.1 and opencv-python-headless 4.11.0.86. Coordinates outside
visible facial landmarks are inferred, not measured from additional photos.
"""

import cv2, numpy as np, mediapipe as mp, json
from scipy.interpolate import LinearNDInterpolator as interp
from scipy.ndimage import gaussian_filter

m = mp.solutions.face_mesh.FaceMesh(static_image_mode=True)
names = ["maya", "dante", "elena", "luca", "amara", "priya", "tane", "erik"]
female = (0, 2, 4, 5)
# Keep the original four reconstructions byte-for-byte; append any that are missing.
previous = open("public/heads.js").read()
models = json.loads(previous[previous.index("=") + 1 : previous.rindex(";")])[:4]
for i, n in enumerate(names):
    if i < len(models):
        continue
    img = cv2.imread("public/" + n + "-face.jpg")[:, :, ::-1].copy()
    f = m.process(img).multi_face_landmarks[0]
    p = np.array([[l.x, l.y, l.z] for l in f.landmark]) * 250
    mid = (p[234] + p[454]) / 2
    right = p[454] - p[234]
    right /= np.linalg.norm(right)
    down = p[152] - p[10]
    down[2] = 0
    back = np.cross(right, down)
    back /= np.linalg.norm(back)
    rot = np.array([right, np.cross(back, right), back])
    q = (p - mid) @ rot.T
    scale = [84, 89, 83, 88, 84, 83, 91, 88][i] / q[454, 0]
    q *= scale
    q[:, 1] -= q[152, 1] - 111
    # Cylindrical parameterization around the inter-aural axis, millimetres
    q[:, 2] *= 0.94
    A, Y = np.meshgrid(np.linspace(-180, 180, 1025), np.linspace(-142, 112, 513))
    ang = np.radians(A)
    ab = abs(A)
    rows = np.array(
        [
            [-142, 0, 0, 0],
            [-137, 33, 34, 41],
            [-127, 55, 56, 70],
            [-110, 74, 77, 91],
            [-90, 86, 90, 105],
            [-65, 90, 96, 112],
            [-40, 89, 96, 113],
            [0, 86, 93, 109],
            [30, 81, 90, 98],
            [54, 76, 84, 80],
            [72, 67, 79, 60],
            [91, 49, 76, 15],
            [104, 27, 71, 2],
            [112, 0, 63, 0],
        ]
    )
    w, d, r = [np.interp(Y, rows[:, 0], col) for col in rows.T[1:]]
    base = 1 / np.sqrt(
        (np.sin(ang) / np.maximum(w, 0.1)) ** 2
        + (np.cos(ang) / np.maximum(np.where(ab < 90, d, r), 0.1)) ** 2
    )

    def fade(x):
        return np.clip(x, 0, 1)

    # Interpolate the measured surface, blending to the cranium at the perimeter
    x, y, z = q.T
    a = np.degrees(np.arctan2(x, -z))
    rad = np.hypot(x, z)
    points = list(zip(a, y))
    values = list(rad)
    for j in range(0, 513, 12):
        for k in range(0, 1025, 16):
            if (
                abs(A[j, k]) > 100
                or Y[j, k] < q[10, 1] - 22
                or Y[j, k] > 110
                or (Y[j, k] > 68 and ab[j, k] > 80)
            ):
                points.append((A[j, k], Y[j, k]))
                values.append(base[j, k])
    dist = interp(points, values, fill_value=0)(A, Y)
    mix = fade((Y + 132) / 34) * fade((121 - ab) / 30) * fade((112 - Y) / 4)
    dist = gaussian_filter(dist * mix + base * (1 - mix), 1.4)
    X = np.sin(ang) * dist
    Z = -np.cos(ang) * dist
    # Project the portrait onto the mesh. Mirror the more exposed cheek only on the far temple.
    sx = fade((-A - 21) / 21) if i < 4 else fade((-A + 3) / 10)  # turned heads: mirror the clear side

    def project(x):
        return (
            np.stack([x, Y + ((p - mid) @ rot.T)[152, 1] * scale - 111, Z / 0.94], -1)
            / scale
        ) @ rot + mid

    uv = project(X)

    def sample(u, v):
        return cv2.remap(
            img,
            (u * 1.68).astype("f"),
            (v * 1.68).astype("f"),
            cv2.INTER_CUBIC,
            borderMode=cv2.BORDER_REFLECT,
        )

    tex = sample(*uv[:, :, :2].transpose(2, 0, 1)).astype(float)
    mir = sample(*project(-X)[:, :, :2].transpose(2, 0, 1))
    tex += (mir - tex) * sx[..., None]
    # Continue the side of the face across the temples, then blend to hair.
    edge = [164, 171, 174, 164, 168, 168, 172, 170][i]
    ear = [176, 179, 184, 172, 178, 180, 178, 180][i]
    ey = [122, 111, 117, 115, 117, 117, 114, 114][i]
    cheek = [150, 154, 159, 154, 154, 156, 154, 156][i]
    side = (
        sample(
            cheek + 4 * np.sin(ang * 4 + Y * 0.02), ey + 10 + np.clip(Y * 0.21, -22, 12)
        )
        * 0.86
    )
    blend = fade((ab - 43) / 23) * fade((Y + 76) / 28)
    tex += (side - tex) * blend[..., None]
    if i not in female:
        beard = sample(edge - 15 + np.cos(ang * 3) * 6, ey + 40 + np.sin(Y * 0.61) * 4)
        tex += (beard - tex) * (
            fade((Y - 27 - (90 - ab) * 0.66) / 14) * fade((ab - 38) / 20)
        )[..., None]
    hairline = (
        [-78, -86, -78, -83, -80, -79, -84, -86][i]
        + fade((ab - 24) / 36) * 42
        + fade((ab - 60) / 35) * 73
        + fade((ab - 95) / 28) * 43
    )
    hairmix = np.maximum(
        fade((hairline - Y) / 10) * fade((ab - 34) / 21),
        np.maximum(fade((ab - 88) / 12), fade((-Y - 100) / 14)),
    )
    rng = np.random.default_rng(i)
    rnd = rng.normal(size=A.shape)

    def texture(v, h):
        t = gaussian_filter(rnd, (v, h))
        return t / t.std()

    if i in female:
        strand = texture(0.6, 13) * 0.16 + texture(2, 21) * 0.12 + texture(6, 43) * 0.13
        strand = cv2.remap(
            strand,
            (A * 1024 / 360 + 512).astype("f"),
            (
                (Y + 142) * 2 - 65 * np.cos(ang + 1) - 10 * np.sin(ang * 4 + Y * 0.03)
            ).astype("f"),
            cv2.INTER_LINEAR,
            borderMode=cv2.BORDER_REFLECT,
        )
    else:
        strand = (
            texture(0.7, 0.8) * 0.18 + texture(1.7, 2) * 0.23 + texture(4, 4) * 0.15
        )
    hair = (
        np.array([[36, 28, 26], [30, 24, 23], [96, 59, 36], [39, 29, 22], [24, 18, 17], [27, 20, 19], [25, 21, 20], [164, 135, 92]])[i]
        * (1 + strand[..., None])
        * (1 - 0.27 * fade((Y + 50) / 80))[..., None]
    )
    hairmix = np.maximum(hairmix, fade((ab - 70) / 17) * fade((-Y + 4) / 12))
    tex += (hair - tex) * hairmix[..., None]
    # ears sampled from visible side
    e = ((ab - 91) / 9) ** 2 + ((Y - 5) / 27) ** 2
    em = fade((1 - e) * 6)
    ears = sample(ear + (ab - 91) * 0.69, ey + (Y - 5) * 0.57)
    tex += (ears * 0.78 - tex) * em[..., None]
    tex *= (1 - 0.19 * fade((ab - 35) / 60))[..., None]
    X += np.sign(X) * np.maximum(0, 1 - e) ** 0.5 * 10
    # subtle hair silhouette variation
    noise = (
        (4.2 if i == 3 else 1.4)
        * np.sin(ang * 19 + Y * 0.17)
        * np.cos(ang * 7 - Y * 0.33)
        * hairmix
    )
    noise += hairmix * [6, 3, 8, 15, 7, 7, 10, 6][i] * fade((50 - Y) / 45)
    X += noise * np.sin(ang)
    Z -= noise * np.cos(ang)
    xyz = np.stack([X, -Y + fade((-Y - 66) / 76) * [12, 4, 14, 23, 11, 11, 20, 9][i], Z], -1)[::8, ::8]
    xyz[0] = [0, 142 + [12, 4, 14, 23, 11, 11, 20, 9][i], 0]
    xyz[-1] = [0, -112, -49]
    xyz[:, -1] = xyz[:, 0]
    models.append(np.rint(xyz).astype(int).flatten().tolist())
    cv2.imwrite(
        "public/" + n + "-head.webp",
        np.clip(tex[:, :, ::-1], 0, 255).astype("uint8"),
        [cv2.IMWRITE_WEBP_QUALITY, 94],
    )
open("public/heads.js", "w").write(
    "// 129 x 65 cylindrical portrait reconstructions, XYZ millimetres; order matches cockpit.js.\nexport const heads="
    + json.dumps(models, separators=(",", ":"))
    + ";\n"
)
m.close()
