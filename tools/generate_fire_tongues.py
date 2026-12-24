"""Procedural 4x4 emissive flame-tongue flipbook generator for VOLT RUSH crash VFX.

Produces 16 burn-progression tiles (1024x1024 PNG, 256px tiles) with slender upward-licking
tongues rooted at the tile bottom, clean black margins (no edge bleeding), turbulent advection,
and hot amber-gold roots -> vivid orange bodies -> deep red-orange cooling tips.

Texture values are encoded as sRGB PNG (Three.js texture uses SRGBColorSpace so GPU decodes to
our exact intended linear intensities).
"""
from pathlib import Path
import math
import numpy as np
from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "public" / "vfx-fire-sheet.png"


def hash2(ix, iy, seed):
    n = (ix.astype(np.int64) * 374761393 + iy.astype(np.int64) * 668265263 + int(seed) * 1442695041) & 0xFFFFFFFF
    n = ((n ^ (n >> 13)) * 1274126177) & 0xFFFFFFFF
    return ((n ^ (n >> 16)) & 0xFFFFFFFF) / 4294967295.0


def vnoise(x, y, seed=0):
    ix = np.floor(x).astype(np.int64)
    iy = np.floor(y).astype(np.int64)
    fx = x - ix
    fy = y - iy
    ux = fx * fx * fx * (fx * (fx * 6 - 15) + 10)
    uy = fy * fy * fy * (fy * (fy * 6 - 15) + 10)
    a = hash2(ix, iy, seed)
    b = hash2(ix + 1, iy, seed)
    c = hash2(ix, iy + 1, seed)
    d = hash2(ix + 1, iy + 1, seed)
    return (a * (1 - ux) + b * ux) * (1 - uy) + (c * (1 - ux) + d * ux) * uy


def fbm_advect(x, y, scroll, seed):
    # Multi-octave value noise scrolled upward at different speeds -> rising turbulent tongues
    s = np.zeros_like(x)
    amp, freq, tot = 0.52, 1.0, 0.0
    for o in range(5):
        s += amp * vnoise(x * freq * 5.2 + o * 7.1, y * freq * 3.8 - scroll * freq * (1.0 + o * 0.22) + o * 3.3, seed + o * 31)
        tot += amp
        amp *= 0.52
        freq *= 2.13
    return s / tot


def smoothstep(a, b, x):
    t = np.clip((x - a) / (b - a), 0.0, 1.0)
    return t * t * (3 - 2 * t)


def make_tile(f, N=256):
    u = f / 15.0  # burn progression 0..1
    yy, xx = np.mgrid[0:N, 0:N].astype(np.float64)
    # Convert pixel rows (0 top) to flame coordinates: x in [-1,1], y in [0,1] upward from root
    x = (xx + 0.5) / N * 2.0 - 1.0
    y = 1.0 - (yy + 0.5) / N

    # Rising domain warp scroll (flame motion upward over particle lifetime)
    scroll = u * 7.5 + 1.3
    warp_x = (fbm_advect(x * 1.3, y, scroll * 0.7, 101) - 0.5) * (0.42 + 0.55 * y)
    xw = x + warp_x

    # Global height envelope: ignition -> roaring -> breakup/dissipation
    H = (0.52 + 0.40 * math.sin(min(u, 0.5) / 0.5 * math.pi * 0.62)) * (1.0 - 0.28 * max(0.0, (u - 0.55) / 0.45))
    fade = (0.35 + 0.65 * smoothstep(0.0, 0.10, u)) * (1.0 - 0.82 * smoothstep(0.68, 1.0, u))

    dens = np.zeros_like(x)
    # Three primary licking tongues with distinct heights, widths and curling trajectories
    tongues = [
        (0.00, 0.27, 1.00, 0.31, 0.0),   # x0, base width, height factor, sway amp, phase offset
        (-0.26, 0.20, 0.78, 0.28, 2.1),
        (0.27, 0.19, 0.86, 0.26, 4.0),
        (0.12, 0.14, 1.06, 0.34, 5.3),
    ]
    core_dens = np.zeros_like(x)
    for idx, (x0, w0, hf, sway, ph) in enumerate(tongues):
        # Per-frame breathing of individual tongue heights (retract & extend)
        h = H * hf * (0.80 + 0.26 * math.sin(u * 13.0 + ph * 2.3) + 0.12 * math.sin(u * 29.0 + ph))
        h = max(0.08, h)
        yn = np.clip(y / h, 0.0, 1.4)
        # Sway/curl displacement increases toward tip (vortex shedding)
        cx = x0 * (1.0 + 0.6 * y) + sway * (np.sin(y * 6.2 - u * 16.0 + ph) - math.sin(-u * 16.0 + ph) * 0.35) * (y ** 1.45)
        # Width tapers from rounded base to sharp licking tip
        w = w0 * np.power(np.maximum(1.0 - yn, 0.0), 0.78) * (0.82 + 0.32 * np.exp(-((y - 0.10) / 0.14) ** 2)) + 0.004
        d = np.abs(xw - cx) / w
        # Tongue envelope cuts off sharply above h (tapering tip) and below root
        t_env = np.exp(-np.power(d, 1.85) * 1.5) * (y < h).astype(np.float64) * smoothstep(0.0, 0.045, y)
        # Elongate tip filaments with upward-advected turbulence
        n = fbm_advect(xw * (2.2 + idx * 0.4), y, scroll * 1.15, 500 + idx * 77)
        t_d = t_env * (0.28 + 1.45 * n)
        dens = np.maximum(dens * 0.62 + t_d * 0.38, t_d * (0.86 if idx == 0 else 0.72))
        core_dens = np.maximum(core_dens, t_env * smoothstep(0.55, 0.88, n))

    # Sharp gas-like turbulent edges (hard soot pockets & separated tongues at high y)
    fine = fbm_advect(xw * 4.2, y * 1.4, scroll * 1.8, 999)
    shaped = smoothstep(0.22, 0.68, dens * (0.62 + 0.72 * fine))
    # Break upper half into thin separated filaments as burn progresses
    breakup = smoothstep(0.15, 0.72, u) * (y ** 0.8)
    filaments = smoothstep(0.38 + 0.18 * breakup, 0.72, dens * (0.5 + 0.8 * fine))
    alpha_mask = shaped * (1.0 - 0.52 * breakup) + filaments * (0.52 * breakup)
    alpha_mask *= fade

    # Clean margins: never touch tile borders
    border = smoothstep(1.0, 0.80, np.abs(x)) * smoothstep(1.0, 0.88, y)
    alpha_mask *= border
    alpha_mask = np.clip(alpha_mask, 0.0, 1.0)

    # Temperature field: hottest at lower dense core, cooling toward tips & edges
    temp = np.clip(1.18 - 0.62 * np.clip(y / max(H, 0.15), 0, 1.4) + 0.42 * (core_dens - 0.45) - 0.28 * (1 - np.clip(dens, 0, 1)), 0.0, 1.3)
    temp = np.clip(temp, 0.0, 1.0)

    # Linear HDR color ramp (amber-gold core, vivid orange mid, deep red-orange tips)
    # Stops: 0 -> (0.95,0.055,0.004); 0.45 -> (1.25,0.26,0.014); 0.78 -> (1.45,0.62,0.055); 1.0 -> (1.55,0.95,0.24)
    r = np.interp(temp, [0.0, 0.45, 0.78, 1.0], [0.95, 1.25, 1.45, 1.55])
    g = np.interp(temp, [0.0, 0.45, 0.78, 1.0], [0.055, 0.26, 0.62, 0.95])
    b = np.interp(temp, [0.0, 0.45, 0.78, 1.0], [0.004, 0.014, 0.055, 0.24])

    # Emission strength scales with local density; soft highlight compression avoids white blowout in additive stack
    strength = alpha_mask * (0.55 + 0.65 * core_dens)
    lin_r = r * strength
    lin_g = g * strength
    lin_b = b * strength
    # Soft shoulder per-channel so peak linear R stays <= 0.94 (GPU sRGB decode gives our exact linear values)
    def comp(v):
        return np.where(v > 0.5, 0.5 + 0.44 * (1.0 - np.exp(-(v - 0.5) / 0.44)), v) / 0.94
    lr, lg, lb = comp(lin_r), comp(lin_g), comp(lin_b)
    # Linear -> sRGB
    def to_srgb(c):
        c = np.clip(c, 0.0, 1.0)
        return np.where(c <= 0.0031308, c * 12.92, 1.055 * np.power(c, 1 / 2.4) - 0.055)
    out = np.stack([to_srgb(lr), to_srgb(lg), to_srgb(lb)], axis=-1)
    return (np.clip(out, 0, 1) * 255 + 0.5).astype(np.uint8)


def main():
    S = 256
    sheet = np.zeros((S * 4, S * 4, 4), dtype=np.uint8)
    sheet[:, :, 3] = 255
    for f in range(16):
        row, col = divmod(f, 4)
        sheet[row * S:(row + 1) * S, col * S:(col + 1) * S, :3] = make_tile(f, S)
    Image.fromarray(sheet, "RGBA").save(OUT)
    print("Saved flame-tongue sheet:", OUT)


if __name__ == "__main__":
    main()
