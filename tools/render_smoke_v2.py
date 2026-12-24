"""Render improved billowing cauliflower smoke flipbook with domain-warped 4D fbm + color-ramp thresholding.

Produces vfx-smoke-sheet.png (1024x1024, 4x4 tiles of 256px, premultiplied alpha) using fast Cycles
settings (single-scatter bounce 1, step rate 2.6, 160px native tiles upsampled cleanly to 256px).
"""
from pathlib import Path
import math, struct, time, zlib
import bpy
import numpy as np
from mathutils import Vector

ROOT = Path(__file__).resolve().parent.parent
PUBLIC = ROOT / "public"
TMP = Path.home() / "AppData" / "Local" / "Temp" / "vr-ultimate" / "vfx_raw"
TMP.mkdir(parents=True, exist_ok=True)
T0 = time.time()


def log(m):
    print(f"[SMOKE-V2 {time.time()-T0:5.1f}s] {m}", flush=True)


def save_png_rgba(path, rgba):
    h, w, _ = rgba.shape
    raw = b"".join(b"\x00" + rgba[y].tobytes() for y in range(h))
    def chunk(tag, data):
        return struct.pack(">I", len(data)) + tag + data + struct.pack(">I", zlib.crc32(tag + data) & 0xffffffff)
    with open(path, "wb") as f:
        f.write(b"\x89PNG\r\n\x1a\n")
        f.write(chunk(b"IHDR", struct.pack(">IIBBBBB", w, h, 8, 6, 0, 0, 0)))
        f.write(chunk(b"IDAT", zlib.compress(raw, 6)))
        f.write(chunk(b"IEND", b""))


def node(nt, typ, **kw):
    n = nt.nodes.new(typ)
    for k, v in kw.items():
        setattr(n, k, v)
    return n


def smoke_mat(t):
    mat = bpy.data.materials.new(f"smk_{t:.3f}")
    mat.use_nodes = True
    nt = mat.node_tree
    nt.nodes.clear()
    out = node(nt, "ShaderNodeOutputMaterial")
    vol = node(nt, "ShaderNodeVolumePrincipled")
    vol.inputs["Anisotropy"].default_value = 0.28
    vol.inputs["Color"].default_value = (0.82, 0.80, 0.78, 1)

    tex = node(nt, "ShaderNodeTexCoord")
    sc = node(nt, "ShaderNodeVectorMath", operation="SCALE")
    sc.inputs["Scale"].default_value = 1.0 / 1.42
    nt.links.new(tex.outputs["Object"], sc.inputs[0])

    # Advecting coordinates (cloud rolls upward & slightly sideways as it ages)
    mp = node(nt, "ShaderNodeMapping")
    mp.inputs["Location"].default_value = (t * 0.45, -t * 1.65, t * 0.35)
    nt.links.new(sc.outputs["Vector"], mp.inputs["Vector"])

    # Domain-warp noise: warp vector = (n_warp.rgb - 0.5) * warp_amp added to coords -> curling pyro billows!
    nw = node(nt, "ShaderNodeTexNoise", noise_dimensions="4D")
    nw.inputs["Scale"].default_value = 1.9
    nw.inputs["Detail"].default_value = 3.0
    nw.inputs["Roughness"].default_value = 0.55
    nw.inputs["W"].default_value = t * 1.5
    nt.links.new(mp.outputs["Vector"], nw.inputs["Vector"])
    # Vector from color output centered around 0.5
    warp_sub = node(nt, "ShaderNodeVectorMath", operation="SUBTRACT")
    warp_sub.inputs[1].default_value = (0.5, 0.5, 0.5)
    nt.links.new(nw.outputs["Color"], warp_sub.inputs[0])
    warp_sc = node(nt, "ShaderNodeVectorMath", operation="SCALE")
    warp_sc.inputs["Scale"].default_value = 1.15
    nt.links.new(warp_sub.outputs["Vector"], warp_sc.inputs[0])
    coord_w = node(nt, "ShaderNodeVectorMath", operation="ADD")
    nt.links.new(mp.outputs["Vector"], coord_w.inputs[0])
    nt.links.new(warp_sc.outputs["Vector"], coord_w.inputs[1])

    # Main billow noise on warped coords
    n1 = node(nt, "ShaderNodeTexNoise", noise_dimensions="4D")
    n1.inputs["Scale"].default_value = 2.2 + t * 1.4  # finer erosion detail later in life
    n1.inputs["Detail"].default_value = 5.0
    n1.inputs["Roughness"].default_value = 0.62
    n1.inputs["Distortion"].default_value = 0.45
    n1.inputs["W"].default_value = t * 2.4
    nt.links.new(coord_w.outputs["Vector"], n1.inputs["Vector"])

    # Radial falloff field: perturbed radius r + (0.5 - n1)*amp
    rlen = node(nt, "ShaderNodeVectorMath", operation="LENGTH")
    nt.links.new(sc.outputs["Vector"], rlen.inputs[0])
    n_sub = node(nt, "ShaderNodeMath", operation="SUBTRACT")
    n_sub.inputs[0].default_value = 0.5
    nt.links.new(n1.outputs["Fac"], n_sub.inputs[1])
    n_amp = node(nt, "ShaderNodeMath", operation="MULTIPLY")
    n_amp.inputs[1].default_value = 1.05 + 0.25 * t  # strong billowing lobes!
    nt.links.new(n_sub.outputs[0], n_amp.inputs[0])
    rsum = node(nt, "ShaderNodeMath", operation="ADD")
    nt.links.new(rlen.outputs["Value"], rsum.inputs[0])
    nt.links.new(n_amp.outputs[0], rsum.inputs[1])

    # r_eff grows modestly (lobes extend via noise, NOT just a growing ball)
    r_eff = 0.50 + 0.40 * (t ** 0.45)
    soft = 0.085 + 0.07 * t  # narrow edge band -> crisp cauliflower silhouette lobes!
    mr = node(nt, "ShaderNodeMapRange", interpolation_type="SMOOTHSTEP")
    mr.inputs["From Min"].default_value = r_eff + soft
    mr.inputs["From Max"].default_value = max(0.04, r_eff - soft * 0.65)
    nt.links.new(rsum.outputs[0], mr.inputs["Value"])

    # Color ramp on n1 for crisp cauliflower lobes (contrast curve!) multiplied into mask
    cr = node(nt, "ShaderNodeValToRGB")
    cr.color_ramp.elements[0].position = 0.30
    cr.color_ramp.elements[0].color = (0.05, 0.05, 0.05, 1)
    cr.color_ramp.elements[1].position = 0.68 - t * 0.12  # erosion threshold rises -> breaks into wisps later!
    cr.color_ramp.elements[1].color = (1, 1, 1, 1)
    nt.links.new(n1.outputs["Fac"], cr.inputs["Fac"])

    mul1 = node(nt, "ShaderNodeMath", operation="MULTIPLY")
    nt.links.new(mr.outputs["Result"], mul1.inputs[0])
    nt.links.new(cr.outputs["Color"], mul1.inputs[1])

    # Hard spherical safety cap at r < 0.95 so tiles never touch
    cap = node(nt, "ShaderNodeMapRange", interpolation_type="SMOOTHSTEP")
    cap.inputs["From Min"].default_value = 0.95
    cap.inputs["From Max"].default_value = 0.80
    nt.links.new(rlen.outputs["Value"], cap.inputs["Value"])
    mul2 = node(nt, "ShaderNodeMath", operation="MULTIPLY")
    nt.links.new(mul1.outputs[0], mul2.inputs[0])
    nt.links.new(cap.outputs["Result"], mul2.inputs[1])

    dens_amp = 3.5 + 38.0 * math.exp(-t * 4.0)
    ds = node(nt, "ShaderNodeMath", operation="MULTIPLY")
    ds.inputs[1].default_value = dens_amp
    nt.links.new(mul2.outputs[0], ds.inputs[0])
    nt.links.new(ds.outputs[0], vol.inputs["Density"])
    nt.links.new(vol.outputs["Volume"], out.inputs["Volume"])
    return mat


def main():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    sc = bpy.context.scene
    sc.render.engine = "CYCLES"
    sc.cycles.device = "CPU"
    sc.cycles.samples = 10
    sc.cycles.use_adaptive_sampling = True
    sc.cycles.adaptive_threshold = 0.09
    sc.cycles.use_denoising = True
    sc.cycles.denoiser = "OPENIMAGEDENOISE"
    sc.cycles.volume_step_rate = 2.6
    sc.cycles.volume_max_steps = 64
    sc.cycles.volume_bounces = 1
    sc.cycles.max_bounces = 4
    sc.cycles.transparent_max_bounces = 6
    native_tile = 160
    sc.render.resolution_x = native_tile * 4
    sc.render.resolution_y = native_tile * 4
    sc.render.image_settings.file_format = "PNG"
    sc.render.image_settings.color_mode = "RGBA"
    sc.render.image_settings.color_depth = "8"
    sc.render.film_transparent = True
    sc.view_settings.view_transform = "Standard"
    sc.view_settings.look = "None"

    world = bpy.data.worlds.new("World")
    sc.world = world
    bg = world.node_tree.nodes.get("Background")
    bg.inputs["Color"].default_value = (0.40, 0.48, 0.62, 1)
    bg.inputs["Strength"].default_value = 0.38

    bpy.ops.object.light_add(type="SUN", location=(-2.0, 8.0, 6.0))
    sun = bpy.context.object
    sun_dir = Vector((0.22, -0.86, -0.46)).normalized()
    sun.rotation_euler = sun_dir.to_track_quat("-Z", "Y").to_euler()
    sun.data.energy = 4.8
    sun.data.angle = math.radians(11.0)
    sun.data.color = (1.0, 0.95, 0.87)

    pitch = 3.0
    for i in range(16):
        t = i / 15.0
        col, row = i % 4, i // 4
        cx, cy = (col - 1.5) * pitch, (1.5 - row) * pitch
        bpy.ops.mesh.primitive_cube_add(size=2.84, location=(cx, cy, 0))
        bpy.context.object.data.materials.append(smoke_mat(t))

    bpy.ops.object.camera_add(location=(0, 0, 14.0), rotation=(0, 0, 0))
    cam = bpy.context.object
    cam.data.type = "ORTHO"
    cam.data.ortho_scale = 12.0
    cam.data.clip_end = 40.0
    sc.camera = cam

    raw = TMP / "raw_smoke_v3.png"
    sc.render.filepath = str(raw)
    log("Rendering v2 smoke sheet ...")
    bpy.ops.render.render(write_still=True)
    img = bpy.data.images.load(str(raw), check_existing=False)
    w, h = img.size
    px = np.empty(w * h * 4, dtype=np.float32)
    img.pixels.foreach_get(px)
    bpy.data.images.remove(img)
    px = px.reshape(h, w, 4)[::-1]
    a = np.clip(px[:, :, 3:4], 0, 1)
    premul = np.clip(px[:, :, 0:3] * a, 0, 1)

    # Upsample each tile to 256x256 via bilinear -> 1024x1024
    out_rgb = np.zeros((1024, 1024, 3), dtype=np.float32)
    out_a = np.zeros((1024, 1024, 1), dtype=np.float32)
    for ty in range(4):
        for tx in range(4):
            sub_rgb = premul[ty * native_tile:(ty + 1) * native_tile, tx * native_tile:(tx + 1) * native_tile]
            sub_a = a[ty * native_tile:(ty + 1) * native_tile, tx * native_tile:(tx + 1) * native_tile]
            u = np.linspace(0, native_tile - 1.001, 256)
            i0 = np.floor(u).astype(int); f = u - i0
            # RGB bilinear
            r0 = sub_rgb[i0][:, i0] * (1 - f)[:, None, None] + sub_rgb[i0][:, i0 + 1] * f[:, None, None]
            r1 = sub_rgb[i0 + 1][:, i0] * (1 - f)[:, None, None] + sub_rgb[i0 + 1][:, i0 + 1] * f[:, None, None]
            up_rgb = r0 * (1 - f)[:, None, None] + r1 * f[:, None, None]
            a0 = sub_a[i0][:, i0] * (1 - f)[None, :, None] + sub_a[i0][:, i0 + 1] * f[None, :, None]
            a1 = sub_a[i0 + 1][:, i0] * (1 - f)[None, :, None] + sub_a[i0 + 1][:, i0 + 1] * f[None, :, None]
            up_a = a0 * (1 - f)[:, None, None] + a1 * f[:, None, None]
            out_rgb[ty * 256:(ty + 1) * 256, tx * 256:(tx + 1) * 256] = up_rgb
            out_a[ty * 256:(ty + 1) * 256, tx * 256:(tx + 1) * 256] = up_a

    rgba = np.clip(np.dstack([out_rgb, out_a]) * 255.0 + 0.5, 0, 255).astype(np.uint8)
    save_png_rgba(PUBLIC / "vfx-smoke-sheet.png", rgba)
    log(f"Saved improved vfx-smoke-sheet.png ({(PUBLIC/'vfx-smoke-sheet.png').stat().st_size//1024} KB)")


if __name__ == "__main__":
    main()
