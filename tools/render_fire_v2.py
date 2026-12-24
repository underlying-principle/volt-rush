# Renders a high-contrast blackbody fire-tongue flipbook (4x4 tiles, 16 frames) for VOLT RUSH.
# Designed to avoid the smooth "glowing orb" look: domain-warped licking filaments, dark soot gaps,
# crisp edges and unclipped radiance (gamma-encoded sRGB PNG -> GPU hardware sRGB->linear decode).
import bpy
import math
import numpy as np
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
PUBLIC = ROOT / "public"
TMP = Path(__file__).resolve().parent / "_fire_tmp"
TMP.mkdir(exist_ok=True)


def N(nt, typ, **kw):
    n = nt.nodes.new(typ)
    for k, v in kw.items():
        setattr(n, k, v)
    return n


def make_fire_mat(t: float):
    mat = bpy.data.materials.new(f"fire_{t:.3f}")
    mat.use_nodes = True
    nt = mat.node_tree
    nt.nodes.clear()
    out = N(nt, "ShaderNodeOutputMaterial")
    vol = N(nt, "ShaderNodeVolumePrincipled")
    vol.inputs["Anisotropy"].default_value = 0.05
    vol.inputs["Color"].default_value = (0.08, 0.06, 0.05, 1)

    tex = N(nt, "ShaderNodeTexCoord")
    sc = N(nt, "ShaderNodeVectorMath", operation="SCALE")
    sc.inputs["Scale"].default_value = 1.0 / 1.45
    nt.links.new(tex.outputs["Object"], sc.inputs[0])

    # Upward advection of flame pattern
    mp = N(nt, "ShaderNodeMapping")
    mp.inputs["Location"].default_value = (t * 0.7, -t * 2.8, -t * 0.4)
    nt.links.new(sc.outputs["Vector"], mp.inputs["Vector"])

    # Large billowing/tongue noise (domain warp source + gate)
    n1 = N(nt, "ShaderNodeTexNoise")
    n1.noise_dimensions = "4D"
    n1.inputs["Scale"].default_value = 3.2 + t * 0.6
    n1.inputs["Detail"].default_value = 4.5
    n1.inputs["Roughness"].default_value = 0.62
    n1.inputs["Distortion"].default_value = 1.35
    n1.inputs["W"].default_value = t * 3.2
    nt.links.new(mp.outputs["Vector"], n1.inputs["Vector"])

    # Domain warp vector from n1 color
    wsub = N(nt, "ShaderNodeVectorMath", operation="SUBTRACT")
    wsub.inputs[1].default_value = (0.5, 0.5, 0.5)
    nt.links.new(n1.outputs["Color"], wsub.inputs[0])
    wscale = N(nt, "ShaderNodeVectorMath", operation="SCALE")
    wscale.inputs["Scale"].default_value = 0.72
    nt.links.new(wsub.outputs["Vector"], wscale.inputs[0])
    qw = N(nt, "ShaderNodeVectorMath", operation="ADD")
    nt.links.new(sc.outputs["Vector"], qw.inputs[0])
    nt.links.new(wscale.outputs["Vector"], qw.inputs[1])

    # Fine turbulence noise
    n2 = N(nt, "ShaderNodeTexNoise")
    n2.noise_dimensions = "4D"
    n2.inputs["Scale"].default_value = 9.5
    n2.inputs["Detail"].default_value = 3.0
    n2.inputs["Roughness"].default_value = 0.6
    n2.inputs["Distortion"].default_value = 0.6
    n2.inputs["W"].default_value = t * 4.5
    nt.links.new(qw.outputs["Vector"], n2.inputs["Vector"])

    # Vertical stretch for tongues: scale y by 0.78
    ystretch = N(nt, "ShaderNodeVectorMath", operation="MULTIPLY")
    ystretch.inputs[1].default_value = (1.0, 0.78, 1.0)
    nt.links.new(qw.outputs["Vector"], ystretch.inputs[0])
    rlen = N(nt, "ShaderNodeVectorMath", operation="LENGTH")
    nt.links.new(ystretch.outputs["Vector"], rlen.inputs[0])

    # Radius perturbation by fine noise -> licking edges
    n2c = N(nt, "ShaderNodeMath", operation="SUBTRACT")
    n2c.inputs[1].default_value = 0.5
    nt.links.new(n2.outputs["Fac"], n2c.inputs[0])
    n2s = N(nt, "ShaderNodeMath", operation="MULTIPLY")
    n2s.inputs[1].default_value = -0.46
    nt.links.new(n2c.outputs[0], n2s.inputs[0])
    rpert = N(nt, "ShaderNodeMath", operation="ADD")
    nt.links.new(rlen.outputs["Value"], rpert.inputs[0])
    nt.links.new(n2s.outputs[0], rpert.inputs[1])

    r_eff = 0.40 + 0.46 * (t ** 0.42)
    soft = 0.095 + 0.06 * t
    edge = N(nt, "ShaderNodeMapRange")
    edge.interpolation_type = "SMOOTHSTEP"
    edge.inputs["From Min"].default_value = r_eff + soft
    edge.inputs["From Max"].default_value = max(0.05, r_eff - soft)
    nt.links.new(rpert.outputs[0], edge.inputs["Value"])

    # Blend large & fine noise for filament gate (dark soot pockets where gate -> 0)
    mixf = N(nt, "ShaderNodeMath", operation="MULTIPLY_ADD")
    mixf.inputs[1].default_value = 0.32
    nt.links.new(n2.outputs["Fac"], mixf.inputs[0])
    n1w = N(nt, "ShaderNodeMath", operation="MULTIPLY")
    n1w.inputs[1].default_value = 0.68
    nt.links.new(n1.outputs["Fac"], n1w.inputs[0])
    nt.links.new(n1w.outputs[0], mixf.inputs[2])

    gate = N(nt, "ShaderNodeMapRange")
    gate.interpolation_type = "SMOOTHSTEP"
    gate.inputs["From Min"].default_value = 0.43
    gate.inputs["From Max"].default_value = 0.63
    gate.inputs["To Min"].default_value = 0.0
    gate.inputs["To Max"].default_value = 1.0
    nt.links.new(mixf.outputs[0], gate.inputs["Value"])

    # Shape mask = edge * (0.05 + 0.95*gate)
    gate_r = N(nt, "ShaderNodeMath", operation="MULTIPLY_ADD")
    gate_r.inputs[1].default_value = 0.95
    gate_r.inputs[2].default_value = 0.05
    nt.links.new(gate.outputs["Result"], gate_r.inputs[0])
    shape = N(nt, "ShaderNodeMath", operation="MULTIPLY")
    nt.links.new(edge.outputs["Result"], shape.inputs[0])
    nt.links.new(gate_r.outputs[0], shape.inputs[1])

    # Safety cap well inside tile boundary
    cap = N(nt, "ShaderNodeMapRange")
    cap.interpolation_type = "SMOOTHSTEP"
    cap.inputs["From Min"].default_value = 0.95
    cap.inputs["From Max"].default_value = 0.74
    nt.links.new(rlen.outputs["Value"], cap.inputs["Value"])
    shape2 = N(nt, "ShaderNodeMath", operation="MULTIPLY")
    nt.links.new(shape.outputs[0], shape2.inputs[0])
    nt.links.new(cap.outputs["Result"], shape2.inputs[1])
    nt.links.new(shape2.outputs[0], vol.inputs["Density"])
    vol.inputs["Density"].default_value = 1.0  # keep density minimal (fire is emissive gas)
    # Disconnect density link: emission strength itself carries spatial shape (optically thin fire!)
    nt.links.remove(vol.inputs["Density"].links[0])
    vol.inputs["Density"].default_value = 0.0

    # Blackbody temperature: hotter in filament cores (gate high), cooler on licking edges
    stops = [(0.0, 3350), (0.2, 2850), (0.45, 2200), (0.72, 1500), (1.0, 950)]
    base_t = stops[-1][1]
    for i in range(len(stops) - 1):
        if stops[i][0] <= t <= stops[i + 1][0]:
            u = (t - stops[i][0]) / (stops[i + 1][0] - stops[i][0])
            base_t = stops[i][1] * (1 - u) + stops[i + 1][1] * u
            break

    # Temp = baseT*(0.62 + 0.48*gate) - r*600
    tgate = N(nt, "ShaderNodeMath", operation="MULTIPLY_ADD")
    tgate.inputs[1].default_value = 0.48
    tgate.inputs[2].default_value = 0.62
    nt.links.new(gate.outputs["Result"], tgate.inputs[0])
    tmul = N(nt, "ShaderNodeMath", operation="MULTIPLY")
    tmul.inputs[1].default_value = base_t
    nt.links.new(tgate.outputs[0], tmul.inputs[0])
    tpert = N(nt, "ShaderNodeMath", operation="MULTIPLY_ADD")
    tpert.inputs[1].default_value = 900.0
    tpert.inputs[2].default_value = -350.0
    nt.links.new(n2.outputs["Fac"], tpert.inputs[0])
    tsum = N(nt, "ShaderNodeMath", operation="ADD")
    nt.links.new(tmul.outputs[0], tsum.inputs[0])
    nt.links.new(tpert.outputs[0], tsum.inputs[1])
    bb = N(nt, "ShaderNodeBlackbody")
    nt.links.new(tsum.outputs[0], bb.inputs["Temperature"])
    nt.links.new(bb.outputs["Color"], vol.inputs["Emission Color"])

    # Optically thin emission: radiance ~ strength * path_length (~0.5) -> keep strength ~0.5..4.5 (never 22!)
    e_amp = (3.6 * math.exp(-t * 2.2) + 0.9) * (max(0.0, 1.0 - t ** 1.6) ** 1.25)
    em = N(nt, "ShaderNodeMath", operation="MULTIPLY")
    em.inputs[1].default_value = e_amp
    nt.links.new(shape2.outputs[0], em.inputs[0])
    nt.links.new(em.outputs[0], vol.inputs["Emission Strength"])

    nt.links.new(vol.outputs["Volume"], out.inputs["Volume"])
    return mat


def main():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    sc = bpy.context.scene
    sc.render.engine = "CYCLES"
    sc.cycles.device = "CPU"
    sc.cycles.samples = 24
    sc.cycles.use_adaptive_sampling = True
    sc.cycles.adaptive_threshold = 0.03
    sc.cycles.use_denoising = True
    sc.cycles.denoiser = "OPENIMAGEDENOISE"
    sc.cycles.volume_step_rate = 1.0
    sc.cycles.volume_max_steps = 192
    sc.cycles.transparent_max_bounces = 4
    sc.cycles.max_bounces = 2
    sc.cycles.volume_bounces = 0

    size = 1024
    sc.render.resolution_x = size
    sc.render.resolution_y = size
    sc.render.resolution_percentage = 100
    sc.render.image_settings.file_format = "PNG"
    sc.render.image_settings.color_mode = "RGBA"
    sc.render.image_settings.color_depth = "8"
    sc.render.film_transparent = False
    sc.view_settings.view_transform = "Standard"
    sc.view_settings.look = "None"
    sc.view_settings.exposure = 0.0
    sc.view_settings.gamma = 1.0

    world = bpy.data.worlds.new("W")
    sc.world = world
    world.use_nodes = True
    bg = world.node_tree.nodes.get("Background")
    bg.inputs["Color"].default_value = (0, 0, 0, 1)
    bg.inputs["Strength"].default_value = 0.0

    pitch = 3.0
    for i in range(16):
        t = i / 15.0
        cx = ((i % 4) - 1.5) * pitch
        cy = (1.5 - (i // 4)) * pitch
        bpy.ops.mesh.primitive_cube_add(size=2.84, location=(cx, cy, 0))
        o = bpy.context.object
        o.data.materials.append(make_fire_mat(t))

    bpy.ops.object.camera_add(location=(0, 0, 14.0), rotation=(0, 0, 0))
    cam = bpy.context.object
    cam.data.type = "ORTHO"
    cam.data.ortho_scale = pitch * 4.0
    cam.data.clip_start = 0.1
    cam.data.clip_end = 40.0
    sc.camera = cam

    raw = TMP / "fire_v2_raw.png"
    sc.render.filepath = str(raw)
    print("[FIRE-V2] Rendering 1024x1024 fire tongues...", flush=True)
    bpy.ops.render.render(write_still=True)

    img = bpy.data.images.load(str(raw), check_existing=False)
    w, h = img.size
    px = np.empty(w * h * 4, dtype=np.float32)
    img.pixels.foreach_get(px)
    bpy.data.images.remove(img)
    px = px.reshape(h, w, 4)[::-1]
    # Blender img.pixels returns linear float values -> apply filmic highlight shoulder & amber tint, then encode sRGB
    lin = np.clip(px[:, :, 0:3], 0.0, 1.0)
    lum = 0.2126 * lin[:, :, 0] + 0.7152 * lin[:, :, 1] + 0.0722 * lin[:, :, 2]
    # Compress bright cores so overlapping additive billboards render golden-amber instead of clipping white
    comp = np.where(lum > 0.32, (0.32 + 0.38 * (1.0 - np.exp(-(lum - 0.32) / 0.38))) / np.maximum(lum, 1e-5), 1.0)
    lin = lin * comp[:, :, None]
    hot = np.clip((lum - 0.28) / 0.35, 0.0, 1.0)
    lin[:, :, 2] *= (1.0 - 0.55 * hot)
    lin[:, :, 1] *= (1.0 - 0.08 * hot)
    # Linear -> sRGB transfer
    srgb = np.where(lin <= 0.0031308, lin * 12.92, 1.055 * np.power(np.maximum(lin, 0.0), 1.0 / 2.4) - 0.055)
    out8 = np.zeros((h, w, 4), dtype=np.uint8)
    out8[:, :, :3] = np.clip(srgb * 255.0 + 0.5, 0, 255).astype(np.uint8)
    out8[:, :, 3] = 255

    # Pure-stdlib PNG writer (Blender Python has no Pillow)
    import zlib, struct
    def png_chunk(tag, data):
        return struct.pack(">I", len(data)) + tag + data + struct.pack(">I", zlib.crc32(tag + data) & 0xFFFFFFFF)
    raw_rows = b"".join(b"\x00" + out8[y].tobytes() for y in range(h))
    ihdr = struct.pack(">IIBBBBB", w, h, 8, 6, 0, 0, 0)
    png_bytes = b"\x89PNG\r\n\x1a\n" + png_chunk(b"IHDR", ihdr) + png_chunk(b"IDAT", zlib.compress(raw_rows, 6)) + png_chunk(b"IEND", b"")
    out_path = PUBLIC / "vfx-fire-sheet.png"
    out_path.write_bytes(png_bytes)
    print("[FIRE-V2] Saved", out_path, flush=True)


if __name__ == "__main__":
    main()
