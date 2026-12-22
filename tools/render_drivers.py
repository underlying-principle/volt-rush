"""Render the roster portraits in a stylized, shaded game-art finish.

Run from the repository root with Python, NumPy and OpenCV installed.
The original scene images remain untouched. Coordinates use a 1000 x 562.5
reference frame and describe the visible driver silhouette.
"""
from pathlib import Path
import cv2
import numpy as np

ROOT = Path(__file__).resolve().parents[1]
PUBLIC = ROOT / "public"
OUTPUT = PUBLIC / "drivers"

SILHOUETTES = {
    "maya": [
        (631, 29),(651, 19),(675, 20),(694, 29),(709, 45),(723, 62),
        (732, 89),(739, 119),(741, 150),(750, 184),(752, 218),
        (746, 250),(766, 264),(787, 277),(802, 291),(810, 317),
        (814, 348),(809, 378),(801, 411),(791, 450),(780, 483),
        (765, 521),(745, 544),(745, 563),(530, 563),(531, 547),
        (496, 541),(474, 532),(462, 519),(456, 496),(453, 471),
        (454, 450),(463, 419),(474, 383),(489, 343),(500, 311),
        (514, 285),(531, 268),(553, 258),(581, 251),(593, 242),
        (593, 225),(583, 205),(578, 183),(574, 157),(572, 126),
        (573, 103),(580, 80),(592, 61),(609, 45)
    ],
    "dante": [
        (579, 87),(586, 67),(598, 52),(613, 43),(632, 37),(650, 35),
        (671, 38),(688, 48),(697, 63),(703, 83),(704, 116),
        (710, 127),(711, 145),(708, 161),(703, 172),(700, 199),
        (708, 216),(717, 231),(742, 240),(767, 251),(795, 266),
        (812, 281),(822, 300),(829, 325),(831, 354),(825, 388),
        (817, 420),(808, 451),(795, 479),(778, 503),(768, 530),
        (764, 563),(535, 563),(539, 539),(503, 532),(472, 524),
        (447, 514),(437, 502),(432, 482),(432, 460),(438, 434),
        (450, 404),(463, 367),(478, 333),(492, 297),(504, 274),
        (523, 259),(553, 247),(581, 239),(599, 230),(603, 213),
        (594, 197),(586, 180),(581, 161),(576, 151),(574, 133),
        (578, 121)
    ],
    "elena": [
        (610, 37),(628, 27),(650, 23),(673, 25),(693, 33),(707, 44),
        (719, 57),(729, 74),(734, 94),(738, 112),(738, 137),
        (735, 157),(735, 180),(729, 202),(724, 222),(728, 237),
        (745, 250),(766, 260),(793, 275),(813, 291),(825, 311),
        (832, 339),(835, 372),(838, 409),(837, 449),(834, 487),
        (829, 522),(817, 563),(490, 563),(466, 553),(452, 538),
        (446, 519),(442, 491),(440, 460),(442, 427),(449, 391),
        (457, 357),(468, 325),(482, 296),(502, 275),(528, 263),
        (556, 254),(583, 247),(593, 232),(590, 215),(582, 195),
        (576, 177),(572, 155),(569, 138),(570, 114),(574, 92),
        (581, 73),(592, 54)
    ],
    "luca": [
        (594, 64),(606, 46),(624, 34),(646, 27),(666, 23),(687, 29),
        (706, 38),(722, 51),(736, 70),(744, 92),(747, 115),
        (743, 140),(739, 160),(733, 180),(730, 200),(721, 220),
        (728, 235),(748, 244),(775, 256),(805, 271),(826, 289),
        (838, 310),(844, 335),(847, 365),(842, 396),(834, 429),
        (824, 462),(810, 493),(794, 519),(786, 543),(786, 563),
        (551, 563),(549, 539),(511, 531),(479, 523),(463, 509),
        (458, 489),(460, 462),(467, 434),(478, 402),(488, 370),
        (502, 335),(516, 302),(530, 280),(552, 265),(580, 254),
        (605, 245),(617, 230),(613, 215),(603, 194),(596, 173),
        (590, 156),(586, 138),(588, 119),(583, 101),(584, 82)
    ],
}
FACE_FEATURES = {
    "maya": (637, 152, 202),
    "dante": (630, 133, 190),
    "elena": (642, 143, 200),
    "luca": (656, 137, 194),
}

def draw_face_planes(image, name, scale):
    """Add clean painted planes and ink accents around the facial features."""
    cx, ey, my = FACE_FEATURES[name]
    image = image.astype(np.float32)
    h, w = image.shape[:2]
    def curve(start, *segments):
        points = [np.array(start, dtype=float)]
        for segment in segments:
            if len(segment) == 2:
                points.append(np.array(segment, dtype=float))
            else:
                p0 = points[-1]
                p1, p2, p3 = np.array(segment, dtype=float).reshape(3, 2)
                for t in np.linspace(0, 1, 17)[1:]:
                    points.append((1-t)**3*p0 + 3*(1-t)**2*t*p1 +
                                  3*(1-t)*t*t*p2 + t**3*p3)
        return np.array(points)
    def paint(points, rgb, opacity, stroke=0):
        # Work in a small region around the head.
        x0, y0 = max(0, int((cx-85)*scale[0])), int((ey-75)*scale[1])
        x1, y1 = min(w, int((cx+85)*scale[0])), min(h, int((my+55)*scale[1]))
        pts = np.rint((points + [cx, ey]) * scale - [x0, y0]).astype(np.int32)
        mask = np.zeros((y1-y0, x1-x0), np.uint8)
        if stroke:
            cv2.polylines(mask, [pts], False, 255, max(1, round(stroke*scale[0])), cv2.LINE_AA)
        else:
            cv2.fillPoly(mask, [pts], 255, cv2.LINE_AA)
        a = (mask.astype(np.float32) * (opacity/255))[..., None]
        col = np.array(rgb[::-1], np.float32)
        region = image[y0:y1, x0:x1]
        region[:] = region*(1-a) + col*a
    # Broad, angular cheek and forehead planes.
    paint(curve((-49, 12), (-38, 9), (-16, 17), (-30, 27), (-45, 22)),
          (239, 166, 118), .15)
    paint(curve((15, 17), (33, 9), (52, 12), (43, 24), (28, 28)),
          (255, 190, 133), .18)
    paint(curve((-29, -36), (-11, -44), (18, -42), (30, -32),
                (12, -28), (-15, -28)), (255, 191, 142), .10)
    # The eyelids follow the original portraits' eye lines.
    for ex in (-28, 28):
        paint(curve((ex-14, 0), (ex-7, -7, ex+4, -8, ex+14, -1),
                    (ex+7, -4, ex-5, -5, ex-14, 0)),
              (43, 29, 30), .62)
        paint(curve((ex-11, 5), (ex-4, 8, ex+5, 8, ex+11, 3)),
              (104, 57, 47), .35, 0.9)
        paint(curve((ex-3, -1), (ex, -2), (ex+1, 0), (ex-2, 1)),
              (255, 228, 184), .45)
    paint(curve((-3, 5), (1, 8), (0, 24), (-5, 29), (-7, 26)),
          (255, 195, 148), .19)
    paint(curve((-9, 30), (-5, 33, 0, 34, 4, 32), (9, 30)),
          (92, 47, 38), .40, 1.0)
    lip = my-ey
    paint(curve((-17, lip), (-10, lip-3, -5, lip-5, 0, lip-3),
                (5, lip-5, 12, lip-2, 17, lip), (7, lip+1, -7, lip+2, -17, lip)),
          (111, 52, 49), .32)
    paint(curve((-16, lip), (-7, lip+1, 6, lip+1, 16, lip)),
          (75, 35, 32), .48, 1.0)
    paint(curve((-7, lip+5), (0, lip+7, 5, lip+6, 9, lip+4)),
          (255, 176, 139), .28, 1.0)
    return image

def render(name):
    source = cv2.imread(str(PUBLIC / f"{name}.jpg"))
    if source is None:
        raise FileNotFoundError(name)
    width, height = 1920, 1080
    scene = cv2.resize(source, (width, height), interpolation=cv2.INTER_AREA)
    scale = np.array([width / 1000, height / 562.5])
    polygon = np.rint(np.array(SILHOUETTES[name]) * scale).astype(np.int32)
    mask = np.zeros((height, width), np.uint8)
    cv2.fillPoly(mask, [polygon], 255)
    # Refine the narrow boundary band using the original image colors.
    kernel = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (13, 13))
    inside = cv2.erode(mask, kernel)
    outside = cv2.dilate(mask, kernel)
    labels = np.where(inside > 0, cv2.GC_FGD,
             np.where(outside > 0, cv2.GC_PR_FGD, cv2.GC_BGD)).astype(np.uint8)
    bg, fg = np.zeros((1, 65), np.float64), np.zeros((1, 65), np.float64)
    cv2.grabCut(scene, labels, None, bg, fg, 3, cv2.GC_INIT_WITH_MASK)
    alpha = ((labels == cv2.GC_FGD) | (labels == cv2.GC_PR_FGD)).astype(np.float32)
    alpha = cv2.GaussianBlur(alpha, (5, 5), 0.85)

    # Smooth fine photographic texture while retaining the major forms.
    small = cv2.resize(scene, (1440, 810), interpolation=cv2.INTER_AREA)
    smooth = cv2.bilateralFilter(small, 9, 35, 12)
    smooth = cv2.bilateralFilter(smooth, 9, 35, 12)
    # Broad color planes and fine ink contours give the portraits a
    # graphic game-art finish while keeping their individual features.
    color = smooth.astype(np.float32)
    planes = np.floor(color / 12 + 0.5) * 12
    color = color * 0.48 + planes * 0.52
    gray = cv2.cvtColor(smooth, cv2.COLOR_BGR2GRAY)
    contours = cv2.Canny(gray, 65, 145)
    contours = cv2.GaussianBlur(contours, (3, 3), 0.7).astype(np.float32) / 255
    sy, sx = np.mgrid[0:810, 0:1440].astype(np.float32)
    sx, sy = sx / 1.44, sy / 1.44
    face_x, eye_y, mouth_y = FACE_FEATURES[name]
    face = np.clip((1 - ((sx-face_x)/71)**2 - ((sy-(eye_y+28))/98)**2)*5, 0, 1)
    features = np.maximum(
        np.exp(-((sy-eye_y)/12)**4),
        np.exp(-((sy-mouth_y)/10)**4))
    # Suppress stray texture lines on skin while retaining the facial features.
    ink = contours * (1 - face * (0.83 - 0.60 * features))
    color *= (1 - 0.44 * ink[..., None])
    painted = cv2.resize(color, (width, height), interpolation=cv2.INTER_CUBIC)

    # Slightly enlarge the eyes, as in a stylized character model.
    # The smooth falloff keeps the surrounding face continuous.
    yy, xx = np.mgrid[0:height, 0:width].astype(np.float32)
    x, y = xx / scale[0], yy / scale[1]
    mx, my = xx.copy(), yy.copy()
    for eye_x in (face_x-28, face_x+28):
        dx, dy = x-eye_x, y-eye_y
        falloff = np.exp(-1.8*((dx/21)**2 + (dy/12)**2))
        mx -= dx * falloff * .055 * scale[0]
        my -= dy * falloff * .12 * scale[1]
    painted = cv2.remap(painted, mx.astype(np.float32), my.astype(np.float32),
                        cv2.INTER_LINEAR, borderMode=cv2.BORDER_REFLECT)

    if name in ("maya", "elena"):
        # Shape the suit's two chest panels with soft, restrained volume.
        # Keep the crossed arms and the surrounding scene stationary.
        cx = 644 if name == "maya" else 647
        cy = 367 if name == "maya" else 377
        dx_total = np.zeros_like(x)
        dy_total = np.zeros_like(y)
        shade = np.zeros_like(x)
        for center in (cx - 43, cx + 43):
            dx, dy = x - center, y - cy
            radius = (dx / 43) ** 2 + (dy / 47) ** 2
            volume = np.exp(-1.65 * radius)
            dx_total += dx * volume * 0.24
            dy_total += (dy * 0.18 + 2.0) * volume
            shade += 0.10 * np.exp(-2 * ((dx / 35) ** 2 + ((dy + 13) / 32) ** 2))
            shade -= 0.13 * np.exp(-2 * ((dx / 38) ** 2 + ((dy - 32) / 12) ** 2))
        # Limit the deformation to the garment, above the forearms.
        gate = np.clip((425 - y) / 16, 0, 1) * np.clip((y - 290) / 20, 0, 1)
        mx = (xx - dx_total * scale[0] * gate).astype(np.float32)
        my = (yy - dy_total * scale[1] * gate).astype(np.float32)
        painted = cv2.remap(painted, mx, my, cv2.INTER_LINEAR,
                            borderMode=cv2.BORDER_REFLECT)
        painted *= (1 + (shade * gate)[..., None])

    painted = draw_face_planes(painted, name, scale)
    # A fine ink edge separates the suit from the photographic pit lane.
    inset = cv2.erode(alpha, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (5, 5)))
    rim = np.clip(alpha-inset, 0, 1) * np.clip((y-225)/30, 0, 1)
    painted *= (1 - .48 * rim[..., None])
    result = scene.astype(np.float32) * (1 - alpha[..., None]) + painted * alpha[..., None]
    result = np.clip(result, 0, 255).astype(np.uint8)
    cv2.imwrite(str(OUTPUT / f"{name}.webp"), result, [cv2.IMWRITE_WEBP_QUALITY, 94])
    # Match the original roster card framing, using the same rendered driver.
    left = {"maya": 1320, "dante": 1290, "elena": 1310, "luca": 1370}[name]
    factor = width / 2720
    x0, y0, side = round(left * factor), round(24 * factor), round(860 * factor)
    card = result[y0:y0+side, x0:x0+side]
    cv2.imwrite(str(OUTPUT / f"{name}-card.webp"),
                cv2.resize(card, (420, 420), interpolation=cv2.INTER_AREA),
                [cv2.IMWRITE_WEBP_QUALITY, 94])

if __name__ == "__main__":
    OUTPUT.mkdir(parents=True, exist_ok=True)
    for driver in SILHOUETTES:
        render(driver)
        print(f"Rendered {driver}", flush=True)
