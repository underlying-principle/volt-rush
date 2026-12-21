"""Build anatomically differentiated 3D podium drivers in Blender 5.3.

Measures taken from the four Volt Rush roster portraits (maya.jpg, dante.jpg,
elena.jpg, luca.jpg), cockpit.js fit multipliers, and heads.js skull metrics,
mapped to realistic adult human anthropometry:

  maya  (F): 1.65 m  slender athletic hourglass
  elena (F): 1.70 m  tall athletic hourglass
  luca  (M): 1.81 m  lean athletic V-taper
  dante (M): 1.88 m  broad muscular V-taper

Runs headless:
  blender --background --python tools/build_podium_rigs.py

Outputs:
  public/podium-rigs.bin  (gzipped JSON rigs + meshes + animations, Y-up +Z front)
  <VR_PREVIEW_DIR>/*.png  (optional EEVEE verification renders)
"""

from __future__ import annotations

import gzip
import json
import math
import os
from pathlib import Path

import bmesh
import bpy
from mathutils import Euler, Matrix, Quaternion, Vector


ROOT = Path(__file__).resolve().parent.parent
OUT_BIN = ROOT / "public" / "podium-rigs.bin"
PREVIEW_DIR = Path(os.environ["VR_PREVIEW_DIR"]) if os.environ.get("VR_PREVIEW_DIR") else None


# ---------------------------------------------------------------------------
# Anthropometric Profiles (Blender coords: Z-up, -Y forward/front, +X left)
# All linear units in meters. Crown height is bare head crown; helmet adds ~4 cm.
# ---------------------------------------------------------------------------
PROFILES = {
    "maya": {
        "sex": "f",
        "height": 1.65,
        "neck_rx": 0.052, "neck_ry": 0.054,
        "shoulder_half": 0.165,       # acromion joint X (outer deltoid ~0.39 m)
        "deltoid_bulge": 0.028,
        "trap_lift": 0.018,
        "chest_rx": 0.140, "chest_ry": 0.104,
        "bust_proj": 0.056,           # natural sculpted athletic female bust
        "bust_sep": 0.070,
        "bust_rad": 0.066,
        "rib_rx": 0.116, "rib_ry": 0.089,
        "waist_rx": 0.106, "waist_ry": 0.080,   # 0.212 m wide cinched waist!
        "hip_rx": 0.175, "hip_ry": 0.114,       # 0.350 m wide curvy female hips (WHR 0.61!)
        "glute_proj": 0.064,
        "glute_sep": 0.068,
        "lumbar_in": 0.036,
        "thigh_rx": 0.084, "thigh_ry": 0.092,
        "thigh_outer": 0.015,
        "knee_rx": 0.049, "knee_ry": 0.054,
        "calf_rx": 0.050, "calf_ry": 0.057,
        "ankle_rx": 0.032, "ankle_ry": 0.037,
        "upper_arm_r": 0.040, "elbow_r": 0.033,
        "forearm_r": 0.032, "wrist_r": 0.023,
        "hand_w": 0.036, "hand_l": 0.084,
        "foot_w": 0.041, "foot_l": 0.236, "foot_h": 0.066,
        "stance_half": 0.089,
        "helmet_scale": (0.93, 0.93, 0.94),
        "ponytail": True,
        "ponytail_style": "high",
        "swatch": {
            "base": (0.045, 0.050, 0.065, 1.0),
            "accent": (0.95, 0.68, 0.03, 1.0),
            "hair": (0.05, 0.03, 0.025, 1.0),
            "helmet": (0.035, 0.040, 0.055, 1.0),
        },
    },
    "elena": {
        "sex": "f",
        "height": 1.70,
        "neck_rx": 0.055, "neck_ry": 0.057,
        "shoulder_half": 0.172,
        "deltoid_bulge": 0.030,
        "trap_lift": 0.020,
        "chest_rx": 0.145, "chest_ry": 0.108,
        "bust_proj": 0.058,
        "bust_sep": 0.073,
        "bust_rad": 0.068,
        "rib_rx": 0.121, "rib_ry": 0.092,
        "waist_rx": 0.111, "waist_ry": 0.084,
        "hip_rx": 0.181, "hip_ry": 0.118,
        "glute_proj": 0.066,
        "glute_sep": 0.071,
        "lumbar_in": 0.037,
        "thigh_rx": 0.087, "thigh_ry": 0.095,
        "thigh_outer": 0.016,
        "knee_rx": 0.051, "knee_ry": 0.056,
        "calf_rx": 0.052, "calf_ry": 0.059,
        "ankle_rx": 0.033, "ankle_ry": 0.038,
        "upper_arm_r": 0.042, "elbow_r": 0.035,
        "forearm_r": 0.034, "wrist_r": 0.024,
        "hand_w": 0.038, "hand_l": 0.087,
        "foot_w": 0.043, "foot_l": 0.246, "foot_h": 0.068,
        "stance_half": 0.092,
        "helmet_scale": (0.95, 0.95, 0.96),
        "ponytail": True,
        "ponytail_style": "mid",
        "swatch": {
            "base": (0.72, 0.72, 0.68, 1.0),
            "accent": (0.06, 0.68, 0.78, 1.0),
            "hair": (0.34, 0.16, 0.08, 1.0),
            "helmet": (0.68, 0.70, 0.74, 1.0),
        },
    },
    "luca": {
        "sex": "m",
        "height": 1.81,
        "neck_rx": 0.075, "neck_ry": 0.073,
        "shoulder_half": 0.214,       # broad athletic male shoulders (outer ~0.52 m)
        "deltoid_bulge": 0.044,
        "trap_lift": 0.036,
        "chest_rx": 0.184, "chest_ry": 0.125,
        "bust_proj": 0.026,           # flat broad male pectorals
        "bust_sep": 0.090,
        "bust_rad": 0.082,
        "rib_rx": 0.164, "rib_ry": 0.114,
        "waist_rx": 0.148, "waist_ry": 0.107,   # straight athletic male waist
        "hip_rx": 0.164, "hip_ry": 0.113,       # narrow compact male hips (WHR 0.90!)
        "glute_proj": 0.032,
        "glute_sep": 0.066,
        "lumbar_in": 0.014,
        "thigh_rx": 0.090, "thigh_ry": 0.098,
        "thigh_outer": 0.004,
        "knee_rx": 0.058, "knee_ry": 0.063,
        "calf_rx": 0.060, "calf_ry": 0.066,
        "ankle_rx": 0.040, "ankle_ry": 0.046,
        "upper_arm_r": 0.054, "elbow_r": 0.044,
        "forearm_r": 0.045, "wrist_r": 0.032,
        "hand_w": 0.046, "hand_l": 0.102,
        "foot_w": 0.051, "foot_l": 0.278, "foot_h": 0.078,
        "stance_half": 0.091,
        "helmet_scale": (1.00, 1.00, 1.01),
        "ponytail": False,
        "ponytail_style": None,
        "swatch": {
            "base": (0.04, 0.065, 0.13, 1.0),
            "accent": (0.12, 0.34, 0.96, 1.0),
            "hair": (0.04, 0.03, 0.025, 1.0),
            "helmet": (0.03, 0.055, 0.11, 1.0),
        },
    },
    "dante": {
        "sex": "m",
        "height": 1.88,
        "neck_rx": 0.083, "neck_ry": 0.079,
        "shoulder_half": 0.232,       # broad power build (outer ~0.57 m!)
        "deltoid_bulge": 0.050,
        "trap_lift": 0.044,
        "chest_rx": 0.201, "chest_ry": 0.138,
        "bust_proj": 0.032,
        "bust_sep": 0.098,
        "bust_rad": 0.088,
        "rib_rx": 0.180, "rib_ry": 0.124,
        "waist_rx": 0.162, "waist_ry": 0.118,
        "hip_rx": 0.176, "hip_ry": 0.121,
        "glute_proj": 0.036,
        "glute_sep": 0.070,
        "lumbar_in": 0.014,
        "thigh_rx": 0.101, "thigh_ry": 0.110,
        "thigh_outer": 0.004,
        "knee_rx": 0.064, "knee_ry": 0.069,
        "calf_rx": 0.066, "calf_ry": 0.072,
        "ankle_rx": 0.044, "ankle_ry": 0.050,
        "upper_arm_r": 0.063, "elbow_r": 0.050,
        "forearm_r": 0.051, "wrist_r": 0.036,
        "hand_w": 0.051, "hand_l": 0.109,
        "foot_w": 0.055, "foot_l": 0.294, "foot_h": 0.083,
        "stance_half": 0.096,
        "helmet_scale": (1.03, 1.03, 1.04),
        "ponytail": False,
        "ponytail_style": None,
        "swatch": {
            "base": (0.06, 0.048, 0.055, 1.0),
            "accent": (0.86, 0.08, 0.10, 1.0),
            "hair": (0.03, 0.02, 0.02, 1.0),
            "helmet": (0.05, 0.04, 0.048, 1.0),
        },
    },
}


# ---------------------------------------------------------------------------
# Helpers
# ---------------------------------------------------------------------------
def smoothstep(edge0: float, edge1: float, x: float) -> float:
    t = max(0.0, min(1.0, (x - edge0) / (edge1 - edge0))) if edge1 != edge0 else 0.0
    return t * t * (3.0 - 2.0 * t)


def lerp(a: float, b: float, t: float) -> float:
    return a + (b - a) * t


def gauss(x: float, mu: float, sigma: float) -> float:
    d = (x - mu) / sigma
    return math.exp(-0.5 * d * d)


def interp_curve(t: float, pts: list[tuple[float, float]]) -> float:
    if t <= pts[0][0]:
        return pts[0][1]
    if t >= pts[-1][0]:
        return pts[-1][1]
    for i in range(len(pts) - 1):
        t0, v0 = pts[i]
        t1, v1 = pts[i + 1]
        if t <= t1:
            u = (t - t0) / (t1 - t0)
            s = u * u * (3.0 - 2.0 * u)
            return lerp(v0, v1, s)
    return pts[-1][1]


def clear_scene():
    bpy.ops.wm.read_factory_settings(use_empty=True)


def landmarks(p: dict) -> dict:
    h = p["height"]
    is_f = p["sex"] == "f"
    return {
        "sole": 0.0,
        "ankle": p["foot_h"] * 0.92,
        "knee": h * (0.285 if is_f else 0.282),
        "hip": h * (0.518 if is_f else 0.510),
        "crotch": h * (0.472 if is_f else 0.462),
        "pelvis": h * (0.542 if is_f else 0.530),
        "waist": h * (0.638 if is_f else 0.618),
        "rib": h * (0.706 if is_f else 0.692),
        "chest": h * (0.752 if is_f else 0.756),
        "shoulder": h * (0.812 if is_f else 0.818),     # slightly lower glenohumeral socket -> seamless rounded shoulder!
        "clavicle": h * (0.836 if is_f else 0.840),
        "neck_base": h * (0.848 if is_f else 0.848),
        "head_base": h * (0.892 if is_f else 0.896),
        "crown": h,
        "upper_arm_len": h * (0.168 if is_f else 0.172),
        "forearm_len": h * (0.148 if is_f else 0.153),
    }


def build_skeleton_spec(p: dict, lm: dict) -> list[dict]:
    sx = p["stance_half"]
    sh = p["shoulder_half"]
    sh_z = lm["shoulder"]
    arm_spread = math.radians(20.0 if p["sex"] == "f" else 23.0)
    ua_dir = Vector((math.sin(arm_spread), 0.015, -math.cos(arm_spread))).normalized()
    fa_dir = Vector((math.sin(arm_spread * 0.82), -0.055, -math.cos(arm_spread * 0.82))).normalized()

    ua_len = lm["upper_arm_len"]
    fa_len = lm["forearm_len"]
    hand_len = p["hand_l"]

    sh_l = Vector((sh, 0.010, sh_z))
    el_l = sh_l + ua_dir * ua_len
    wr_l = el_l + fa_dir * fa_len
    ha_l = wr_l + fa_dir * hand_len

    sh_r = Vector((-sh, 0.010, sh_z))
    el_r = sh_r + Vector((-ua_dir.x, ua_dir.y, ua_dir.z)) * ua_len
    wr_r = el_r + Vector((-fa_dir.x, fa_dir.y, fa_dir.z)) * fa_len
    ha_r = wr_r + Vector((-fa_dir.x, fa_dir.y, fa_dir.z)) * hand_len

    hip_z = lm["hip"]
    knee_z = lm["knee"]
    ank_z = lm["ankle"]
    knee_x = sx * (0.87 if p["sex"] == "f" else 0.96)
    ank_x = sx * (0.84 if p["sex"] == "f" else 0.96)

    bones = [
        {"name": "root",       "parent": None,         "head": Vector((0, 0, 0)),                        "tail": Vector((0, 0, 0.12))},
        {"name": "pelvis",     "parent": "root",       "head": Vector((0, 0.005, lm["pelvis"])),         "tail": Vector((0, 0.005, lm["waist"]))},
        {"name": "spine_01",   "parent": "pelvis",     "head": Vector((0, 0.005, lm["waist"])),          "tail": Vector((0, -0.004, lm["rib"]))},
        {"name": "spine_02",   "parent": "spine_01",   "head": Vector((0, -0.004, lm["rib"])),           "tail": Vector((0, 0.006, lm["chest"] + 0.03))},
        {"name": "spine_03",   "parent": "spine_02",   "head": Vector((0, 0.006, lm["chest"] + 0.03)),   "tail": Vector((0, 0.008, lm["neck_base"]))},
        {"name": "neck_01",    "parent": "spine_03",   "head": Vector((0, 0.008, lm["neck_base"])),      "tail": Vector((0, -0.004, lm["head_base"]))},
        {"name": "head",       "parent": "neck_01",    "head": Vector((0, -0.004, lm["head_base"])),     "tail": Vector((0, -0.008, lm["crown"]))},

        {"name": "clavicle_l", "parent": "spine_03",   "head": Vector((0.032, 0.004, lm["clavicle"])),   "tail": sh_l},
        {"name": "upperarm_l", "parent": "clavicle_l", "head": sh_l,                                      "tail": el_l},
        {"name": "lowerarm_l", "parent": "upperarm_l", "head": el_l,                                      "tail": wr_l},
        {"name": "hand_l",     "parent": "lowerarm_l", "head": wr_l,                                      "tail": ha_l},

        {"name": "clavicle_r", "parent": "spine_03",   "head": Vector((-0.032, 0.004, lm["clavicle"])),  "tail": sh_r},
        {"name": "upperarm_r", "parent": "clavicle_r", "head": sh_r,                                      "tail": el_r},
        {"name": "lowerarm_r", "parent": "upperarm_r", "head": el_r,                                      "tail": wr_r},
        {"name": "hand_r",     "parent": "lowerarm_r", "head": wr_r,                                      "tail": ha_r},

        {"name": "thigh_l",    "parent": "pelvis",     "head": Vector((sx, 0.005, hip_z)),                "tail": Vector((knee_x, -0.006, knee_z))},
        {"name": "calf_l",     "parent": "thigh_l",    "head": Vector((knee_x, -0.006, knee_z)),          "tail": Vector((ank_x, 0.012, ank_z))},
        {"name": "foot_l",     "parent": "calf_l",     "head": Vector((ank_x, 0.012, ank_z)),             "tail": Vector((ank_x, -0.105, 0.028))},
        {"name": "toe_l",      "parent": "foot_l",     "head": Vector((ank_x, -0.105, 0.028)),            "tail": Vector((ank_x, -0.185, 0.022))},

        {"name": "thigh_r",    "parent": "pelvis",     "head": Vector((-sx, 0.005, hip_z)),               "tail": Vector((-knee_x, -0.006, knee_z))},
        {"name": "calf_r",     "parent": "thigh_r",    "head": Vector((-knee_x, -0.006, knee_z)),         "tail": Vector((-ank_x, 0.012, ank_z))},
        {"name": "foot_r",     "parent": "calf_r",     "head": Vector((-ank_x, 0.012, ank_z)),            "tail": Vector((-ank_x, -0.105, 0.028))},
        {"name": "toe_r",      "parent": "foot_r",     "head": Vector((-ank_x, -0.105, 0.028)),           "tail": Vector((-ank_x, -0.185, 0.022))},
    ]

    if p["ponytail"]:
        py_z = lm["head_base"] + (0.095 if p["ponytail_style"] == "high" else 0.056)
        p0 = Vector((0.0, 0.130 * p["helmet_scale"][1], py_z))
        p1 = p0 + Vector((0.0, 0.072, -0.068))
        p2 = p1 + Vector((0.0, 0.036, -0.140))
        bones.append({"name": "ponytail_01", "parent": "head", "head": p0, "tail": p1})
        bones.append({"name": "ponytail_02", "parent": "ponytail_01", "head": p1, "tail": p2})

    return bones


# ---------------------------------------------------------------------------
# Anatomical Mesh Builder
# ---------------------------------------------------------------------------
def add_loft_to_bm(
    bm: bmesh.types.BMesh,
    uv_layer,
    dvert_layer,
    rings: list[list[Vector]],
    u_coords: list[float],
    v_coords: list[float],
    weights_fn,
    close_u: bool = True,
    cap_bottom: bool = False,
    cap_top: bool = False,
    mat_idx: int = 0,
):
    n_rings = len(rings)
    n_seg = len(rings[0])
    vert_grid = []
    for r_i, ring in enumerate(rings):
        row = []
        for s_i, co in enumerate(ring):
            v = bm.verts.new(co)
            w_dict = weights_fn(r_i, s_i, co)
            dv = v[dvert_layer]
            for g_idx, w in w_dict.items():
                if w > 1e-4:
                    dv[g_idx] = w
            row.append(v)
        vert_grid.append(row)

    for r_i in range(n_rings - 1):
        v0, v1 = v_coords[r_i], v_coords[r_i + 1]
        for s_i in range(n_seg if close_u else n_seg - 1):
            s_n = (s_i + 1) % n_seg
            u0 = u_coords[s_i]
            u1 = u_coords[s_n] if s_n != 0 else (u_coords[-1] + (u_coords[1] - u_coords[0]))
            try:
                f = bm.faces.new((
                    vert_grid[r_i][s_i],
                    vert_grid[r_i][s_n],
                    vert_grid[r_i + 1][s_n],
                    vert_grid[r_i + 1][s_i],
                ))
            except ValueError:
                continue
            f.smooth = True
            f.material_index = mat_idx
            for loop, uv in zip(f.loops, ((u0, v0), (u1, v0), (u1, v1), (u0, v1))):
                loop[uv_layer].uv = uv

    if cap_bottom:
        ring0 = vert_grid[0]
        c = sum((v.co for v in ring0), Vector()) / len(ring0)
        cv = bm.verts.new(c)
        for g_idx, w in weights_fn(0, 0, c).items():
            if w > 1e-4:
                cv[dvert_layer][g_idx] = w
        for s_i in range(n_seg):
            s_n = (s_i + 1) % n_seg
            try:
                f = bm.faces.new((cv, ring0[s_n], ring0[s_i]))
                f.smooth = True
                f.material_index = mat_idx
                for loop in f.loops:
                    loop[uv_layer].uv = (0.5 * (u_coords[0] + u_coords[-1]), v_coords[0])
            except ValueError:
                pass

    if cap_top:
        ring1 = vert_grid[-1]
        c = sum((v.co for v in ring1), Vector()) / len(ring1)
        cv = bm.verts.new(c)
        for g_idx, w in weights_fn(n_rings - 1, 0, c).items():
            if w > 1e-4:
                cv[dvert_layer][g_idx] = w
        for s_i in range(n_seg):
            s_n = (s_i + 1) % n_seg
            try:
                f = bm.faces.new((cv, ring1[s_i], ring1[s_n]))
                f.smooth = True
                f.material_index = mat_idx
                for loop in f.loops:
                    loop[uv_layer].uv = (0.5 * (u_coords[0] + u_coords[-1]), v_coords[-1])
            except ValueError:
                pass


def add_ellipsoid_to_bm(bm, uv_layer, dvert_layer, center: Vector, radii: Vector, rot_m: Matrix, w_dict: dict[int, float], mat_idx: int, segs=20, rings=12):
    tmp = bmesh.new()
    bmesh.ops.create_uvsphere(tmp, u_segments=segs, v_segments=rings, radius=1.0)
    for v in tmp.verts:
        local = Vector((v.co.x * radii.x, v.co.y * radii.y, v.co.z * radii.z))
        v.co = center + (rot_m @ local)
    vmap = {}
    for v in tmp.verts:
        nv = bm.verts.new(v.co)
        for g_idx, w in w_dict.items():
            if w > 1e-4:
                nv[dvert_layer][g_idx] = w
        vmap[v] = nv
    for f in tmp.faces:
        nf = bm.faces.new([vmap[v] for v in f.verts])
        nf.smooth = True
        nf.material_index = mat_idx
        for loop in nf.loops:
            # Simple spherical UV in arm-patch band
            n = (loop.vert.co - center).normalized()
            loop[uv_layer].uv = (0.13 + 0.08 * n.x, 0.28 + 0.04 * n.z)
    tmp.free()


def normalize_weights(raw: dict[int, float]) -> dict[int, float]:
    items = sorted(((k, v) for k, v in raw.items() if v > 1e-4), key=lambda kv: -kv[1])[:4]
    s = sum(v for _, v in items)
    return {k: v / s for k, v in items} if s > 1e-6 else {}


def build_character_mesh(name: str, p: dict, lm: dict, bones_spec: list[dict]):
    bone_idx = {b["name"]: i for i, b in enumerate(bones_spec)}
    bone_map = {b["name"]: b for b in bones_spec}
    is_f = p["sex"] == "f"
    mat_names = ["suit", "trim", "boots", "gloves", "helmet_shell", "helmet_visor", "helmet_hw", "hair"]

    bm = bmesh.new()
    uv_layer = bm.loops.layers.uv.new("UVMap")
    dvert_layer = bm.verts.layers.deform.new()

    def w_mix(pairs: list[tuple[str, float]]) -> dict[int, float]:
        return normalize_weights({bone_idx[k]: v for k, v in pairs if k in bone_idx and v > 0})

    # ---------- 1. TORSO (seamless pelvis saddle -> curvy hips -> waist -> bust/pecs -> trapezius -> collar) ----------
    z_bot = lm["crotch"] - 0.022
    z_top = lm["head_base"] + 0.010
    n_t = 48
    n_seg_t = 44

    t_pelvis = (lm["pelvis"] - z_bot) / (z_top - z_bot)
    t_hip = (lm["hip"] - z_bot) / (z_top - z_bot)
    t_waist = (lm["waist"] - z_bot) / (z_top - z_bot)
    t_rib = (lm["rib"] - z_bot) / (z_top - z_bot)
    t_chest = (lm["chest"] - z_bot) / (z_top - z_bot)
    t_sh = (lm["shoulder"] - z_bot) / (z_top - z_bot)
    t_clav = (lm["clavicle"] - z_bot) / (z_top - z_bot)
    t_neck = (lm["neck_base"] - z_bot) / (z_top - z_bot)

    rx_curve = [
        (0.00, p["hip_rx"] * 0.24),                                       # clean inner saddle between thighs
        (t_hip * 0.30, p["hip_rx"] * 0.80),                               # smooth rounded lower hip blend
        (t_hip * 0.68, p["hip_rx"] * 0.96),
        (t_hip, p["hip_rx"] * (0.98 if is_f else 0.99)),
        (t_pelvis, p["hip_rx"] * (0.99 if is_f else 0.97)),
        (lerp(t_pelvis, t_waist, 0.45), lerp(p["hip_rx"], p["waist_rx"], 0.60 if is_f else 0.66)),
        (t_waist, p["waist_rx"]),
        (t_rib, p["rib_rx"]),
        (t_chest, p["chest_rx"]),
        (t_sh - 0.025, p["shoulder_half"] * (0.94 if is_f else 0.98)),
        (t_sh + 0.005, p["shoulder_half"] * (0.95 if is_f else 0.99)),    # broad smooth shoulder line
        (t_sh + 0.032, p["shoulder_half"] * (0.76 if is_f else 0.84)),    # graceful slope into traps!
        (t_clav, p["neck_rx"] * (1.72 if is_f else 2.02)),
        (t_neck + 0.004, p["neck_rx"] * 1.18),
        (t_neck + 0.048, p["neck_rx"] * 1.13),
        (t_neck + 0.056, p["neck_rx"] * 0.96),
        (1.00, p["neck_rx"] * 0.93),
    ]
    ry_curve = [
        (0.00, p["hip_ry"] * 0.42),
        (t_hip * 0.35, p["hip_ry"] * 0.86),
        (t_hip, p["hip_ry"] * 1.00),
        (t_pelvis, p["hip_ry"] * 0.96),
        (lerp(t_pelvis, t_waist, 0.45), lerp(p["hip_ry"], p["waist_ry"], 0.58)),
        (t_waist, p["waist_ry"]),
        (t_rib, p["rib_ry"]),
        (t_chest, p["chest_ry"]),
        (t_sh - 0.015, p["chest_ry"] * (0.86 if is_f else 0.92)),
        (t_sh + 0.018, p["neck_ry"] * (1.36 if is_f else 1.48)),
        (t_neck + 0.004, p["neck_ry"] * 1.16),
        (t_neck + 0.048, p["neck_ry"] * 1.12),
        (t_neck + 0.056, p["neck_ry"] * 0.96),
        (1.00, p["neck_ry"] * 0.94),
    ]

    # Start u=0 at BACK center (+Y, th=0), front center is u=0.50 (-Y, th=pi).
    # Negative angle sweep ensures increasing u goes viewer LEFT (-X) -> center -> viewer RIGHT (+X) on front!
    thetas = [-2.0 * math.pi * i / n_seg_t for i in range(n_seg_t)]
    torso_us = [i / n_seg_t for i in range(n_seg_t)]
    torso_rings = []
    torso_vs = []

    for ri in range(n_t):
        t = ri / (n_t - 1)
        z = lerp(z_bot, z_top, t)
        rx = interp_curve(t, rx_curve)
        ry = interp_curve(t, ry_curve)

        spine_y = (
            p["lumbar_in"] * (-0.54 * gauss(t, t_waist, 0.11))
            + 0.015 * gauss(t, t_chest + 0.03, 0.14)
            - 0.010 * gauss(t, 1.0, 0.10)
            + 0.008 * gauss(t, t_hip, 0.10)
        )
        collar_step = 0.010 * gauss(t, t_neck + 0.026, 0.023)
        rx += collar_step * 0.7
        ry += collar_step

        ring = []
        for th in thetas:
            sx_dir = math.sin(th)
            fy_dir = -math.cos(th)
            sq = 0.08 if is_f else (0.18 * gauss(t, t_chest, 0.18) + 0.08)
            r_mod = 1.0 + sq * (abs(math.sin(2.0 * th)) ** 1.4 - 0.5)
            x = sx_dir * rx * r_mod
            y = -fy_dir * ry * r_mod + spine_y

            if fy_dir > 0:
                if is_f:
                    # Natural rounded teardrop athletic bust under a fitted racing suit (no sharp shelf!)
                    drop = max(0.30, min(1.08, 1.0 - 0.30 * max(0.0, (z - (lm["chest"] - 0.010)) / 0.095)))
                    lobe_l = gauss(x, p["bust_sep"], p["bust_rad"] * 1.08)
                    lobe_r = gauss(x, -p["bust_sep"], p["bust_rad"] * 1.08)
                    z_shape = gauss(z, lm["chest"] - 0.014, 0.068) * (1.0 - 0.55 * smoothstep(lm["chest"] + 0.045, lm["shoulder"] - 0.005, z))
                    bust = (p["bust_proj"] * 0.88) * (lobe_l + lobe_r) * z_shape * drop * (fy_dir ** 1.18)
                    sternum = 0.016 * gauss(x, 0.0, 0.036) * z_shape * (fy_dir ** 1.6)
                    y -= (bust + sternum)
                    belly = 0.008 * gauss(z, lm["pelvis"] + 0.035, 0.072) * gauss(x, 0.0, 0.090) * (fy_dir ** 1.4)
                    y -= belly
                else:
                    pec_x = smoothstep(0.008, 0.045, abs(x)) * (1.0 - smoothstep(p["chest_rx"] * 0.72, p["chest_rx"] * 1.05, abs(x)))
                    pec_z = smoothstep(lm["rib"] + 0.010, lm["chest"] - 0.018, z) * (1.0 - smoothstep(lm["chest"] + 0.045, lm["shoulder"] - 0.004, z))
                    y -= p["bust_proj"] * pec_x * pec_z * (fy_dir ** 1.30)
                    ab = 0.010 * gauss(z, lm["waist"] + 0.02, 0.085) * gauss(x, 0.0, 0.092) * (fy_dir ** 1.5)
                    y -= ab

            if fy_dir < 0:
                bf = (-fy_dir) ** 1.18
                glute_z = gauss(z, lm["hip"] + 0.018, 0.095 if is_f else 0.076)
                gl_l = gauss(x, p["glute_sep"], 0.076 if is_f else 0.066)
                gl_r = gauss(x, -p["glute_sep"], 0.076 if is_f else 0.066)
                glute = (p["glute_proj"] * (0.76 if is_f else 0.78)) * (gl_l + gl_r) * glute_z * bf
                cleft = (0.013 if is_f else 0.008) * gauss(x, 0.0, 0.026) * (glute_z + 0.45 * gauss(z, lm["waist"], 0.14)) * bf
                scap = (0.012 if is_f else 0.026) * gauss(z, lm["chest"] + 0.03, 0.08) * gauss(abs(x), p["chest_rx"] * 0.48, 0.055) * bf
                y += glute + scap - cleft

            # Gentle curved trapezius slope (so shoulders melt seamlessly into neck!)
            trap = p["trap_lift"] * gauss(z, lm["clavicle"] - 0.005, 0.040) * smoothstep(p["neck_rx"] * 0.85, p["shoulder_half"] * 0.55, abs(x)) * (1.0 - smoothstep(p["shoulder_half"] * 0.68, p["shoulder_half"] * 1.15, abs(x)))
            ring.append(Vector((x, y, z + trap * 0.34)))
        torso_rings.append(ring)
        torso_vs.append(lerp(0.36, 0.99, t))

    def torso_weights(ri, si, co):
        z = co.z
        if z < lm["waist"]:
            k = smoothstep(lm["hip"], lm["waist"] + 0.02, z)
            return w_mix([("pelvis", 1.0 - k * 0.55), ("spine_01", k * 0.55)])
        if z < lm["rib"]:
            k = smoothstep(lm["waist"], lm["rib"], z)
            return w_mix([("pelvis", (1.0 - k) * 0.35), ("spine_01", 0.65 - k * 0.15), ("spine_02", k * 0.50)])
        if z < lm["chest"] + 0.03:
            k = smoothstep(lm["rib"], lm["chest"] + 0.03, z)
            return w_mix([("spine_01", (1.0 - k) * 0.30), ("spine_02", 0.70 - k * 0.25), ("spine_03", k * 0.55)])
        if z < lm["neck_base"] - 0.01:
            k = smoothstep(lm["chest"] + 0.02, lm["neck_base"], z)
            cl = smoothstep(p["neck_rx"] * 1.15, p["shoulder_half"] * 0.92, abs(co.x)) * 0.36
            side = "clavicle_l" if co.x >= 0 else "clavicle_r"
            return w_mix([("spine_02", max(0.0, (1.0 - k) * 0.25)), ("spine_03", 0.75 + k * 0.25 - cl), (side, cl)])
        k = smoothstep(lm["neck_base"] - 0.01, lm["head_base"], z)
        return w_mix([("spine_03", (1.0 - k) * 0.65), ("neck_01", 0.35 + k * 0.45), ("head", max(0.0, k - 0.3) * 0.35)])

    add_loft_to_bm(bm, uv_layer, dvert_layer, torso_rings, torso_us, torso_vs, torso_weights, close_u=True, cap_bottom=True, cap_top=False, mat_idx=0)

    # Raised 3D FIA Waist Belt (tightly hugs natural waist!)
    belt_rings = []
    belt_vs = []
    for bi in range(5):
        bt = bi / 4.0
        zb = lm["waist"] - 0.022 + bt * 0.044
        t_ref = (zb - z_bot) / (z_top - z_bot)
        brx = interp_curve(t_ref, rx_curve) + 0.0045 + 0.002 * math.sin(bt * math.pi)
        bry = interp_curve(t_ref, ry_curve) + 0.0050 + 0.002 * math.sin(bt * math.pi)
        spine_y = p["lumbar_in"] * (-0.54 * gauss(t_ref, t_waist, 0.11)) + 0.015 * gauss(t_ref, t_chest + 0.03, 0.14)
        ring = []
        for th in thetas:
            sx_dir = math.sin(th)
            fy_dir = -math.cos(th)
            sq = 0.08 if is_f else 0.11
            r_mod = 1.0 + sq * (abs(math.sin(2.0 * th)) ** 1.4 - 0.5)
            ring.append(Vector((sx_dir * brx * r_mod, -fy_dir * bry * r_mod + spine_y, zb)))
        belt_rings.append(ring)
        belt_vs.append(bt)
    add_loft_to_bm(
        bm, uv_layer, dvert_layer, belt_rings, torso_us, belt_vs,
        lambda ri, si, co: w_mix([("pelvis", 0.30), ("spine_01", 0.70)]),
        close_u=True, cap_bottom=True, cap_top=True, mat_idx=1,
    )

    # Belt buckle Velcro tab
    bw, bh, bd = (0.052 if is_f else 0.068), 0.048, 0.014
    by_front = -(p["waist_ry"] + 0.013) - p["lumbar_in"] * 0.54
    bm_tmp = bmesh.new()
    bmesh.ops.create_cube(bm_tmp, size=1.0)
    for v in bm_tmp.verts:
        v.co = Vector((v.co.x * bw, v.co.y * bd + by_front, v.co.z * bh + lm["waist"]))
    bmesh.ops.bevel(bm_tmp, geom=bm_tmp.edges[:], offset=0.004, segments=2, affect='EDGES', clamp_overlap=True)
    v_map = {}
    for v in bm_tmp.verts:
        nv = bm.verts.new(v.co)
        nv[dvert_layer][bone_idx["spine_01"]] = 0.70
        nv[dvert_layer][bone_idx["pelvis"]] = 0.30
        v_map[v] = nv
    for f in bm_tmp.faces:
        nf = bm.faces.new([v_map[v] for v in f.verts])
        nf.smooth = True
        nf.material_index = 1
        for loop in nf.loops:
            loop[uv_layer].uv = (0.5, 0.5)
    bm_tmp.free()

    # ---------- 2. SEAMLESS LEGS + RACING BOOTS ----------
    for side_name, sgn in (("l", 1.0), ("r", -1.0)):
        thigh_b = bone_map[f"thigh_{side_name}"]
        calf_b = bone_map[f"calf_{side_name}"]

        hip_pt = thigh_b["head"].copy()
        knee_pt = thigh_b["tail"].copy()
        ank_pt = calf_b["tail"].copy()

        n_leg = 32
        n_seg_l = 24
        leg_rings = []
        leg_vs = []
        leg_us = [(0.52 if side_name == "l" else 0.76) + 0.22 * (i / n_seg_l) for i in range(n_seg_l)]

        for ri in range(n_leg):
            u = ri / (n_leg - 1)   # 0 = blended seamlessly inside hip/pelvis saddle, 1 = ankle
            if u < 0.52:
                ku = u / 0.52
                center = hip_pt.lerp(knee_pt, ku)
                # Blend top of thigh smoothly flush with outer pelvis/glute curve (ZERO shelf!)
                tuck = smoothstep(0.0, 0.16, ku)
                base_rx = lerp(p["thigh_rx"] * 1.04, p["knee_rx"], ku ** (1.28 if is_f else 1.15))
                base_ry = lerp(p["thigh_ry"] * 1.06, p["knee_ry"], ku ** 1.16)
                r_x = base_rx * lerp(0.84, 1.00, tuck)
                r_y = base_ry * lerp(0.86, 1.00, tuck)
                center.x -= sgn * (1.0 - tuck) * (0.008 if is_f else 0.012)
                center.z += (1.0 - tuck) * 0.068
                outer = p["thigh_outer"] * math.sin(ku * math.pi) * tuck
                center.x += sgn * outer * 0.42
                quad = (0.010 if is_f else 0.015) * gauss(ku, 0.48, 0.24) * tuck
                ham = (0.016 if is_f else 0.012) * gauss(ku, 0.22, 0.24) * tuck
                kneecap = 0.008 * gauss(ku, 0.98, 0.08)
            else:
                ku = (u - 0.52) / 0.48
                center = knee_pt.lerp(ank_pt, ku)
                swell = math.sin(min(1.0, ku * 1.15) * math.pi) ** 1.25
                base_rx = lerp(p["knee_rx"], p["ankle_rx"], ku ** 1.05)
                base_ry = lerp(p["knee_ry"], p["ankle_ry"], ku ** 1.05)
                r_x = base_rx + (p["calf_rx"] - base_rx * 0.85) * swell * 0.52
                r_y = base_ry + (p["calf_ry"] - base_ry * 0.85) * swell * 0.62
                quad = 0.0
                ham = (0.012 if is_f else 0.016) * swell
                kneecap = 0.008 * gauss(ku, 0.02, 0.09)

            ring = []
            for si in range(n_seg_l):
                th = math.pi + 2.0 * math.pi * si / n_seg_l
                dx = math.sin(th) * r_x
                dy = math.cos(th) * r_y
                if dy < 0:
                    dy -= (quad + kneecap) * ((-dy / max(r_y, 1e-4)) ** 1.5)
                if dy > 0:
                    dy += ham * ((dy / max(r_y, 1e-4)) ** 1.5)
                ring.append(Vector((center.x + dx, center.y + dy, center.z)))
            leg_rings.append(ring)
            leg_vs.append(lerp(0.34, 0.04, u))

        def leg_weights(ri, si, co, sname=side_name):
            u = ri / (n_leg - 1)
            th_n, ca_n, ft_n = f"thigh_{sname}", f"calf_{sname}", f"foot_{sname}"
            if u < 0.20:
                k = smoothstep(0.0, 0.20, u)
                return w_mix([("pelvis", (1.0 - k) * 0.62), (th_n, 0.38 + k * 0.62)])
            if u < 0.46:
                return w_mix([(th_n, 1.0)])
            if u < 0.58:
                k = smoothstep(0.46, 0.58, u)
                return w_mix([(th_n, 1.0 - k), (ca_n, k)])
            if u < 0.88:
                return w_mix([(ca_n, 1.0)])
            k = smoothstep(0.88, 1.0, u)
            return w_mix([(ca_n, 1.0 - k * 0.35), (ft_n, k * 0.35)])

        add_loft_to_bm(bm, uv_layer, dvert_layer, leg_rings, leg_us, leg_vs, leg_weights, close_u=True, cap_bottom=False, cap_top=True, mat_idx=0)

        # Racing Boot (flat sole strictly at z=0.000)
        fw, fl, fh = p["foot_w"], p["foot_l"], p["foot_h"]
        ax = ank_pt.x
        y_heel, y_toe = 0.068, 0.068 - fl
        n_foot_rings, n_seg_f = 14, 20
        foot_rings = []
        foot_us = [i / n_seg_f for i in range(n_seg_f)]
        foot_vs = [i / (n_foot_rings - 1) for i in range(n_foot_rings)]
        for ri in range(n_foot_rings):
            u = ri / (n_foot_rings - 1)
            if u < 0.45:
                ku = u / 0.45
                zc = lerp(ank_pt.z + 0.048, fh * 0.72, ku)
                rx = lerp(p["ankle_rx"] * 1.12, fw * 0.94, ku)
                y_front = lerp(ank_pt.y - p["ankle_ry"] * 1.08, lerp(-0.040, y_toe + 0.055, ku), ku ** 1.35)
                y_back = lerp(ank_pt.y + p["ankle_ry"] * 1.10, y_heel, ku)
            else:
                ku = (u - 0.45) / 0.55
                zc = lerp(fh * 0.72, 0.0, ku)
                rx = fw * (0.98 + 0.06 * math.sin(ku * math.pi))
                y_front = lerp(y_toe + 0.055, y_toe, smoothstep(0.0, 0.85, ku))
                y_back = y_heel + 0.008 * math.sin(ku * math.pi * 0.7)
            yc = 0.5 * (y_front + y_back)
            ry = 0.5 * (y_back - y_front)
            ring = []
            for si in range(n_seg_f):
                th = 2.0 * math.pi * si / n_seg_f
                sx_v = math.sin(th)
                sy_v = -math.cos(th)
                asym = -sgn * 0.007 * (1.0 if sy_v < 0 else 0.0) * (1.0 - abs(sx_v))
                z_v = zc if u < 0.92 else 0.0
                ring.append(Vector((ax + sx_v * rx * (0.86 if sy_v < -0.5 else 1.0) + asym, yc + sy_v * ry, max(0.0, z_v))))
            foot_rings.append(ring)
        add_loft_to_bm(
            bm, uv_layer, dvert_layer, foot_rings, foot_us, foot_vs,
            lambda ri, si, co, sname=side_name: w_mix([(f"foot_{sname}", 1.0 - smoothstep(-0.075, -0.145, co.y)), (f"toe_{sname}", smoothstep(-0.075, -0.145, co.y))]),
            close_u=True, cap_bottom=True, cap_top=True, mat_idx=2,
        )

    # ---------- 3. SEAMLESS ROUNDED SHOULDERS + ARMS + GLOVED HANDS ----------
    for side_name, sgn in (("l", 1.0), ("r", -1.0)):
        ua_b = bone_map[f"upperarm_{side_name}"]
        fa_b = bone_map[f"lowerarm_{side_name}"]
        ha_b = bone_map[f"hand_{side_name}"]

        sh_pt = ua_b["head"].copy()
        el_pt = ua_b["tail"].copy()
        wr_pt = fa_b["tail"].copy()
        tip_pt = ha_b["tail"].copy()

        def seg_frame(d: Vector):
            dn = d.normalized()
            ref = Vector((0.0, 1.0, 0.0)) if abs(dn.dot(Vector((0.0, 1.0, 0.0)))) <= 0.92 else Vector((1.0, 0.0, 0.0))
            u_ax = dn.cross(ref).normalized()
            v_ax = dn.cross(u_ax).normalized()
            return dn, u_ax, v_ax

        ua_d, ua_u, ua_v = seg_frame(el_pt - sh_pt)
        fa_d, fa_u, fa_v = seg_frame(wr_pt - el_pt)

        # Seamless rounded deltoid cap rotating WITH the arm (zero pinch overhead!)
        delt_r = p["upper_arm_r"] * (1.12 if is_f else 1.18) + p["deltoid_bulge"] * 0.16
        delt_center = sh_pt + Vector((-sgn * 0.016, 0.003, -0.010))
        rot_sh = Matrix.Rotation(math.radians(sgn * (18.0 if is_f else 15.0)), 4, 'Y')
        add_ellipsoid_to_bm(
            bm, uv_layer, dvert_layer,
            delt_center,
            Vector((delt_r * 1.10, delt_r * 1.02, delt_r * 1.08)),
            rot_sh,
            w_mix([("spine_03", 0.16), (f"clavicle_{side_name}", 0.34), (f"upperarm_{side_name}", 0.50)]),
            mat_idx=0, segs=22, rings=14,
        )

        # Arm tube overlaps deeply inside deltoid cap so high overhead fist pumps stay solid!
        n_arm, n_seg_a = 26, 20
        arm_rings = []
        arm_us = [(0.02 if side_name == "l" else 0.26) + 0.22 * (i / n_seg_a) for i in range(n_seg_a)]
        arm_vs = []

        for ri in range(n_arm):
            u = ri / (n_arm - 1)
            if u < 0.50:
                ku = u / 0.50
                center = sh_pt.lerp(el_pt, ku) - ua_d * ((1.0 - smoothstep(0.0, 0.22, ku)) * 0.036)
                u_ax, v_ax = ua_u, ua_v
                tuck = smoothstep(0.0, 0.20, ku)
                bicep = (0.004 if is_f else 0.011) * gauss(ku, 0.46, 0.22)
                base_r = lerp(p["upper_arm_r"] * 1.10, p["elbow_r"], ku)
                r = (base_r + bicep) * lerp(0.86, 1.0, tuck)
                r_y = r * (0.98 if is_f else 1.04)
            else:
                ku = (u - 0.50) / 0.50
                center = el_pt.lerp(wr_pt, ku)
                u_ax, v_ax = fa_u, fa_v
                fc = (0.003 if is_f else 0.009) * gauss(ku, 0.28, 0.22)
                r = lerp(p["forearm_r"], p["wrist_r"], ku ** 0.92) + fc
                r_y = r * 0.95
            ring = [center + u_ax * (math.cos(2.0 * math.pi * si / n_seg_a) * r) + v_ax * (math.sin(2.0 * math.pi * si / n_seg_a) * r_y) for si in range(n_seg_a)]
            arm_rings.append(ring)
            arm_vs.append(lerp(0.32, 0.03, u))

        def arm_weights(ri, si, co, sname=side_name):
            u = ri / (n_arm - 1)
            cl_n, ua_n, la_n = f"clavicle_{sname}", f"upperarm_{sname}", f"lowerarm_{sname}"
            if u < 0.14:
                k = smoothstep(0.0, 0.14, u)
                return w_mix([("spine_03", (1.0 - k) * 0.16), (cl_n, (1.0 - k) * 0.26), (ua_n, 0.58 + k * 0.42)])
            if u < 0.44:
                return w_mix([(ua_n, 1.0)])
            if u < 0.56:
                k = smoothstep(0.44, 0.56, u)
                return w_mix([(ua_n, 1.0 - k), (la_n, k)])
            return w_mix([(la_n, 1.0)])

        add_loft_to_bm(bm, uv_layer, dvert_layer, arm_rings, arm_us, arm_vs, arm_weights, close_u=True, cap_bottom=False, cap_top=True, mat_idx=0)

        # Tailored curved shoulder epaulet hugging flush along the downward trapezius slope!
        ep_c = Vector((sgn * (p["shoulder_half"] * 0.66), 0.004, lm["clavicle"] - (0.022 if is_f else 0.020)))
        bm_ep = bmesh.new()
        bmesh.ops.create_cube(bm_ep, size=1.0)
        slope = math.radians(sgn * (24.0 if is_f else 17.0))
        rot_ep = Matrix.Rotation(slope, 4, 'Y')
        for v in bm_ep.verts:
            local = Vector((v.co.x * (0.072 if is_f else 0.092), v.co.y * (0.044 if is_f else 0.056), v.co.z * 0.011))
            v.co = ep_c + (rot_ep @ local)
        bmesh.ops.bevel(bm_ep, geom=bm_ep.edges[:], offset=0.003, segments=2, affect='EDGES', clamp_overlap=True)
        v_map = {}
        for v in bm_ep.verts:
            nv = bm.verts.new(v.co)
            nv[dvert_layer][bone_idx[f"clavicle_{side_name}"]] = 0.65
            nv[dvert_layer][bone_idx["spine_03"]] = 0.35
            v_map[v] = nv
        for f in bm_ep.faces:
            nf = bm.faces.new([v_map[v] for v in f.verts])
            nf.smooth = True
            nf.material_index = 1
            for loop in nf.loops:
                loop[uv_layer].uv = (0.5, 0.5)
        bm_ep.free()

        # Gloved Hand (cuff + palm + fingers + thumb)
        ha_d, ha_u, ha_v = seg_frame(tip_pt - wr_pt)
        hw, hl = p["hand_w"], p["hand_l"]
        hand_rings = []
        for ri in range(9):
            u = ri / 8.0
            center = wr_pt + ha_d * lerp(-0.020, hl, u) + ha_u * (-sgn * 0.012 * (u ** 2.2))
            w_rad = interp_curve(u, [(0.0, p["wrist_r"] * 1.18), (0.20, p["wrist_r"] * 1.06), (0.52, hw * 1.05), (0.76, hw * 0.96), (1.0, hw * 0.56)])
            t_rad = interp_curve(u, [(0.0, p["wrist_r"] * 1.10), (0.22, hw * 0.44), (0.58, hw * 0.48), (0.85, hw * 0.36), (1.0, hw * 0.22)])
            hand_rings.append([center + ha_v * (math.sin(2.0 * math.pi * si / 14) * w_rad) + ha_u * (math.cos(2.0 * math.pi * si / 14) * t_rad) for si in range(14)])
        add_loft_to_bm(
            bm, uv_layer, dvert_layer, hand_rings, [i / 14 for i in range(14)], [i / 8 for i in range(9)],
            lambda ri, si, co, sname=side_name: w_mix([(f"lowerarm_{sname}", 0.55 if ri == 0 else 0.15 if ri == 1 else 0.0), (f"hand_{sname}", 0.45 if ri == 0 else 0.85 if ri == 1 else 1.0)]),
            close_u=True, cap_bottom=True, cap_top=True, mat_idx=3,
        )
        add_ellipsoid_to_bm(
            bm, uv_layer, dvert_layer,
            wr_pt + ha_d * (hl * 0.38) + ha_v * (sgn * hw * 0.72) + ha_u * (-sgn * hw * 0.22),
            Vector((hw * 0.25, hw * 0.27, hl * 0.22)),
            Matrix.Identity(4),
            w_mix([(f"hand_{side_name}", 1.0)]),
            mat_idx=3, segs=12, rings=8,
        )

    # ---------- 4. FIA HELMET + VISOR + HARDWARE + PONYTAIL ----------
    hc = Vector((0.0, -0.008, lm["head_base"] + (lm["crown"] - lm["head_base"]) * 0.50))
    hsx, hsy, hsz = p["helmet_scale"]

    def helmet_ring_loft(rows, sweep=math.pi, mat_idx=4, segs=36, full_wrap=False):
        rings = []
        us = [i / segs for i in range(segs + (0 if full_wrap else 1))]
        vs = [i / (len(rows) - 1) for i in range(len(rows))]
        for dy, rx, ry_d, cy in rows:
            ring = []
            for frac in us:
                ang = (frac * 2.0 * math.pi + math.pi) if full_wrap else ((1.0 - 2.0 * frac) * sweep)
                ring.append(hc + Vector((math.sin(ang) * rx * hsx, (cy - math.cos(ang) * ry_d) * hsy, dy * hsz)))
            rings.append(ring)
        add_loft_to_bm(bm, uv_layer, dvert_layer, rings, us, vs, lambda ri, si, co: w_mix([("head", 1.0)]), close_u=full_wrap, mat_idx=mat_idx)

    helmet_ring_loft([
        ( 0.145, 0.004, 0.004,  0.015),
        ( 0.140, 0.044, 0.052,  0.015),
        ( 0.125, 0.076, 0.088,  0.015),
        ( 0.100, 0.100, 0.114,  0.014),
        ( 0.068, 0.116, 0.130,  0.012),
        ( 0.032, 0.123, 0.142,  0.010),
        ( 0.000, 0.124, 0.148,  0.008),
        (-0.036, 0.121, 0.151,  0.002),
        (-0.074, 0.116, 0.154, -0.006),
        (-0.106, 0.109, 0.153, -0.015),
        (-0.126, 0.100, 0.142, -0.016),
        (-0.134, 0.088, 0.120, -0.010),
    ], mat_idx=4, segs=36, full_wrap=True)

    helmet_ring_loft([
        (-0.120, 0.104, 0.146, -0.016),
        (-0.134, 0.102, 0.138, -0.015),
        (-0.144, 0.088, 0.114, -0.008),
        (-0.148, 0.052, 0.064,  0.000),
    ], mat_idx=6, segs=28, full_wrap=True)

    helmet_ring_loft([
        ( 0.060, 0.123, 0.146,  0.007),
        ( 0.016, 0.129, 0.158,  0.004),
        (-0.040, 0.124, 0.165, -0.002),
    ], sweep=1.46, mat_idx=6, segs=24, full_wrap=False)

    helmet_ring_loft([
        ( 0.051, 0.126, 0.150,  0.006),
        ( 0.032, 0.130, 0.157,  0.004),
        ( 0.004, 0.132, 0.163,  0.001),
        (-0.031, 0.128, 0.169, -0.002),
    ], sweep=1.38, mat_idx=5, segs=24, full_wrap=False)

    # Rear aero spoiler sitting flush on helmet shell curve
    spoiler_rows = [(0.088, 0.086, 0.016, 0.105), (0.066, 0.098, 0.028, 0.130), (0.044, 0.088, 0.016, 0.122)]
    rings_sp = [[hc + Vector(((-1.0 + 2.0 * i / 12) * w * hsx, (cy + d * (1.0 - ((-1.0 + 2.0 * i / 12) ** 2) * 0.65)) * hsy, dy * hsz)) for i in range(13)] for dy, w, d, cy in spoiler_rows]
    add_loft_to_bm(bm, uv_layer, dvert_layer, rings_sp, [i / 12 for i in range(13)], [0.0, 0.5, 1.0], lambda ri, si, co: w_mix([("head", 1.0)]), close_u=False, mat_idx=6)

    # Visor pivot discs
    for sgn in (-1.0, 1.0):
        bm_d = bmesh.new()
        bmesh.ops.create_cone(bm_d, cap_ends=True, segments=18, radius1=0.017 * hsx, radius2=0.017 * hsx, depth=0.008)
        bmesh.ops.transform(bm_d, matrix=Matrix.Translation(hc + Vector((sgn * 0.125 * hsx, -0.024 * hsy, 0.010 * hsz))) @ Matrix.Rotation(math.pi / 2.0, 4, 'Y'), verts=bm_d.verts)
        v_map = {}
        for v in bm_d.verts:
            nv = bm.verts.new(v.co)
            nv[dvert_layer][bone_idx["head"]] = 1.0
            v_map[v] = nv
        for f in bm_d.faces:
            nf = bm.faces.new([v_map[v] for v in f.verts])
            nf.smooth = True
            nf.material_index = 6
            for loop in nf.loops:
                loop[uv_layer].uv = (0.5, 0.5)
        bm_d.free()

    # ---------- 5. SCULPTED PONYTAIL (FEMALE DRIVERS) ----------
    if p["ponytail"]:
        pt_b1, pt_b2 = bone_map["ponytail_01"], bone_map["ponytail_02"]
        c0 = pt_b1["head"] + Vector((0.0, -0.016, 0.006))
        c1 = pt_b1["tail"] + Vector((0.0, 0.026, 0.010))
        c2 = pt_b2["tail"] + Vector((0.0, 0.020, -0.012))
        n_pt, n_seg_pt = 16, 14
        pt_rings = []
        for ri in range(n_pt):
            u = ri / (n_pt - 1)
            pos = ((1 - u) ** 2) * c0 + 2 * (1 - u) * u * c1 + (u ** 2) * c2
            tan = (2 * (1 - u) * (c1 - c0) + 2 * u * (c2 - c1)).normalized()
            ax_x = Vector((1.0, 0.0, 0.0))
            ax_y = tan.cross(ax_x).normalized()
            rad_x = interp_curve(u, [(0.0, 0.022), (0.14, 0.033), (0.45, 0.038), (0.78, 0.025), (1.0, 0.006)])
            rad_y = rad_x * 0.80
            ring = [pos + ax_x * (math.sin(2.0 * math.pi * si / n_seg_pt) * rad_x * (1.0 + 0.08 * math.sin(10.0 * math.pi * si / n_seg_pt + u * 6.0))) + ax_y * (math.cos(2.0 * math.pi * si / n_seg_pt) * rad_y) for si in range(n_seg_pt)]
            pt_rings.append(ring)

        def pt_weights(ri, si, co):
            u = ri / (n_pt - 1)
            if u < 0.25:
                k = u / 0.25
                return w_mix([("head", 1.0 - k * 0.55), ("ponytail_01", k * 0.55)])
            if u < 0.65:
                k = (u - 0.25) / 0.40
                return w_mix([("ponytail_01", 1.0 - k), ("ponytail_02", k)])
            return w_mix([("ponytail_02", 1.0)])

        add_loft_to_bm(bm, uv_layer, dvert_layer, pt_rings, [i / n_seg_pt for i in range(n_seg_pt)], [i / (n_pt - 1) for i in range(n_pt)], pt_weights, close_u=True, cap_bottom=True, cap_top=True, mat_idx=7)

    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    mesh = bpy.data.meshes.new(f"{name}_mesh")
    bm.to_mesh(mesh)
    bm.free()
    for v in mesh.vertices:
        if v.co.z < 0.0:
            v.co.z = 0.0
    for poly in mesh.polygons:
        poly.use_smooth = True

    obj = bpy.data.objects.new(name, mesh)
    bpy.context.collection.objects.link(obj)
    for b in bones_spec:
        obj.vertex_groups.new(name=b["name"])

    sw = p["swatch"]
    for mn in mat_names:
        mat = bpy.data.materials.new(f"{name}_{mn}")
        bsdf = mat.node_tree.nodes.get("Principled BSDF")
        if mn == "suit":
            bsdf.inputs["Base Color"].default_value = sw["base"]
            bsdf.inputs["Roughness"].default_value = 0.64
        elif mn == "trim":
            bsdf.inputs["Base Color"].default_value = sw["accent"]
            bsdf.inputs["Roughness"].default_value = 0.36
        elif mn == "boots":
            bsdf.inputs["Base Color"].default_value = (0.04, 0.045, 0.055, 1.0)
            bsdf.inputs["Roughness"].default_value = 0.44
        elif mn == "gloves":
            bsdf.inputs["Base Color"].default_value = (0.06, 0.065, 0.08, 1.0)
            bsdf.inputs["Roughness"].default_value = 0.50
        elif mn == "helmet_shell":
            bsdf.inputs["Base Color"].default_value = sw["helmet"]
            bsdf.inputs["Roughness"].default_value = 0.16
            if "Coat Weight" in bsdf.inputs:
                bsdf.inputs["Coat Weight"].default_value = 1.0
        elif mn == "helmet_visor":
            bsdf.inputs["Base Color"].default_value = (0.02, 0.05, 0.11, 1.0)
            bsdf.inputs["Metallic"].default_value = 0.90
            bsdf.inputs["Roughness"].default_value = 0.06
        elif mn == "helmet_hw":
            bsdf.inputs["Base Color"].default_value = (0.10, 0.11, 0.14, 1.0)
            bsdf.inputs["Roughness"].default_value = 0.45
        elif mn == "hair":
            bsdf.inputs["Base Color"].default_value = sw["hair"]
            bsdf.inputs["Roughness"].default_value = 0.46
        obj.data.materials.append(mat)

    return obj, mat_names


def build_armature(name: str, bones_spec: list[dict]):
    arm_data = bpy.data.armatures.new(f"{name}_arm")
    arm_obj = bpy.data.objects.new(f"{name}_rig", arm_data)
    bpy.context.collection.objects.link(arm_obj)
    bpy.context.view_layer.objects.active = arm_obj
    bpy.ops.object.mode_set(mode='EDIT')
    edit_bones = {}
    for b in bones_spec:
        eb = arm_data.edit_bones.new(b["name"])
        eb.head = b["head"]
        eb.tail = b["tail"]
        if b["parent"]:
            eb.parent = edit_bones[b["parent"]]
            eb.use_connect = False
        eb.align_roll(Vector((0.0, -1.0, 0.0)))
        edit_bones[b["name"]] = eb
    bpy.ops.object.mode_set(mode='OBJECT')
    return arm_obj


# ---------------------------------------------------------------------------
# Poses & Animations — Explicit Character-Space Limb Aiming (ZERO Sign Bugs!)
# Character space (Blender): +X = character LEFT, -Y = FRONT (toward camera), +Z = UP
# ---------------------------------------------------------------------------
def aim_world_mat(arm_obj, bone_name: str, target_dir: Vector, twist_deg: float = 0.0) -> Matrix:
    """Compute world rotation matrix aligning bone's rest axis (+Y bone tail) with target_dir."""
    b = arm_obj.data.bones[bone_name]
    rest_dir = (b.tail_local - b.head_local).normalized()
    t = target_dir.normalized()
    q_align = rest_dir.rotation_difference(t)
    q_twist = Quaternion(t, math.radians(twist_deg))
    return ((q_twist @ q_align) @ b.matrix_local.to_quaternion()).to_matrix().to_4x4()


def rot_xyz(rx_deg=0.0, ry_deg=0.0, rz_deg=0.0) -> Matrix:
    """Small torso/pelvis/head Euler offset in Blender space (+X left, +Y back, +Z up)."""
    return Euler((math.radians(rx_deg), math.radians(ry_deg), math.radians(rz_deg)), 'XYZ').to_matrix().to_4x4()


def apply_pose_targets(arm_obj, rot_deltas: dict[str, Matrix], aim_dirs: dict[str, Vector]):
    deps_bones = arm_obj.data.bones
    pbones = arm_obj.pose.bones
    for pb in pbones:
        pb.rotation_mode = 'QUATERNION'
        pb.rotation_quaternion = Quaternion()
        pb.location = Vector((0, 0, 0))
    world_mats = {}
    for b in deps_bones:
        pb = pbones[b.name]
        rest_w = b.matrix_local.to_3x3()
        p_name = b.parent.name if b.parent else None
        p_delta = world_mats[p_name]["delta"] if p_name else Matrix.Identity(3)

        if b.name in aim_dirs:
            # Explicit character-space direction vector! (rotated by torso/pelvis only if torso limb? No, world aim!)
            rest_dir = (b.tail_local - b.head_local).normalized()
            t_dir = aim_dirs[b.name].normalized()
            # Apply parent's yaw only for natural arm carriage when body turns? Using explicit dir keeps hands exact!
            q_align = rest_dir.rotation_difference(t_dir)
            total_delta = q_align.to_matrix()
            target_rot = total_delta @ rest_w
        else:
            own = rot_deltas.get(b.name, Matrix.Identity(4)).to_3x3()
            total_delta = p_delta @ own
            target_rot = total_delta @ rest_w

        if b.parent:
            parent_rest_rot = b.parent.matrix_local.to_3x3()
            parent_cur_rot = world_mats[p_name]["rot"]
            rest_rel = parent_rest_rot.inverted() @ rest_w
            q = (parent_cur_rot @ rest_rel).inverted() @ target_rot
        else:
            q = rest_w.inverted() @ target_rot
        pb.rotation_quaternion = q.to_quaternion().normalized()
        world_mats[b.name] = {"delta": total_delta, "rot": target_rot}


def ground_armature_to_mesh(arm_obj, mesh_obj, hip_shift: Vector):
    pb_pelvis = arm_obj.pose.bones["pelvis"]
    rest_p = arm_obj.data.bones["pelvis"].matrix_local.to_3x3().inverted()
    pb_pelvis.location = rest_p @ Vector((hip_shift.x, hip_shift.y, 0.0))
    bpy.context.view_layer.update()
    dg = bpy.context.evaluated_depsgraph_get()
    eval_obj = mesh_obj.evaluated_get(dg)
    eval_mesh = eval_obj.to_mesh()
    min_z = min(v.co.z for v in eval_mesh.vertices)
    eval_obj.to_mesh_clear()
    pb_pelvis.location = rest_p @ Vector((hip_shift.x, hip_shift.y, -min_z))
    bpy.context.view_layer.update()


def sample_clip_pose(clip_name: str, t: float) -> tuple[dict[str, Matrix], dict[str, Vector], Vector]:
    """Return (rot_deltas, aim_dirs, hip_shift). Remember: +X left, -Y front, +Z up."""
    w = 2.0 * math.pi * t
    breath = math.sin(w * 2.0)
    sway = math.sin(w)
    pump = math.sin(w * 3.0)
    wv = math.sin(w * 2.0)
    wave2 = math.sin(w * 3.0 - 0.7)

    r: dict[str, Matrix] = {}
    a: dict[str, Vector] = {}
    hip_shift = Vector((0, 0, 0))

    if clip_name == "f_p1":
        # Female Winner (P1): confident contrapposto! Weight shifted onto right leg (-X),
        # left hand resting cleanly on waist/hip, right arm raised high in champion fist pump!
        hip_shift = Vector((-0.032 - 0.008 * sway, 0.0, 0.0))
        r["pelvis"]      = rot_xyz(-1.5, -5.0 - 1.2 * sway, -10.0 + 3.0 * sway)
        r["spine_01"]    = rot_xyz( 1.0 - 0.8 * breath, 3.8 + 1.0 * sway, 5.0)
        r["spine_02"]    = rot_xyz( 2.0 - 1.0 * breath, 2.8, 4.0)
        r["spine_03"]    = rot_xyz( 1.5, 1.2, 2.5)
        r["neck_01"]     = rot_xyz(-1.0, -2.0, 1.0)
        r["head"]        = rot_xyz( 1.5 + 2.0 * wave2, -1.5, -3.0 + 7.0 * sway)

        # Legs: right leg straight weight-bearing, left leg gently angled forward & slightly outward!
        a["thigh_r"]     = Vector(( 0.04,  0.02, -1.00))
        a["calf_r"]      = Vector(( 0.02,  0.04, -1.00))
        a["foot_r"]      = Vector((-0.08, -1.00, -0.02))
        a["thigh_l"]     = Vector(( 0.14, -0.22, -0.96))
        a["calf_l"]      = Vector(( 0.06,  0.18, -0.98))
        a["foot_l"]      = Vector(( 0.18, -1.00, -0.02))

        # Left hand resting firmly on hip (elbow flared outward to +X, forearm inward to -X / front!)
        a["upperarm_l"]  = Vector(( 0.68,  0.12, -0.72))
        a["lowerarm_l"]  = Vector((-0.78, -0.52, -0.34))
        a["hand_l"]      = Vector((-0.72, -0.45, -0.52))

        # Right arm raised high in champion fist pump! (-X right, -Y front, +Z up!)
        a["upperarm_r"]  = Vector((-0.76, -0.38,  0.52 + 0.16 * pump))
        a["lowerarm_r"]  = Vector((-0.14, -0.30,  0.94))
        a["hand_r"]      = Vector(( 0.04, -0.20,  0.98))

        r["ponytail_01"] = rot_xyz( 8.0 + 5.0 * pump, 5.0 * sway, 8.0 * sway)
        r["ponytail_02"] = rot_xyz( 6.0 + 7.0 * wave2, 7.0 * sway, 6.0 * sway)

    elif clip_name == "m_p1":
        # Male Winner (P1): wide commanding athletic stance, broad chest proud,
        # right fist pumped sky-high + left arm bent strong at rib/chest level!
        hip_shift = Vector((0.012 * sway, 0.0, 0.0))
        r["pelvis"]     = rot_xyz(-0.5, -1.5 * sway, 7.0 + 3.0 * sway)
        r["spine_01"]   = rot_xyz( 1.5 - 0.8 * breath, 1.5 * sway, -3.0)
        r["spine_02"]   = rot_xyz( 3.0 - 1.2 * breath, 0.0, -3.0)
        r["spine_03"]   = rot_xyz( 2.0, 0.0, -1.5)
        r["neck_01"]    = rot_xyz(-1.5, 0.0, 0.5)
        r["head"]       = rot_xyz( 3.0 + 2.0 * wave2, 0.0, 2.0 + 6.0 * sway)

        # Wide planted athletic stance (feet wider than hips, toes slightly out!)
        a["thigh_r"]    = Vector((-0.18,  0.00, -0.98))
        a["calf_r"]     = Vector((-0.08,  0.05, -0.99))
        a["foot_r"]     = Vector((-0.24, -0.97,  0.00))
        a["thigh_l"]    = Vector(( 0.18, -0.02, -0.98))
        a["calf_l"]     = Vector(( 0.08,  0.05, -0.99))
        a["foot_l"]     = Vector(( 0.24, -0.97,  0.00))

        # Left arm: strong braced victory fist at side/waist!
        a["upperarm_l"] = Vector(( 0.72,  0.06, -0.69))
        a["lowerarm_l"] = Vector((-0.45, -0.78,  0.22 + 0.14 * pump))
        a["hand_l"]     = Vector((-0.30, -0.70,  0.64))

        # Right arm: commanding fist pump raised overhead!
        a["upperarm_r"] = Vector((-0.78, -0.32,  0.54 + 0.18 * pump))
        a["lowerarm_r"] = Vector((-0.10, -0.26,  0.96))
        a["hand_r"]     = Vector(( 0.06, -0.18,  0.98))

    elif clip_name == "f_p2":
        # Female Runner-up (P2, left bay): graceful contrapposto, right hand on hip, left arm waving!
        hip_shift = Vector((0.030 + 0.007 * sway, 0.0, 0.0))
        r["pelvis"]      = rot_xyz(-1.0, 4.8 + 1.2 * sway, 10.0 - 2.5 * sway)
        r["spine_01"]    = rot_xyz( 1.0 - 0.8 * breath, -3.5 - 1.0 * sway, -5.0)
        r["spine_02"]    = rot_xyz( 1.8 - 1.0 * breath, -2.5, -4.0)
        r["spine_03"]    = rot_xyz( 1.2, -1.2, -2.0)
        r["neck_01"]     = rot_xyz(-0.8, 1.8, -1.0)
        r["head"]        = rot_xyz(-0.5 + 2.0 * breath, 2.0, 3.0 - 6.0 * sway)

        a["thigh_l"]     = Vector((-0.04,  0.02, -1.00))
        a["calf_l"]      = Vector((-0.02,  0.04, -1.00))
        a["foot_l"]      = Vector(( 0.08, -1.00, -0.02))
        a["thigh_r"]     = Vector((-0.14, -0.20, -0.97))
        a["calf_r"]      = Vector((-0.05,  0.16, -0.98))
        a["foot_r"]      = Vector((-0.16, -1.00, -0.02))

        # Right hand rests gracefully on hip
        a["upperarm_r"]  = Vector((-0.68,  0.12, -0.72))
        a["lowerarm_r"]  = Vector(( 0.78, -0.52, -0.34))
        a["hand_r"]      = Vector(( 0.72, -0.45, -0.52))

        # Left arm raised open friendly wave toward crowd/camera!
        a["upperarm_l"]  = Vector(( 0.88, -0.26,  0.38))
        a["lowerarm_l"]  = Vector(( 0.24 + 0.22 * wv, -0.26, 0.92))
        a["hand_l"]      = Vector(( 0.16 + 0.28 * wv, -0.20, 0.94))

        r["ponytail_01"] = rot_xyz( 6.0 + 4.0 * breath, -5.0 * sway, -6.0 * sway)
        r["ponytail_02"] = rot_xyz( 5.0 + 6.0 * wave2, -7.0 * sway, -5.0 * sway)

    elif clip_name == "m_p2":
        # Male Runner-up (P2): broad proud power poise, both hands braced firmly on hips/waist!
        hip_shift = Vector((0.010 * sway, 0.0, 0.0))
        r["pelvis"]     = rot_xyz(-0.5, -1.2 * sway, 6.0 + 2.0 * sway)
        r["spine_01"]   = rot_xyz( 1.5 - 0.8 * breath, 1.0 * sway, -2.5)
        r["spine_02"]   = rot_xyz( 2.5 - 1.0 * breath, 0.0, -2.0)
        r["spine_03"]   = rot_xyz( 1.5, 0.0, -1.0)
        r["neck_01"]    = rot_xyz(-1.0, 0.0, 0.0)
        r["head"]       = rot_xyz(-1.0 + 2.5 * wv, 0.0, -3.0 + 7.0 * sway)

        a["thigh_r"]    = Vector((-0.16,  0.00, -0.99))
        a["calf_r"]     = Vector((-0.08,  0.04, -0.99))
        a["foot_r"]     = Vector((-0.22, -0.97,  0.00))
        a["thigh_l"]    = Vector(( 0.16,  0.00, -0.99))
        a["calf_l"]     = Vector(( 0.08,  0.04, -0.99))
        a["foot_l"]     = Vector(( 0.22, -0.97,  0.00))

        # Both hands braced firmly at waist/hips, elbows flared wide showing broad male shoulders!
        a["upperarm_l"] = Vector(( 0.72,  0.10, -0.68))
        a["lowerarm_l"] = Vector((-0.76, -0.54, -0.36))
        a["hand_l"]     = Vector((-0.72, -0.45, -0.50))
        a["upperarm_r"] = Vector((-0.72,  0.10, -0.68))
        a["lowerarm_r"] = Vector(( 0.76, -0.54, -0.36))
        a["hand_r"]     = Vector(( 0.72, -0.45, -0.50))

    elif clip_name == "f_p3":
        # Female Third (P3, right bay): upbeat wave + hand on hip contrapposto!
        hip_shift = Vector((-0.028 - 0.007 * sway, 0.0, 0.0))
        r["pelvis"]      = rot_xyz(-1.0, -4.5 - 1.2 * sway, -9.0 + 3.0 * sway)
        r["spine_01"]    = rot_xyz( 0.8 - 0.8 * breath, 3.2 + 1.0 * sway, 4.5)
        r["spine_02"]    = rot_xyz( 1.5 - 1.0 * breath, 2.2, 3.5)
        r["spine_03"]    = rot_xyz( 1.0, 1.0, 2.0)
        r["neck_01"]     = rot_xyz(-0.8, -1.5, 1.0)
        r["head"]        = rot_xyz( 0.0 + 2.0 * breath, -1.8, -5.0 + 6.0 * sway)

        a["thigh_r"]     = Vector(( 0.04,  0.02, -1.00))
        a["calf_r"]      = Vector(( 0.02,  0.04, -1.00))
        a["foot_r"]      = Vector((-0.08, -1.00, -0.02))
        a["thigh_l"]     = Vector(( 0.13, -0.18, -0.97))
        a["calf_l"]      = Vector(( 0.05,  0.14, -0.99))
        a["foot_l"]      = Vector(( 0.16, -1.00, -0.02))

        a["upperarm_l"]  = Vector(( 0.66,  0.12, -0.74))
        a["lowerarm_l"]  = Vector((-0.78, -0.52, -0.34))
        a["hand_l"]      = Vector((-0.72, -0.44, -0.52))

        a["upperarm_r"]  = Vector((-0.88, -0.26,  0.38))
        a["lowerarm_r"]  = Vector((-0.24 - 0.22 * wv, -0.26, 0.92))
        a["hand_r"]      = Vector((-0.16 - 0.28 * wv, -0.20, 0.94))

        r["ponytail_01"] = rot_xyz( 6.0 + 4.0 * pump, 5.0 * sway, 6.0 * sway)
        r["ponytail_02"] = rot_xyz( 5.0 + 6.0 * wave2, 7.0 * sway, 5.0 * sway)

    else:  # "m_p3"
        # Male Third (P3, right bay): wide athletic base, left hand on hip, right arm enthusiastic wave!
        hip_shift = Vector((-0.012 * sway, 0.0, 0.0))
        r["pelvis"]     = rot_xyz(-0.5, 1.5 * sway, -9.0 + 3.0 * sway)
        r["spine_01"]   = rot_xyz( 1.2 - 0.8 * breath, -1.5 * sway, 3.5)
        r["spine_02"]   = rot_xyz( 2.2 - 1.0 * breath, 0.0, 3.0)
        r["spine_03"]   = rot_xyz( 1.5, 0.0, 1.5)
        r["neck_01"]    = rot_xyz(-1.2, 0.0, 0.0)
        r["head"]       = rot_xyz( 1.0 + 2.0 * wave2, 0.0, -5.0 + 7.0 * sway)

        a["thigh_r"]    = Vector((-0.17,  0.00, -0.99))
        a["calf_r"]     = Vector((-0.08,  0.04, -0.99))
        a["foot_r"]     = Vector((-0.22, -0.97,  0.00))
        a["thigh_l"]    = Vector(( 0.17,  0.00, -0.99))
        a["calf_l"]     = Vector(( 0.08,  0.04, -0.99))
        a["foot_l"]     = Vector(( 0.22, -0.97,  0.00))

        a["upperarm_l"] = Vector(( 0.72,  0.10, -0.68))
        a["lowerarm_l"] = Vector((-0.76, -0.54, -0.36))
        a["hand_l"]     = Vector((-0.72, -0.45, -0.50))

        a["upperarm_r"] = Vector((-0.88, -0.28,  0.38))
        a["lowerarm_r"] = Vector((-0.22 - 0.22 * wv, -0.28, 0.92))
        a["hand_r"]     = Vector((-0.14 - 0.26 * wv, -0.22, 0.94))

    return r, a, hip_shift


# ---------------------------------------------------------------------------
# Coordinate conversion: Blender (X, Y, Z) -> Three.js (X, Z, -Y)
# ---------------------------------------------------------------------------
def b2t_vec(v: Vector) -> list[float]:
    return [round(float(v.x), 4), round(float(v.z), 4), round(float(-v.y), 4)]


C_B2T = Matrix(((1.0, 0.0, 0.0), (0.0, 0.0, 1.0), (0.0, -1.0, 0.0)))
C_B2T_INV = C_B2T.transposed()


def b2t_mat_local(m_blender: Matrix) -> tuple[list[float], list[float]]:
    m3 = C_B2T @ m_blender.to_3x3() @ C_B2T_INV
    t = C_B2T @ m_blender.to_translation()
    q = m3.to_quaternion().normalized()
    return [round(t.x, 4), round(t.y, 4), round(t.z, 4)], [round(q.x, 4), round(q.y, 4), round(q.z, 4), round(q.w, 4)]


def export_rig_data(name: str, p: dict, lm: dict, bones_spec: list[dict], mesh_obj, arm_obj, mat_names: list[str]) -> dict:
    mod = mesh_obj.modifiers.new("Armature", 'ARMATURE')
    mod.object = arm_obj
    mesh_obj.parent = arm_obj

    # CRITICAL: Blender reorders arm_obj.data.bones depth-first (e.g. ponytail right after head!),
    # so derive bone_idx strictly from arm_obj.data.bones so parent indices & skin weights ALWAYS match!
    deps_bones = list(arm_obj.data.bones)
    bone_idx = {b.name: i for i, b in enumerate(deps_bones)}
    vg_to_bone = {vg.index: bone_idx[vg.name] for vg in mesh_obj.vertex_groups if vg.name in bone_idx}

    nodes = []
    for b in deps_bones:
        m_local = b.parent.matrix_local.inverted() @ b.matrix_local if b.parent else b.matrix_local
        pos, quat = b2t_mat_local(m_local)
        nodes.append({"name": b.name, "parent": bone_idx[b.parent.name] if b.parent else -1, "t": pos, "q": quat})

    mesh = mesh_obj.data
    mesh.calc_loop_triangles()
    uv_data = mesh.uv_layers["UVMap"].data
    parts = {mn: {"p": [], "n": [], "uv": [], "j": [], "w": [], "i": [], "vmap": {}} for mn in mat_names}

    for tri in mesh.loop_triangles:
        mn = mat_names[tri.material_index]
        pd = parts[mn]
        for li in tri.loops:
            loop = mesh.loops[li]
            vi = loop.vertex_index
            uv = uv_data[li].uv
            vn = loop.normal
            key = (vi, round(uv.x, 4), round(uv.y, 4), round(vn.x, 3), round(vn.y, 3), round(vn.z, 3))
            out_i = pd["vmap"].get(key)
            if out_i is None:
                out_i = len(pd["p"]) // 3
                pd["vmap"][key] = out_i
                v = mesh.vertices[vi]
                pd["p"].extend(b2t_vec(v.co))
                pd["n"].extend(b2t_vec(vn))
                pd["uv"].extend([round(float(uv.x), 4), round(float(uv.y), 4)])
                ws = sorted(((vg_to_bone[g.group], g.weight) for g in v.groups if g.group in vg_to_bone and g.weight > 1e-4), key=lambda kv: -kv[1])[:4]
                tot = sum(w for _, w in ws)
                ws = [(bi, w / tot) for bi, w in ws] if tot > 0 else [(0, 1.0)]
                while len(ws) < 4:
                    ws.append((0, 0.0))
                pd["j"].extend(bi for bi, _ in ws)
                pd["w"].extend(round(float(w), 4) for _, w in ws)
            pd["i"].append(out_i)

    clean_parts = [{"mat": mn, "p": parts[mn]["p"], "n": parts[mn]["n"], "uv": parts[mn]["uv"], "j": parts[mn]["j"], "w": parts[mn]["w"], "i": parts[mn]["i"]} for mn in mat_names if parts[mn]["i"]]

    clip_names = ["f_p1", "f_p2", "f_p3"] if p["sex"] == "f" else ["m_p1", "m_p2", "m_p3"]
    dur, n_keys = 4.0, 17
    times = [round(dur * k / (n_keys - 1), 4) for k in range(n_keys)]
    clips = {}
    deps_bones = list(arm_obj.data.bones)
    pbones = arm_obj.pose.bones

    for cn in clip_names:
        q_tracks = {i: [] for i in range(len(deps_bones))}
        pelvis_t = []
        for k in range(n_keys):
            phase = (k % (n_keys - 1)) / (n_keys - 1)
            deltas, aims, hip_shift = sample_clip_pose(cn, phase)
            apply_pose_targets(arm_obj, deltas, aims)
            ground_armature_to_mesh(arm_obj, mesh_obj, hip_shift)
            for bi, b in enumerate(deps_bones):
                pb = pbones[b.name]
                m_cur_local = (pb.parent.matrix.inverted() @ pb.matrix) if pb.parent else pb.matrix
                pos, quat = b2t_mat_local(m_cur_local)
                if q_tracks[bi]:
                    prev = q_tracks[bi][-4:]
                    if sum(prev[c] * quat[c] for c in range(4)) < 0:
                        quat = [-x for x in quat]
                q_tracks[bi].extend(quat)
                if b.name == "pelvis":
                    pelvis_t.extend(pos)
        tracks = []
        for bi, vals in q_tracks.items():
            rest_q = nodes[bi]["q"]
            if not all(abs(vals[k * 4 + c] - rest_q[c]) < 5e-4 for k in range(n_keys) for c in range(4)):
                tracks.append([bi, 1, vals])
        tracks.append([bone_idx["pelvis"], 0, pelvis_t])
        clips[cn] = {"dur": dur, "t": times, "tracks": tracks}

    for pb in pbones:
        pb.rotation_quaternion = Quaternion()
        pb.location = Vector((0, 0, 0))
    bpy.context.view_layer.update()

    # Measure torso-only widths accurately (ignore arm UV region v <= 0.35!)
    all_y = [val for pt in clean_parts if pt["mat"] != "hair" for idx, val in enumerate(pt["p"]) if idx % 3 == 1]
    suit_pt = next(pt for pt in clean_parts if pt["mat"] == "suit")
    def torso_slice(y_center: float, band: float = 0.020) -> float:
        xs = [abs(suit_pt["p"][k * 3]) for k in range(len(suit_pt["uv"]) // 2) if suit_pt["uv"][k * 2 + 1] >= 0.355 and abs(suit_pt["p"][k * 3 + 1] - y_center) <= band]
        return round(2.0 * max(xs), 4) if xs else 0.0

    metrics = {
        "sex": p["sex"],
        "target_height": p["height"],
        "mesh_min_y": round(min(all_y), 4),
        "mesh_max_y": round(max(all_y), 4),
        "torso_shoulder_w": torso_slice(lm["shoulder"]),
        "torso_chest_w": torso_slice(lm["chest"]),
        "torso_waist_w": torso_slice(lm["waist"]),
        "torso_hip_w": torso_slice(lm["hip"]),
        "tris": sum(len(pt["i"]) // 3 for pt in clean_parts),
        "verts": sum(len(pt["p"]) // 3 for pt in clean_parts),
    }
    print(f"[EXPORT] {name}: {metrics}")
    return {"sex": p["sex"], "height": p["height"], "metrics": metrics, "nodes": nodes, "parts": clean_parts, "clips": clips}


# ---------------------------------------------------------------------------
# Fast EEVEE Verification Renders (calibrated exposure!)
# ---------------------------------------------------------------------------
def setup_studio_render(out_path: Path, cam_loc, cam_target, lens=42, res=(1280, 720)):
    scene = bpy.context.scene
    scene.render.engine = 'BLENDER_EEVEE'
    scene.eevee.taa_render_samples = 16
    scene.render.resolution_x, scene.render.resolution_y = res
    scene.render.resolution_percentage = 100
    scene.render.image_settings.file_format = 'PNG'
    scene.render.filepath = str(out_path)
    scene.view_settings.view_transform = 'AgX' if 'AgX' in [i.identifier for i in scene.view_settings.bl_rna.properties['view_transform'].enum_items] else 'Filmic'
    scene.view_settings.exposure = -1.2

    world = bpy.data.worlds.new("Studio")
    scene.world = world
    bg = world.node_tree.nodes.get("Background")
    bg.inputs["Color"].default_value = (0.04, 0.048, 0.068, 1.0)
    bg.inputs["Strength"].default_value = 0.6

    for nm, loc, energy, size, col in [
        ("Key",  (-3.2, -4.0, 3.6), 95, 2.2, (1.00, 0.94, 0.85)),
        ("Fill", ( 3.4, -3.0, 2.2), 38, 2.8, (0.72, 0.84, 1.00)),
        ("Rim",  ( 0.0,  3.6, 2.8), 85, 2.6, (0.95, 0.97, 1.00)),
    ]:
        ldata = bpy.data.lights.new(nm, type='AREA')
        ldata.energy = energy
        ldata.size = size
        ldata.color = col
        lobj = bpy.data.objects.new(nm, ldata)
        lobj.location = loc
        lobj.rotation_euler = (Vector(cam_target) - Vector(loc)).to_track_quat('-Z', 'Y').to_euler()
        bpy.context.collection.objects.link(lobj)

    bpy.ops.mesh.primitive_plane_add(size=18, location=(0, 0, 0))
    fl = bpy.context.active_object
    fm = bpy.data.materials.new("Floor")
    fb = fm.node_tree.nodes.get("Principled BSDF")
    fb.inputs["Base Color"].default_value = (0.09, 0.10, 0.13, 1.0)
    fb.inputs["Roughness"].default_value = 0.40
    fl.data.materials.append(fm)

    for hz, col in [(1.65, (0.95, 0.72, 0.05, 1.0)), (1.70, (0.08, 0.75, 0.85, 1.0)), (1.81, (0.18, 0.40, 0.95, 1.0)), (1.88, (0.90, 0.12, 0.14, 1.0))]:
        bpy.ops.mesh.primitive_cube_add(size=1.0, location=(0, 0.65, hz))
        bar = bpy.context.active_object
        bar.scale = (4.8, 0.008, 0.008)
        bm_mat = bpy.data.materials.new(f"Bar_{hz}")
        bs = bm_mat.node_tree.nodes.get("Principled BSDF")
        bs.inputs["Base Color"].default_value = col
        if "Emission Color" in bs.inputs:
            bs.inputs["Emission Color"].default_value = col
            bs.inputs["Emission Strength"].default_value = 2.5
        bar.data.materials.append(bm_mat)

    cdata = bpy.data.cameras.new("Cam")
    cdata.lens = lens
    cobj = bpy.data.objects.new("Cam", cdata)
    cobj.location = cam_loc
    cobj.rotation_euler = (Vector(cam_target) - Vector(cam_loc)).to_track_quat('-Z', 'Y').to_euler()
    bpy.context.collection.objects.link(cobj)
    scene.camera = cobj


def render_previews(built: dict):
    PREVIEW_DIR.mkdir(parents=True, exist_ok=True)
    xs = {"maya": -1.32, "elena": -0.44, "luca": 0.44, "dante": 1.38}
    for nm, (m_obj, a_obj) in built.items():
        a_obj.location = Vector((xs[nm], 0.0, 0.0))
        a_obj.rotation_euler = Euler((0, 0, 0))
    setup_studio_render(PREVIEW_DIR / "blender_lineup_front.png", (0.0, -5.8, 1.08), (0.0, 0.0, 0.96), lens=42, res=(1280, 720))
    bpy.ops.render.render(write_still=True)

    def set_vis(nm: str, show: bool):
        m_obj, a_obj = built[nm]
        m_obj.hide_render = not show
        a_obj.hide_render = not show

    # 3/4 side-by-side Maya vs Dante (hide Elena & Luca meshes AND rigs!)
    set_vis("elena", False)
    set_vis("luca", False)
    built["maya"][1].location = Vector((-0.52, 0.0, 0.0))
    built["maya"][1].rotation_euler = Euler((0, 0, math.radians(-26)))
    built["dante"][1].location = Vector((0.52, 0.0, 0.0))
    built["dante"][1].rotation_euler = Euler((0, 0, math.radians(26)))
    bpy.context.scene.camera.location = Vector((0.0, -3.9, 1.05))
    bpy.context.scene.camera.rotation_euler = (Vector((0.0, 0.0, 0.98)) - Vector((0.0, -3.9, 1.05))).to_track_quat('-Z', 'Y').to_euler()
    bpy.context.scene.render.filepath = str(PREVIEW_DIR / "blender_maya_vs_dante_34.png")
    bpy.ops.render.render(write_still=True)

    # Side profile Maya vs Dante
    built["maya"][1].location = Vector((-0.58, 0.0, 0.0))
    built["maya"][1].rotation_euler = Euler((0, 0, math.radians(-90)))
    built["dante"][1].location = Vector((0.58, 0.0, 0.0))
    built["dante"][1].rotation_euler = Euler((0, 0, math.radians(90)))
    bpy.context.scene.render.filepath = str(PREVIEW_DIR / "blender_maya_vs_dante_side.png")
    bpy.ops.render.render(write_still=True)

    # Victory poses: Elena (P2, f_p2), Maya (P1, f_p1), Dante (P3, m_p3)
    set_vis("elena", True)
    for nm, cn, x, z, yaw in [
        ("elena", "f_p2", -0.96, 0.14,  16.0),
        ("maya",  "f_p1",  0.00, 0.42,   0.0),
        ("dante", "m_p3",  0.96, 0.00, -16.0),
    ]:
        m_obj, a_obj = built[nm]
        a_obj.location = Vector((x, 0.0, z))
        a_obj.rotation_euler = Euler((0, 0, math.radians(yaw)))
        deltas, aims, hshift = sample_clip_pose(cn, 0.12)
        apply_pose_targets(a_obj, deltas, aims)
        ground_armature_to_mesh(a_obj, m_obj, hshift)
    bpy.context.scene.camera.location = Vector((0.0, -5.0, 1.25))
    bpy.context.scene.camera.rotation_euler = (Vector((0.0, 0.0, 1.15)) - Vector((0.0, -5.0, 1.25))).to_track_quat('-Z', 'Y').to_euler()
    bpy.context.scene.render.filepath = str(PREVIEW_DIR / "blender_victory_poses.png")
    bpy.ops.render.render(write_still=True)


def main():
    clear_scene()
    built = {}
    exported = {"version": 1, "models": {}}
    for name, prof in PROFILES.items():
        lm = landmarks(prof)
        bones_spec = build_skeleton_spec(prof, lm)
        arm_obj = build_armature(name, bones_spec)
        mesh_obj, mat_names = build_character_mesh(name, prof, lm, bones_spec)
        exported["models"][name] = export_rig_data(name, prof, lm, bones_spec, mesh_obj, arm_obj, mat_names)
        built[name] = (mesh_obj, arm_obj)

    payload = json.dumps(exported, separators=(",", ":")).encode("utf-8")
    compressed = gzip.compress(payload, compresslevel=9)
    OUT_BIN.write_bytes(compressed)
    print(f"[DONE] Wrote {OUT_BIN} ({len(payload):,} raw -> {len(compressed):,} gzipped bytes)")
    if PREVIEW_DIR:
        render_previews(built)


if __name__ == "__main__":
    main()
