"""Render cinematic crash VFX sprite atlases and decal maps in Blender 5.3 (Cycles).

Outputs into public/:
  vfx-smoke-sheet.png  4x4 grid (1024x1024) 16-frame billowing smoke/dust evolution (premultiplied alpha, neutral albedo)
  vfx-mist-sheet.png   4x4 grid (512x512)  16-frame water spray / mist / steam evolution (premultiplied alpha)
  vfx-fire-sheet.png   4x4 grid (1024x1024) 16-frame blackbody fireball evolution (additive-ready, black background)
  vfx-decals.png       2x2 grid (1024x1024) [crater+radial cracks | oil puddle | embossed scrape gouges | cellular foam ring]

Run headless:
  blender --background --factory-startup --python tools/render_crash_vfx.py
"""
from __future__ import annotations

import math
import struct
import time
import zlib
from pathlib import Path

import bpy
import numpy as np

ROOT = Path(__file__).resolve().parent.parent
PUBLIC = ROOT / "public"
TMP = Path.home() / "AppData" / "Local" / "Temp" / "vr-ultimate" / "vfx_raw"
TMP.mkdir(parents=True, exist_ok=True)
T0 = time.time()


def log(m):
    print(f"[VFX-RENDER {time.time() - T0:6.1f}s] {m}", flush=True)


def save_png_rgba(path: Path, rgba: np.ndarray):
    h, w, _ = rgba.shape
    raw = b"".join(b"\x00" + rgba[y].tobytes() for y in range(h))
    def chunk(tag, data):
        return struct.pack(">I", len(data)) + tag + data + struct.pack(">I", zlib.crc32(tag + data) & 0xffffffff)
    with open(path, "wb") as f:
        f.write(b"\x89PNG\r\n\x1a\n")
        f.write(chunk(b"IHDR", struct.pack(">IIBBBBB", w, h, 8, 6, 0, 0, 0)))
        f.write(chunk(b"IDAT", zlib.compress(raw, 6)))
        f.write(chunk(b"IEND", b""))


def load_blender_png_rgba(path: Path) -> np.ndarray:
    """Read a rendered RGBA PNG using Blender's image loader (float 0..1, bottom-up rows) -> top-down uint8."""
    img = bpy.data.images.load(str(path), check_existing=False)
    w, h = img.size
    px = np.empty(w * h * 4, dtype=np.float32)
    img.pixels.foreach_get(px)
    bpy.data.images.remove(img)
    px = px.reshape(h, w, 4)[::-1]  # flip Y -> top-down row order (row 0 = top of image = UV v=1 in GL flipY=true)
    return np.clip(px * 255.0 + 0.5, 0, 255).astype(np.uint8)


def make_cloud_material(kind: str, t: float, seed: float):
    mat = bpy.data.materials.new(f"{kind}_{t:.3f}_{seed:.1f}")
    mat.use_nodes = True
    nt = mat.node_tree
    nt.nodes.clear()
    N = lambda typ, **kw: _node(nt, typ, kw)

    out = N("ShaderNodeOutputMaterial")
    vol = N("ShaderNodeVolumePrincipled")
    vol.inputs["Anisotropy"].default_value = 0.22 if kind != "fire" else 0.1

    tex = N("ShaderNodeTexCoord")
    # Object coords on a cube of half-size S: scale so half-extent maps to ~1.0
    scale_c = N("ShaderNodeVectorMath", operation="SCALE")
    scale_c.inputs["Scale"].default_value = 1.0 / 1.45
    nt.links.new(tex.outputs["Object"], scale_c.inputs[0])

    # Upward-advecting coordinate for internal boiling (smoke/mist) or swirling (fire)
    map_n = N("ShaderNodeMapping")
    map_n.inputs["Location"].default_value = (seed * 3.17, -t * (1.4 if kind != "fire" else 2.4) + seed * 1.7, seed * 0.9)
    nt.links.new(scale_c.outputs["Vector"], map_n.inputs["Vector"])

    # 4D main billow noise
    n1 = N("ShaderNodeTexNoise")
    n1.noise_dimensions = "4D"
    n1.inputs["Scale"].default_value = (2.4 if kind != "mist" else 3.8) + t * 0.7
    n1.inputs["Detail"].default_value = 5.0
    n1.inputs["Roughness"].default_value = 0.60
    n1.inputs["Distortion"].default_value = 0.35 if kind != "fire" else 0.65
    n1.inputs["W"].default_value = t * (1.6 if kind != "fire" else 2.2) + seed * 5.0
    nt.links.new(map_n.outputs["Vector"], n1.inputs["Vector"])

    # Secondary cauliflower detail noise
    n2 = N("ShaderNodeTexNoise")
    n2.noise_dimensions = "4D"
    n2.inputs["Scale"].default_value = 6.8 if kind != "mist" else 10.0
    n2.inputs["Detail"].default_value = 3.0
    n2.inputs["Roughness"].default_value = 0.55
    n2.inputs["W"].default_value = t * 2.5 + seed * 2.3
    nt.links.new(map_n.outputs["Vector"], n2.inputs["Vector"])

    # Effective radius grows with life: blast expansion curve pscale ~ t^0.4
    if kind == "smoke":
        r_eff = 0.52 + 0.66 * (t ** 0.42)
    elif kind == "mist":
        r_eff = 0.42 + 0.78 * (t ** 0.50)
    else:  # fire
        r_eff = 0.46 + 0.62 * (t ** 0.38)

    # Perturbed radial field: d = (r_eff + noiseAmp*(n1 - 0.5)) - r
    # Compute perturbed radius rp = r - 0.46*(n1 - 0.5) - 0.12*(n2 - 0.5)
    n1c = N("ShaderNodeMath", operation="SUBTRACT")
    n1c.inputs[1].default_value = 0.5
    nt.links.new(n1.outputs["Fac"], n1c.inputs[0])
    n1s = N("ShaderNodeMath", operation="MULTIPLY")
    n1s.inputs[1].default_value = -0.62 if kind != "mist" else -0.72
    nt.links.new(n1c.outputs[0], n1s.inputs[0])

    n2c = N("ShaderNodeMath", operation="SUBTRACT")
    n2c.inputs[1].default_value = 0.5
    nt.links.new(n2.outputs["Fac"], n2c.inputs[0])
    n2s = N("ShaderNodeMath", operation="MULTIPLY")
    n2s.inputs[1].default_value = -0.24 if kind != "fire" else -0.32
    nt.links.new(n2c.outputs[0], n2s.inputs[0])

    ssum = N("ShaderNodeMath", operation="ADD")
    nt.links.new(n1s.outputs[0], ssum.inputs[0])
    nt.links.new(n2s.outputs[0], ssum.inputs[1])

    # r_pert = length(coord) + perturbation
    rlen = N("ShaderNodeVectorMath", operation="LENGTH")
    nt.links.new(scale_c.outputs["Vector"], rlen.inputs[0])
    rsum = N("ShaderNodeMath", operation="ADD")
    nt.links.new(rlen.outputs["Value"], rsum.inputs[0])
    nt.links.new(ssum.outputs[0], rsum.inputs[1])

    # Edge softness band: width narrows at early life (dense blast), widens as it dissipates
    soft = 0.26 + 0.22 * t
    edge_mr = N("ShaderNodeMapRange")
    edge_mr.interpolation_type = "SMOOTHSTEP"
    edge_mr.inputs["From Min"].default_value = r_eff + soft
    edge_mr.inputs["From Max"].default_value = max(0.05, r_eff - soft * 0.55)
    nt.links.new(rsum.outputs[0], edge_mr.inputs["Value"])

    # Detail contrast modulation (breaks smooth fog into billowing lobes)
    det_mr = N("ShaderNodeMapRange")
    det_mr.interpolation_type = "LINEAR"
    det_mr.inputs["From Min"].default_value = 0.25
    det_mr.inputs["From Max"].default_value = 0.78
    det_mr.inputs["To Min"].default_value = 0.28 if kind != "fire" else 0.12
    det_mr.inputs["To Max"].default_value = 1.35
    nt.links.new(n2.outputs["Fac"], det_mr.inputs["Value"])

    dmul = N("ShaderNodeMath", operation="MULTIPLY")
    nt.links.new(edge_mr.outputs["Result"], dmul.inputs[0])
    nt.links.new(det_mr.outputs["Result"], dmul.inputs[1])

    # Safety spherical cap so density is strictly 0 for r > 0.94 (well inside half-tile = 1.0)
    cap_mr = N("ShaderNodeMapRange")
    cap_mr.interpolation_type = "SMOOTHSTEP"
    cap_mr.inputs["From Min"].default_value = 0.96
    cap_mr.inputs["From Max"].default_value = 0.76
    nt.links.new(rlen.outputs["Value"], cap_mr.inputs["Value"])

    dmul2 = N("ShaderNodeMath", operation="MULTIPLY")
    nt.links.new(dmul.outputs[0], dmul2.inputs[0])
    nt.links.new(cap_mr.outputs["Result"], dmul2.inputs[1])

    # Density envelope over life
    if kind == "smoke":
        dens_amp = 3.4 + 24.0 * math.exp(-t * 3.1)
        vol.inputs["Color"].default_value = (0.78, 0.77, 0.76, 1.0)
    elif kind == "mist":
        dens_amp = 1.8 + 13.5 * math.exp(-t * 2.8)
        vol.inputs["Color"].default_value = (0.94, 0.96, 0.99, 1.0)
    else:
        dens_amp = 2.2 + 5.0 * math.exp(-t * 2.2)

    dscale = N("ShaderNodeMath", operation="MULTIPLY")
    dscale.inputs[1].default_value = dens_amp
    nt.links.new(dmul2.outputs[0], dscale.inputs[0])
    nt.links.new(dscale.outputs[0], vol.inputs["Density"])

    if kind == "fire":
        # Blackbody emission temperature: hotter in core & early life, cooler at licking edges & late life
        # temp = baseT(t) * (1.18 - 0.45*r) + (n1 - 0.5)*1500
        temp_mr = N("ShaderNodeMapRange")
        temp_mr.inputs["From Min"].default_value = 0.0
        temp_mr.inputs["From Max"].default_value = 1.0
        # Piecewise temperature via color ramp interpolation on t:
        # t=0 -> 4300K, 0.18 -> 3300K, 0.45 -> 2400K, 0.72 -> 1500K, 1.0 -> 850K
        stops = [(0.0, 4300), (0.18, 3300), (0.45, 2400), (0.72, 1500), (1.0, 850)]
        for i in range(len(stops) - 1):
            if stops[i][0] <= t <= stops[i + 1][0]:
                u = (t - stops[i][0]) / (stops[i + 1][0] - stops[i][0])
                base_t = stops[i][1] * (1 - u) + stops[i + 1][1] * u
                break
        else:
            base_t = 850.0

        rf = N("ShaderNodeMath", operation="MULTIPLY")
        rf.inputs[1].default_value = -0.5
        nt.links.new(rlen.outputs["Value"], rf.inputs[0])
        radd = N("ShaderNodeMath", operation="ADD")
        radd.inputs[1].default_value = 1.18
        nt.links.new(rf.outputs[0], radd.inputs[0])

        tb = N("ShaderNodeMath", operation="MULTIPLY")
        tb.inputs[1].default_value = base_t
        nt.links.new(radd.outputs[0], tb.inputs[0])

        ntemp = N("ShaderNodeMath", operation="MULTIPLY_ADD")
        ntemp.inputs[1].default_value = 1600.0
        nt.links.new(n1.outputs["Fac"], ntemp.inputs[0])
        ntemp.inputs[2].default_value = -650.0
        tsum = N("ShaderNodeMath", operation="ADD")
        nt.links.new(tb.outputs[0], tsum.inputs[0])
        nt.links.new(ntemp.outputs[0], tsum.inputs[1])
        # Scale tsum into blackbody Temperature socket
        # Map socket default is overridden by link
        bb = N("ShaderNodeBlackbody")
        nt.links.new(tsum.outputs[0], bb.inputs["Temperature"])
        nt.links.new(bb.outputs["Color"], vol.inputs["Emission Color"])

        # Emission strength: high in hot core tongues, fades over time; turbulent tongues via n1 threshold
        et_mr = N("ShaderNodeMapRange")
        et_mr.interpolation_type = "SMOOTHSTEP"
        et_mr.inputs["From Min"].default_value = 0.30
        et_mr.inputs["From Max"].default_value = 0.72
        et_mr.inputs["To Min"].default_value = 0.15
        et_mr.inputs["To Max"].default_value = 1.0
        nt.links.new(n1.outputs["Fac"], et_mr.inputs["Value"])

        e_amp = (22.0 * math.exp(-t * 3.6) + 3.5 * (1 - t)) * (max(0.0, 1.0 - t * 1.35) ** 1.6)
        # Multiply emission strength = density_mask(dmul2 without density multiplier -> use dmul2) * e_amp * et_mr
        em1 = N("ShaderNodeMath", operation="MULTIPLY")
        nt.links.new(dmul2.outputs[0], em1.inputs[0])
        nt.links.new(et_mr.outputs["Result"], em1.inputs[1])
        em2 = N("ShaderNodeMath", operation="MULTIPLY")
        nt.links.new(em1.outputs[0], em2.inputs[0])
        em2.inputs[1].default_value = e_amp
        nt.links.new(em2.outputs[0], vol.inputs["Emission Strength"])

    nt.links.new(vol.outputs["Volume"], out.inputs["Volume"])
    return mat


def _node(nt, typ, kw):
    n = nt.nodes.new(typ)
    for k, v in kw.items():
        setattr(n, k, v)
    return n


def render_sheet(kind: str, tile_px: int, samples: int, out_name: str, mode: str):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    sc = bpy.context.scene
    sc.render.engine = "CYCLES"
    sc.cycles.device = "CPU"
    sc.cycles.samples = samples
    sc.cycles.use_adaptive_sampling = True
    sc.cycles.adaptive_threshold = 0.07
    sc.cycles.use_denoising = (kind != "fire")
    if kind != "fire":
        sc.cycles.denoiser = "OPENIMAGEDENOISE"
    sc.cycles.volume_step_rate = 1.3
    sc.cycles.volume_max_steps = 128
    sc.cycles.transparent_max_bounces = 8
    sc.cycles.max_bounces = 6
    sc.cycles.volume_bounces = 2

    size = tile_px * 4
    sc.render.resolution_x = size
    sc.render.resolution_y = size
    sc.render.resolution_percentage = 100
    sc.render.image_settings.file_format = "PNG"
    sc.render.image_settings.color_mode = "RGBA"
    sc.render.image_settings.color_depth = "8"
    sc.render.film_transparent = (kind != "fire")
    sc.view_settings.view_transform = "Standard"
    sc.view_settings.look = "None"
    sc.view_settings.exposure = 0.0
    sc.view_settings.gamma = 1.0

    world = bpy.data.worlds.new("World")
    sc.world = world
    world.use_nodes = True
    bg = world.node_tree.nodes.get("Background")
    if kind == "fire":
        bg.inputs["Color"].default_value = (0, 0, 0, 1)
        bg.inputs["Strength"].default_value = 0.0
    else:
        # Cool blue-ish sky bounce so shadowed cloud bottoms have cool tint (movie color contrast)
        bg.inputs["Color"].default_value = (0.42, 0.50, 0.64, 1.0)
        bg.inputs["Strength"].default_value = 0.42

    # Sun from above & slightly front-left (top of each tile in image space is +Y)
    bpy.ops.object.light_add(type="SUN", location=(-2.0, 8.0, 6.0))
    sun = bpy.context.object
    # Point sun direction: from (-0.2, +0.85, +0.5) toward origin -> direction (0.2, -0.85, -0.5)
    from mathutils import Vector
    sun_dir = Vector((0.22, -0.86, -0.46)).normalized()
    sun.rotation_euler = sun_dir.to_track_quat("-Z", "Y").to_euler()
    sun.data.energy = 4.2 if kind != "fire" else 0.8
    sun.data.angle = math.radians(10.0)
    if kind == "fire":
        sun.data.color = (1.0, 0.7, 0.45)
    else:
        sun.data.color = (1.0, 0.95, 0.88)

    # 4x4 grid of volume domains in XY plane (camera at +Z looking down -Z -> image up = +Y, image right = +X)
    # Blender UV/row order: bottom row of pixels = row 0 in raw image. Our loader flips rows so row 0 = top image (+Y in world).
    # Tile index mapping: t = i/15 where i=0 is FIRST frame (should be top-left tile for clarity).
    # For Three.js atlas UV with flipY=true: tile col c = i%4 (left to right = +X), tile row r from TOP = i//4 -> world y = (1.5 - r)*3.0!
    pitch = 3.0
    step = 0.3  # phase seeds spread (each tile is a stage of the SAME evolution, only t varies -> coherent evolution!)
    objs = []
    for i in range(16):
        t = i / 15.0
        col = i % 4
        row = i // 4
        cx = (col - 1.5) * pitch
        cy = (1.5 - row) * pitch
        # Cube domain of half-size 1.42 (tile half-size is 1.5 -> strict separation!)
        bpy.ops.mesh.primitive_cube_add(size=2.84, location=(cx, cy, 0))
        o = bpy.context.object
        o.data.materials.append(make_cloud_material(kind, t, seed=0.0))
        # Use local object coords offset by cube origin (Object coords ARE local to object -> centered!)
        objs.append(o)

    bpy.ops.object.camera_add(location=(0, 0, 14.0), rotation=(0, 0, 0))
    cam = bpy.context.object
    cam.data.type = "ORTHO"
    cam.data.ortho_scale = pitch * 4.0
    cam.data.clip_start = 0.1
    cam.data.clip_end = 40.0
    sc.camera = cam

    raw_path = TMP / f"raw_{out_name}"
    sc.render.filepath = str(raw_path)
    log(f"Rendering {kind} sheet {size}x{size} samples={samples} ...")
    bpy.ops.render.render(write_still=True)

    # Read raw pixels via Blender image loader (preserve exact float values before any extra transform)
    img = bpy.data.images.load(str(raw_path), check_existing=False)
    w, h = img.size
    px = np.empty(w * h * 4, dtype=np.float32)
    img.pixels.foreach_get(px)
    bpy.data.images.remove(img)
    px = px.reshape(h, w, 4)[::-1]  # top-down rows

    if kind != "fire":
        # Convert straight-alpha Cycles output to PREMULTIPLIED alpha RGBA (clean compositing with ONE, ONE_MINUS_SRC_ALPHA)
        a = px[:, :, 3:4]
        rgb = np.clip(px[:, :, 0:3] * a, 0.0, 1.0)
        out = np.dstack([rgb, np.clip(a, 0, 1)])
        out8 = np.clip(out * 255.0 + 0.5, 0, 255).astype(np.uint8)
    else:
        # Additive sheet: keep sRGB radiance in RGB, alpha = 255 (we use blend ONE, ONE ignoring alpha in shader)
        rgb8 = np.clip(np.power(np.clip(px[:, :, 0:3], 0, 1), 1 / 2.2) * 255.0 + 0.5, 0, 255).astype(np.uint8) if False else np.clip(px[:, :, 0:3] * 255.0 + 0.5, 0, 255).astype(np.uint8)
        a8 = np.full((h, w, 1), 255, dtype=np.uint8)
        out8 = np.dstack([rgb8, a8])

    save_png_rgba(PUBLIC / out_name, out8)
    log(f"Saved {out_name} ({(PUBLIC / out_name).stat().st_size // 1024} KB)")


# ---------------- Procedural high-detail decal atlas via numpy ----------------
def fbm2(x, y, octaves=5, seed=1):
    rng = np.random.default_rng(seed)
    acc = np.zeros_like(x, dtype=np.float32)
    amp = 1.0
    freq = 1.0
    norm = 0.0
    # Smooth value noise via bilinear interpolation on random grids
    for o in range(octaves):
        n = max(4, int(freq * 4))
        grid = rng.random((n + 2, n + 2)).astype(np.float32)
        u = (x * 0.5 + 0.5) * n
        v = (y * 0.5 + 0.5) * n
        i0 = np.floor(u).astype(int)
        j0 = np.floor(v).astype(int)
        fu = u - i0
        fv = v - j0
        fu = fu * fu * (3 - 2 * fu)
        fv = fv * fv * (3 - 2 * fv)
        i0 = i0 % n; j0 = j0 % n
        i1 = (i0 + 1) % n; j1 = (j0 + 1) % n
        g00 = grid[j0, i0]
        g10 = grid[j0, i1]
        g01 = grid[j1, i0]
        g11 = grid[j1, i1]
        val = (g00 * (1 - fu) + g10 * fu) * (1 - fv) + (g01 * (1 - fu) + g11 * fu) * fv
        acc += val * amp
        norm += amp
        amp *= 0.52
        freq *= 2.07
    return acc / norm


def draw_polyline(canvas, pts, width, val):
    """Splat anti-aliased polyline into float canvas (max blend)."""
    h, w = canvas.shape
    for k in range(len(pts) - 1):
        x0, y0 = pts[k]
        x1, y1 = pts[k + 1]
        n = max(2, int(math.hypot(x1 - x0, y1 - y0) * 2.5))
        xs = np.linspace(x0, x1, n)
        ys = np.linspace(y0, y1, n)
        ws = np.linspace(width, width * 0.55, n)
        rad = int(math.ceil(max(ws) * 0.5)) + 2
        for px, py, pw in zip(xs, ys, ws):
            ix, iy = int(round(px)), int(round(py))
            x0i, x1i = max(0, ix - rad), min(w, ix + rad + 1)
            y0i, y1i = max(0, iy - rad), min(h, iy + rad + 1)
            if x0i >= x1i or y0i >= y1i:
                continue
            yy, xx = np.mgrid[y0i:y1i, x0i:x1i]
            d = np.sqrt((xx - px) ** 2 + (yy - py) ** 2)
            m = np.clip(1.0 - d / max(0.6, pw * 0.5), 0, 1)
            sub = canvas[y0i:y1i, x0i:x1i]
            np.maximum(sub, m * val, out=sub)


def make_decals():
    S = 512
    yy, xx = np.mgrid[0:S, 0:S].astype(np.float32)
    u = (xx + 0.5) / S * 2 - 1  # -1..1
    v = (yy + 0.5) / S * 2 - 1
    r = np.sqrt(u * u + v * v)
    theta = np.arctan2(v, u)

    atlas = np.zeros((S * 2, S * 2, 4), dtype=np.uint8)

    # --- Tile 0: pulverized asphalt crater + branching radial fracture cracks ---
    rng = np.random.default_rng(4242)
    f1 = fbm2(u * 2.2, v * 2.2, octaves=5, seed=11)
    f2 = fbm2(u * 9.0, v * 9.0, octaves=4, seed=12)
    outline = 0.44 + 0.13 * (f1 - 0.5) + 0.05 * np.sin(theta * 5 + 1.2) + 0.035 * np.sin(theta * 11)
    body_m = np.clip((outline - r) / 0.08, 0, 1)
    body_alpha = body_m * (0.50 + 0.34 * np.clip(1.0 - r / np.maximum(outline, 0.1), 0, 1))
    # Fine crushed asphalt grit speckles
    grit = (f2 > 0.68).astype(np.float32) * 0.28
    crack_c = np.zeros((S, S), dtype=np.float32)
    # 18 radial jagged cracks with random angular walk + branches
    for k in range(20):
        a0 = k * math.tau / 20.0 + rng.uniform(-0.1, 0.1)
        length = rng.uniform(0.55, 0.96)
        steps = 26
        a = a0
        pts = []
        for s in range(steps):
            rr = 0.06 + (length - 0.06) * (s / (steps - 1))
            a += rng.uniform(-0.10, 0.10) * (0.4 + s / steps)
            pts.append(((u_center := math.cos(a) * rr) * 0.5 + 0.5) * S, )
        # Rebuild proper (x,y) pixel pairs
        a = a0
        pts = []
        for s in range(steps):
            rr = 0.05 + (length - 0.05) * (s / (steps - 1))
            a += rng.uniform(-0.085, 0.085)
            px = (math.cos(a) * rr * 0.5 + 0.5) * S
            py = (math.sin(a) * rr * 0.5 + 0.5) * S
            pts.append((px, py))
        w0 = rng.uniform(3.0, 6.2)
        draw_polyline(crack_c, pts, w0, 0.92 * (1.0 - 0.25 * s / steps))
        # 2 branch cracks
        for b in range(2):
            bi = int(rng.integers(6, steps - 5))
            bx, by = pts[bi]
            ba = a0 + rng.choice([-1, 1]) * rng.uniform(0.35, 0.85)
            bpts = [(bx, by)]
            for s2 in range(10):
                bx += math.cos(ba) * rng.uniform(5, 11)
                by += math.sin(ba) * rng.uniform(5, 11)
                ba += rng.uniform(-0.2, 0.2)
                bpts.append((bx, by))
            draw_polyline(crack_c, bpts, w0 * 0.55, 0.75)
    crack_fade = np.clip(1.0 - r / 0.98, 0, 1) ** 0.6
    crack_c *= crack_fade
    # Dark asphalt rubble color (neutral dark grey-brown so it tints well on both asphalt & concrete)
    base_lum = 24.0 + f2 * 34.0 + grit * 70.0
    col = np.stack([base_lum * 1.04, base_lum * 1.02, base_lum], axis=-1)
    # Cracks go nearly pitch black
    cm = np.clip(crack_c, 0, 1)[:, :, None]
    col = col * (1 - cm) + np.array([8, 8, 9]) * cm
    alpha = np.maximum(body_alpha, np.clip(crack_c * 1.15, 0, 0.92))
    # Zero at outer border strictly
    alpha *= np.clip((1.0 - r) / 0.05, 0, 1)
    t0 = np.dstack([np.clip(col, 0, 255), np.clip(alpha * 255, 0, 255)]).astype(np.uint8)
    atlas[0:S, 0:S] = t0

    # --- Tile 1: glossy engine oil puddle with meniscus rim ---
    f3 = fbm2(u * 2.8, v * 2.8, octaves=5, seed=31)
    lobes = 0.42 + 0.09 * np.sin(theta * 3 + 0.7) + 0.06 * np.cos(theta * 5 - 1.1) + 0.05 * np.sin(theta * 9 + 2.0) + 0.12 * (f3 - 0.5)
    d_edge = lobes - r
    inside = np.clip(d_edge / 0.025, 0, 1)
    rim_band = np.exp(-((d_edge - 0.018) / 0.014) ** 2)
    # Dark glossy oil: near-black center, warm amber-brown thin-film rim
    oil_r = 13.0 + rim_band * 34.0 + f2 * 4.0
    oil_g = 11.0 + rim_band * 24.0 + f2 * 3.0
    oil_b = 10.0 + rim_band * 12.0 + f2 * 3.0
    oil_a = inside * (0.86 - 0.12 * np.clip(r / 0.45, 0, 1)) + rim_band * 0.08
    oil_a *= np.clip((1 - r) / 0.04, 0, 1)
    t1 = np.dstack([np.clip(oil_r, 0, 255), np.clip(oil_g, 0, 255), np.clip(oil_b, 0, 255), np.clip(oil_a * 255, 0, 255)]).astype(np.uint8)
    atlas[0:S, S:2 * S] = t1

    # --- Tile 2: directional scrape gouges (length along V) with embossed highlight/shadow ---
    fg = fbm2(u * 14.0, v * 1.6, octaves=4, seed=55)
    nlines = 34
    gouge_dark = np.zeros((S, S), dtype=np.float32)
    gouge_hi = np.zeros((S, S), dtype=np.float32)
    for k in range(nlines):
        cx = S * (0.5 + rng.normal(0, 0.21))
        cx = max(20, min(S - 20, cx))
        span = rng.uniform(0.25, 0.48) * S
        yc = S * rng.uniform(0.35, 0.65)
        pts_d, pts_h = [], []
        nseg = 40
        drift = rng.uniform(-0.05, 0.05)
        for s in range(nseg):
            yyv = yc - span * 0.5 + span * (s / (nseg - 1))
            xxv = cx + math.sin(yyv * 0.025 + k) * 2.4 + (yyv - yc) * drift
            pts_d.append((xxv, yyv))
            pts_h.append((xxv + 1.9, yyv))
        w = rng.uniform(1.6, 4.4)
        draw_polyline(gouge_dark, pts_d, w, rng.uniform(0.55, 0.95))
        draw_polyline(gouge_hi, pts_h, w * 0.7, rng.uniform(0.4, 0.85))
    env = np.exp(-(u / 0.68) ** 4) * np.maximum(0, 1 - v * v) ** 1.3
    gd = gouge_dark * env
    gh = gouge_hi * env
    gm = np.clip(gd * 0.85 + (f2 * 0.22) * env, 0, 0.9)
    # Dark grooves with metallic bright edges
    sc_col_r = 46.0 + gh * 135.0 - gd * 28.0
    sc_col_g = 47.0 + gh * 138.0 - gd * 28.0
    sc_col_b = 49.0 + gh * 142.0 - gd * 26.0
    t2 = np.dstack([np.clip(sc_col_r, 0, 255), np.clip(sc_col_g, 0, 255), np.clip(sc_col_b, 0, 255), np.clip(gm * 255, 0, 255)]).astype(np.uint8)
    atlas[S:2 * S, 0:S] = t2

    # --- Tile 3: lacy cellular water foam ring ---
    ring_c = 0.52
    band = np.exp(-((r - ring_c) / 0.135) ** 2)
    # Voronoi-like bubble web using 700 random cell centers (compute 2 smallest distances)
    npts = 760
    px_s = rng.uniform(-1, 1, npts)
    py_s = rng.uniform(-1, 1, npts)
    # Compute chunk-wise to keep memory reasonable (512*512*760 floats = 800MB if full -> chunk by rows)
    d1 = np.full((S, S), 1e9, dtype=np.float32)
    d2m = np.full((S, S), 1e9, dtype=np.float32)
    for s0 in range(0, S, 32):
        uc = u[s0:s0 + 32][:, :, None]
        vc = v[s0:s0 + 32][:, :, None]
        dd = np.sqrt((uc - px_s) ** 2 + (vc - py_s) ** 2)  # (rows, S, npts)
        part = np.partition(dd, 1, axis=2)
        d1[s0:s0 + 32] = part[:, :, 0]
        d2m[s0:s0 + 32] = part[:, :, 1]
    edge_d = d2m - d1  # small at cell boundaries (web between bubbles)
    web = np.clip(1.0 - edge_d / 0.016, 0, 1) ** 1.6
    bubbles = np.clip(1.0 - np.abs(d1 - 0.026) / 0.008, 0, 1) * 0.65
    foam = np.clip(web * 0.85 + bubbles + (f2 - 0.5) * 0.3, 0, 1) * band
    foam_a = np.clip(foam * 0.95, 0, 0.95) * np.clip((1 - r) / 0.05, 0, 1)
    t3 = np.dstack([np.full((S, S), 242, np.float32), np.full((S, S), 249, np.float32), np.full((S, S), 255, np.float32), foam_a * 255]).astype(np.uint8)
    atlas[S:2 * S, S:2 * S] = t3

    save_png_rgba(PUBLIC / "vfx-decals.png", atlas)
    log(f"Saved vfx-decals.png ({(PUBLIC / 'vfx-decals.png').stat().st_size // 1024} KB)")


def main():
    make_decals()
    render_sheet("smoke", 256, 16, "vfx-smoke-sheet.png", "premul")
    render_sheet("mist", 128, 12, "vfx-mist-sheet.png", "premul")
    render_sheet("fire", 256, 16, "vfx-fire-sheet.png", "add")


if __name__ == "__main__":
    main()
