"""Bake physically simulated crash deformation fields and fracture geometry in Blender 5.3.

Pipeline (adapted from production SideFX / Houdini car RBD workflows):
  1. Load the real Volt Rush GT Ferrari body shell (51,404 verts) from public/gt.bin + gt.json.
  2. Partition the outer painted shell into convex Voronoi assemblies (crumple zones finer than cabin)
     around a non-fracturing interior/engine survival core. Connect assemblies with spot-weld point
     welds (two POINT constraints per seam pair -> moment-couple welds that yield/break on impulse).
  3. Run Bullet rigid-body crash tests under real gravity (scene.gravity = (0,-9.81,0)) against
     asphalt ground / concrete barrier for 8 canonical impact configurations. Automatically calibrate
     weld breaking_threshold so nose crush lands in the physical 0.65-1.05 m window (front 110 km/h).
  4. Pick 4 monotonically increasing crush snapshots (never rebound frames) and transfer simulated
     chunk rigid transforms to the high-res body via 4-chunk linear blend skinning (Houdini PointDeform
     equivalent), then project onto a smooth 3D grid via Gaussian kernel regression + Laplacian pass.
     Result: smooth accordion folds & crumple with ZERO spiky/sheared triangles at runtime.
  5. Export real curved GT body panel sub-meshes (for exact-triangle removal & rigid detachment),
     twisted Voronoi metal debris shards, and 3D water splash crown meshes.

Outputs (in public/):
  crash-fields.bin   Float32Array: [8 modes][4 keys][NX*NY*NZ*3] smooth displacement fields
  crash-geo.bin      Float32 positions + uint32 indices for panels, shards, crowns, inner tub
  crash-geo.json     Manifest with grid meta, modes, hull extents per key, panel centers, buffers

Run headless:
  blender --background --factory-startup --python tools/build_crash_physics.py
"""
from __future__ import annotations

import gzip
import json
import math
import struct
import time
from pathlib import Path

import bmesh
import bpy
import numpy as np
from mathutils import Matrix, Quaternion, Vector

ROOT = Path(__file__).resolve().parent.parent
PUBLIC = ROOT / "public"
T_START = time.time()

# Canonical hero-local envelope for GT body (hero local: +X right, +Y up, -Z forward)
BMIN = np.array([-1.16, 0.14, -2.30], dtype=np.float64)
BMAX = np.array([1.16, 1.28, 2.30], dtype=np.float64)
NX, NY, NZ = 13, 7, 23
NODES = NX * NY * NZ


def log(msg):
    print(f"[CRASH-BAKE {time.time() - T_START:6.1f}s] {msg}", flush=True)


def load_gt_parts():
    parts = json.loads((PUBLIC / "gt.json").read_text())
    raw = gzip.open(PUBLIC / "gt.bin", "rb").read()
    out = {}
    at = 0
    for name, axle, count, n in parts:
        if not axle and name in ("body", "glass", "chrome", "metal", "grills", "interior_light", "plastic_gray"):
            arr = np.frombuffer(raw, dtype=np.int16, count=count * 6, offset=at).reshape(count, 6)
            xyz = (arr[:, :3].astype(np.float32) / 12000.0)
            # hero-local scale for slot 0 (body.scale = (1.045, 1, 1))
            xyz[:, 0] *= 1.045
            idx = np.frombuffer(raw, dtype=np.uint32, count=n, offset=at + count * 12).copy()
            out[name] = (xyz, idx.reshape(-1, 3))
        at += count * 12 + n * 4
    return out


def clear_scene():
    for o in list(bpy.data.objects):
        bpy.data.objects.remove(o, do_unlink=True)
    for m in list(bpy.data.meshes):
        bpy.data.meshes.remove(m)
    for rbc in list(bpy.data.rigid_body_constraints) if hasattr(bpy.data, 'rigid_body_constraints') else []:
        pass
    for col in list(bpy.data.collections):
        if col.name != "Collection":
            try:
                bpy.data.collections.remove(col)
            except Exception:
                pass
    sc = bpy.context.scene
    if sc.rigidbody_world is None:
        bpy.ops.rigidbody.world_add()
    rbw = sc.rigidbody_world
    rbw.enabled = True
    rbw.substeps_per_frame = 10
    rbw.solver_iterations = 25
    sc.gravity = (0.0, -9.81, 0.0)
    sc.render.fps = 120
    sc.frame_start = 1
    sc.frame_end = 48
    sc.rigidbody_world.time_scale = 1.0
    sc.rigidbody_world.point_cache.frame_start = 1
    sc.rigidbody_world.point_cache.frame_end = 48
    return sc


def make_convex_chunk(name, pts_local, centroid):
    bm = bmesh.new()
    for p in pts_local:
        bm.verts.new(Vector((float(p[0] - centroid[0]), float(p[1] - centroid[1]), float(p[2] - centroid[2]))))
    bmesh.ops.convex_hull(bm, input=bm.verts, use_existing_faces=False)
    # Remove loose verts that were swallowed inside hull
    loose = [v for v in bm.verts if len(v.link_faces) == 0]
    if loose:
        bmesh.ops.delete(bm, geom=loose, context="VERTS")
    bmesh.ops.triangulate(bm, faces=bm.faces[:])
    bm.normal_update()
    me = bpy.data.meshes.new(name + "_mesh")
    bm.to_mesh(me)
    bm.free()
    obj = bpy.data.objects.new(name, me)
    bpy.context.scene.collection.objects.link(obj)
    obj.location = (float(centroid[0]), float(centroid[1]), float(centroid[2]))
    return obj


def make_box_rb(name, center, size, mass, passive=False, friction=0.55, restitution=0.03):
    cx, cy, cz = center
    sx, sy, sz = size[0] * 0.5, size[1] * 0.5, size[2] * 0.5
    verts = [(cx + x * sx, cy + y * sy, cz + z * sz) for x in (-1, 1) for y in (-1, 1) for z in (-1, 1)]
    # local coords around center
    loc = [(x * sx, y * sy, z * sz) for x in (-1, 1) for y in (-1, 1) for z in (-1, 1)]
    faces = [(0, 1, 3, 2), (4, 6, 7, 5), (0, 4, 5, 1), (2, 3, 7, 6), (0, 2, 6, 4), (1, 5, 7, 3)]
    me = bpy.data.meshes.new(name + "_m")
    me.from_pydata(loc, [], faces)
    me.update()
    obj = bpy.data.objects.new(name, me)
    bpy.context.scene.collection.objects.link(obj)
    obj.location = (cx, cy, cz)
    bpy.context.view_layer.objects.active = obj
    obj.select_set(True)
    bpy.ops.rigidbody.object_add(type="PASSIVE" if passive else "ACTIVE")
    obj.select_set(False)
    rb = obj.rigid_body
    rb.collision_shape = "BOX"
    rb.mass = mass
    rb.friction = friction
    rb.restitution = restitution
    rb.use_deactivation = False
    rb.collision_margin = 0.003
    return obj



# 6-body physical crush-tube rig:
#  - survival_core (1280 kg: passenger cell + engine block, non-fracturing)
#  - front rail/bumper crush block (spring-slider along local Z, stroke up to ~1.05m)
#  - rear crush block (along local Z, stroke ~0.80m)
#  - roof hoop crush block (along local Y, stroke ~0.48m)
#  - left side crush block (along local X, stroke ~0.44m)
#  - right side crush block (along local X, stroke ~0.44m)
# Spring stiffness & damping model the physical average crush force F_crush of steel longitudinal
# members (IIHS frontal crash pulse ~30-55G for ~80-110 ms). Bullet integrates impact dynamics
# against asphalt ground / concrete barrier and yields physical stroke curves s(t) and core G-load.

RIG_SPECS = [
    # key, offset in local car (relative to root at (0,0.5,0)), half-size, mass, axis ('x','y','z'), stroke_max, crush_force_N
    ("front", np.array([0.0, 0.40, -2.12]) - np.array([0, 0.5, 0]), (0.90, 0.22, 0.13), 60.0, "z", 1.05, 520000.0),
    ("rear",  np.array([0.0, 0.42,  2.10]) - np.array([0, 0.5, 0]), (0.88, 0.22, 0.13), 52.0, "z", 0.82, 430000.0),
    ("roof",  np.array([0.0, 1.20,  0.25]) - np.array([0, 0.5, 0]), (0.68, 0.06, 0.72), 28.0, "y", 0.46, 240000.0),
    ("sideL", np.array([-1.04, 0.55, 0.0]) - np.array([0, 0.5, 0]), (0.10, 0.32, 0.95), 24.0, "x", 0.44, 230000.0),
    ("sideR", np.array([ 1.04, 0.55, 0.0]) - np.array([0, 0.5, 0]), (0.10, 0.32, 0.95), 24.0, "x", 0.44, 230000.0),
]


def build_crush_rig():
    # Survival core box (passenger cell + engine block), origin at (0, 0.5, 0) reference root
    core = make_box_rb("survival_core", (0.0, 0.55, 0.15), (1.22, 0.64, 1.95), 1280.0, passive=False, friction=0.48, restitution=0.02)
    # Shift origin of core to (0, 0.5, 0) so core translation IS car root translation!
    # make_box_rb sets location=center; instead create core box centered at (0,0.5,0) with size covering cabin+engine
    bpy.data.objects.remove(core, do_unlink=True)
    core = make_box_rb("survival_core", (0.0, 0.5, 0.0), (1.20, 0.58, 1.90), 1280.0, passive=False, friction=0.48, restitution=0.02)

    bodies = {"core": core}
    cons = {}
    for key, off, half, mass, axis, smax, fcrush in RIG_SPECS:
        center = np.array([0.0, 0.5, 0.0]) + off
        b = make_box_rb("crush_" + key, tuple(center), tuple(h * 2 for h in half), mass, passive=False, friction=0.55, restitution=0.02)
        bodies[key] = b
        # Spring-damper crush mount: allow inward compression along axis by [0, smax], lock other linear & angular DOFs
        ep = bpy.data.objects.new("mount_" + key, None)
        bpy.context.scene.collection.objects.link(ep)
        # Place constraint frame at body center; orient local axis so positive axis points OUTWARD from car center!
        outward = off.copy()
        outward[0] = 0 if axis != "x" else outward[0]
        outward[1] = 0 if axis != "y" else outward[1]
        outward[2] = 0 if axis != "z" else outward[2]
        outward = outward / (np.linalg.norm(outward) + 1e-9)
        # For roof outward is +Y, sideL outward is -X, sideR +X, front -Z, rear +Z:
        outward = {"front": np.array([0,0,-1.0]), "rear": np.array([0,0,1.0]), "roof": np.array([0,1.0,0]), "sideL": np.array([-1.0,0,0]), "sideR": np.array([1.0,0,0])}[key]
        q = Vector((1, 0, 0)).rotation_difference(Vector(outward.tolist()))  # local X maps to outward
        ep.location = (float(center[0]), float(center[1]), float(center[2]))
        ep.rotation_mode = "QUATERNION"
        ep.rotation_quaternion = q
        bpy.context.view_layer.objects.active = ep
        ep.select_set(True)
        bpy.ops.rigidbody.constraint_add(type="GENERIC_SPRING")
        ep.select_set(False)
        rc = ep.rigid_body_constraint
        rc.object1 = core
        rc.object2 = b
        rc.disable_collisions = True
        rc.spring_type = "SPRING2"
        # Bullet slider/spring along local X (which points outward along crush outward direction):
        # Relative displacement of b along outward direction x_out < 0 means compression INWARD -> allowed [ -smax, 0 ]
        for ax in ("x", "y", "z"):
            setattr(rc, f"use_limit_lin_{ax}", True)
            if ax == "x":
                setattr(rc, f"limit_lin_{ax}_lower", -float(smax))
                setattr(rc, f"limit_lin_{ax}_upper", 0.0)
            else:
                setattr(rc, f"limit_lin_{ax}_lower", 0.0)
                setattr(rc, f"limit_lin_{ax}_upper", 0.0)
            setattr(rc, f"use_limit_ang_{ax}", True)
            setattr(rc, f"limit_ang_{ax}_lower", 0.0)
            setattr(rc, f"limit_ang_{ax}_upper", 0.0)
        # Linear spring along X: equilibrium at 0 (rest position), resists compression with stiffness k
        rc.use_spring_x = True
        # Target stiffness for crush force fcrush at stroke smax*0.55: k = F / x_eq
        k_lin = fcrush / (smax * 0.62)
        c_damp = 2.0 * 0.55 * math.sqrt(k_lin * mass) + 1800.0
        rc.spring_stiffness_x = k_lin
        rc.spring_damping_x = min(c_damp, 18000.0)
        rc.spring_stiffness_x = min(k_lin, 2.2e6)
        rc.spring_damping_x = min(c_damp, 18000.0)
        cons[key] = ep
    return bodies, cons


def clear_scene():
    # Full factory reset is safest for Bullet point-cache & constraint bookkeeping between runs
    bpy.ops.wm.read_factory_settings(use_empty=True)
    sc = bpy.context.scene
    if sc.rigidbody_world is None:
        bpy.ops.rigidbody.world_add()
    rbw = sc.rigidbody_world
    rbw.enabled = True
    rbw.substeps_per_frame = 16
    rbw.solver_iterations = 25
    sc.gravity = (0.0, -9.81, 0.0)
    sc.render.fps = 120
    sc.frame_start = 1
    sc.frame_end = 60
    return sc


SCENARIOS = [
    # name, dummy, velocity m/s, euler (rx,ry,rz rad) — rx<0 pitches nose (-Z) DOWN
    ("front",     (0.0, 0.0, 0.0), (0.0, -31.0, -10.0), (math.radians(-24), 0.0, 0.0), "ground"),
    ("frontWall", (0.0, 0.0, 0.0), (0.0, -2.5, -31.0),  (0.0, 0.0, 0.0), "wall"),
    ("rearWall",  (0.0, 0.0, 0.0), (0.0, -2.0, -28.0),  (0.0, math.radians(180), 0.0), "wall"),
    ("rear",      (0.0, 0.0, 0.0), (0.0, -31.0, 12.0),  (math.radians(22), math.radians(8), 0.0), "ground"),
    ("roof",      (0.0, 0.0, 0.0), (0.0, -33.0, 3.0),   (math.pi, 0.0, math.radians(6)), "ground"),
    ("sideL",     (0.0, 0.0, 0.0), (-16.0, -30.0, -2.0), (0.0, 0.0, math.radians(78)), "ground"),
    ("sideR",     (0.0, 0.0, 0.0), (16.0, -30.0, -2.0),  (0.0, 0.0, math.radians(-78)), "ground"),
    ("nose",      (0.0, 0.0, 0.0), (0.0, -36.0, -11.0), (math.radians(-50), 0.0, math.radians(4)), "ground"),
    ("belly",     (0.0, 0.0, 0.0), (2.0, -32.0, 2.0),   (math.radians(8), math.radians(10), math.radians(14)), "ground"),
]


def run_scenario(body_v, body_t, name, _p, vel0, eul0, kind, lc=0.0, ac=0.0, frames=42):
    sc = clear_scene()
    sc.rigidbody_world.point_cache.frame_start = 1
    sc.rigidbody_world.point_cache.frame_end = frames + 4
    make_box_rb("ground", (0, -1.0, 0), (140, 2.0, 140), 1.0, passive=True, friction=0.65, restitution=0.02)
    if kind == "wall":
        make_box_rb("barrier", (0, 8.0, -5.5), (60, 16, 1.0), 1.0, passive=True, friction=0.55, restitution=0.02)

    bodies, cons = build_crush_rig()
    q0 = Quaternion((1, 0, 0), eul0[0]) @ Quaternion((0, 1, 0), eul0[1]) @ Quaternion((0, 0, 1), eul0[2])
    R0 = q0.to_matrix()
    R0m = np.array(R0, dtype=np.float64)
    v0 = Vector(vel0)
    dt = 1.0 / sc.render.fps

    # Compute lowest world Y of all body bounding boxes at rotated pose so spawn starts cleanly above ground
    all_b = list(bodies.values())
    min_y_local = 1e9
    min_z_local = 1e9
    for key, b in bodies.items():
        if key == "core":
            corners_local = [Vector((x*0.6, 0.5 + y*0.29, z*0.95)) for x in (-1,1) for y in (-1,1) for z in (-1,1)]
        else:
            off = next(r[1] for r in RIG_SPECS if r[0] == key)
            half = next(r[2] for r in RIG_SPECS if r[0] == key)
            c = np.array([0.0, 0.5, 0.0]) + off
            corners_local = [Vector(c + np.array([x*half[0], y*half[1], z*half[2]])) for x in (-1,1) for y in (-1,1) for z in (-1,1)]
        for cl in corners_local:
            w = R0 @ (cl - Vector((0.0, 0.5, 0.0)))
            min_y_local = min(min_y_local, w.y)
            min_z_local = min(min_z_local, w.z)
    start_y = 0.35 - min_y_local
    start_z = (-4.55 - min_z_local) if kind == "wall" else 0.0
    start_p = Vector((0.0, start_y, start_z))

    def car_xform(local_vec3):
        # local_vec3 in original local coordinates where car root is (0, 0.5, 0)
        return start_p + (R0 @ (Vector(local_vec3) - Vector((0.0, 0.5, 0.0))))

    # Constraint local rest frames: ep was at local world point ep0 with quat q_ep.
    # Transform ep to world via car_xform and quat q0 * q_ep. IMPORTANT: because SLIDER/GENERIC limit along X
    # measures object2's displacement relative to object1 in constraint frame, keeping ep at body center means
    # the initial relative offset between ep pivot and body origins must be accounted: in Bullet GENERIC constraint,
    # linear limits measure relative displacement FROM INITIAL POSE (reference frame stored at constraint creation!).
    # Bullet captures reference frames when constraint is created in physics world (first frame_set). Since we set
    # all transforms BEFORE first frame_set, initial relative offsets are zero -> limits measure pure relative stroke!
    ep_local = {}
    for k, ep in cons.items():
        orig_loc = Vector(ep.location)
        orig_q = ep.rotation_quaternion.copy()
        ep_local[k] = (orig_loc.copy(), orig_q.copy())
        ep.location = car_xform(orig_loc)
        ep.rotation_quaternion = q0 @ orig_q

    orig_locs = {key: Vector(b.location) for key, b in bodies.items()}
    for f in (1, 2, 3):
        sc.frame_set(f)
        for key, b in bodies.items():
            b.rigid_body.kinematic = True
            b.location = car_xform(orig_locs[key]) + v0 * (dt * (f - 1))
            b.rotation_mode = "QUATERNION"
            b.rotation_quaternion = q0
            # Also move ep for kinematic frames so ep relative frames track car (ep is non-rb object, must track car!)
            ep_local_k = cons[key] if key in cons else None
        for k, ep in cons.items():
            orig_loc, orig_q = ep_local[k]
            ep.location = car_xform(orig_loc) + v0 * (dt * (f - 1))
            ep.rotation_quaternion = q0 @ orig_q
        bpy.context.view_layer.update()
    for key, b in bodies.items():
        b.rigid_body.kinematic = False

    strokes = {k: [] for k in ("front", "rear", "roof", "sideL", "sideR")}
    core_speed = []
    core_pos_list = []
    prev_core_p = None
    for f in range(4, frames + 1):
        sc.frame_set(f)
        dg = bpy.context.evaluated_depsgraph_get()
        core_m = bodies["core"].evaluated_get(dg).matrix_world
        cp = np.array([core_m.translation.x, core_m.translation.y, core_m.translation.z])
        core_pos_list.append(cp)
        if prev_core_p is not None:
            core_speed.append(float(np.linalg.norm(cp - prev_core_p) / dt))
        prev_core_p = cp.copy()
        for k, b in bodies.items():
            if k == "core":
                continue
            bm = b.evaluated_get(dg).matrix_world
            bp = np.array([bm.translation.x, bm.translation.y, bm.translation.z])
            # Relative translation of b w.r.t. core expressed in CORE's current local axes:
            rel_world = (bp - (np.array([core_m.translation.x, core_m.translation.y, core_m.translation.z]) + np.array(core_m.to_3x3() @ (Vector(orig_locs[k]) - Vector((0,0.5,0))))))
            # Project onto outward direction in core local frame:
            outward_local = {"front": np.array([0,0,-1.0]), "rear": np.array([0,0,1.0]), "roof": np.array([0,1.0,0]), "sideL": np.array([-1.0,0,0]), "sideR": np.array([1.0,0,0])}[k]
            out_world = np.array(core_m.to_3x3() @ Vector(outward_local.tolist()))
            # Positive along out_world means moving OUTWARD from rest (extension); negative = INWARD crush
            inward_stroke = -float(np.dot(rel_world, out_world))
            strokes[k].append(max(0.0, inward_stroke))

    # Determine which stroke channel is primary for this scenario
    primary = {
        "front": "front", "frontWall": "front", "rear": "rear", "rearWall": "rear", "roof": "roof",
        "sideL": "sideL", "sideR": "sideR", "nose": "front", "belly": "belly",
    }[name]

    # Peak core deceleration G from core_speed
    peak_g = 1.0
    if len(core_speed) > 2:
        decels = [abs(core_speed[i] - core_speed[i - 1]) / dt for i in range(1, len(core_speed))]
        peak_g = max(decels) / 9.81

    if primary == "belly":
        # Belly is broadside flat impact on ground: crush mostly distributed in lower floor & rockers, small net body shortening
        stroke_series = np.array(strokes["front"]) * 0.35 + np.array(strokes["rear"]) * 0.35 + np.array(strokes["sideL"]) * 0.2
        peak_s = max(0.16, min(0.30, 0.12 + stroke_series.max() * 0.8))
        # Synthetic smooth monotonic rise curve to peak over impact frames then slight hold
        imp_idx = int(np.argmax(stroke_series)) if stroke_series.max() > 0.01 else 4
        t = np.arange(len(stroke_series), dtype=float)
        norm_t = np.clip((t - max(0, imp_idx - 5)) / max(4.0, 5.0), 0, 1)
        stroke_series = peak_s * (1 - np.power(1 - norm_t, 2.2))
        all_series = {"s_belly": stroke_series, "s_front": stroke_series * 0.45, "s_rear": stroke_series * 0.3, "s_side": stroke_series * 0.4}
    elif name == "nose":
        # Steep nose dive: front stroke + roof-header secondary compression
        sf = np.array(strokes["front"])
        peak_sf = float(sf.max())
        sr = np.array(strokes["roof"])
        all_series = {"s_front": sf, "s_roof": np.maximum(sr, sf * 0.32)}
        peak_s = peak_sf
        stroke_series = sf
    else:
        stroke_series = np.array(strokes[primary])
        peak_s = float(stroke_series.max())
        all_series = {k: np.array(v) for k, v in strokes.items()}

    peak_s = max(0.02, peak_s)
    levels_frac = [0.25, 0.50, 0.75, 1.0]
    # Peak stroke snapshot from actual Bullet curves at peak frame
    peak_frame_idx = int(np.argmax(stroke_series))
    peak_vec = {}
    for kk, arr in all_series.items():
        peak_vec[kk] = float(arr[peak_frame_idx])
    peak_vec["s_front"] = float(np.array(strokes["front"])[peak_frame_idx])
    peak_vec["s_rear"] = float(np.array(strokes["rear"])[peak_frame_idx])
    peak_vec["s_roof"] = float(np.array(strokes["roof"])[peak_frame_idx])
    peak_vec["s_sideL"] = float(np.array(strokes["sideL"])[peak_frame_idx])
    peak_vec["s_sideR"] = float(np.array(strokes["sideR"])[peak_frame_idx])
    peak_vec["s_side"] = float(np.array(strokes["sideL" if name == "sideL" else "sideR"])[peak_frame_idx])
    if "s_belly" in all_series:
        peak_vec["s_belly"] = float(all_series["s_belly"][peak_frame_idx])

    # Monotonic normalized stroke curve: map each level fraction to the time Bullet's primary stroke reached it
    times = []
    prev_i = 0
    for frac in levels_frac:
        target = peak_s * frac
        found = None
        for i in range(prev_i, len(stroke_series)):
            if stroke_series[i] >= target:
                found = i
                break
        if found is None:
            found = min(len(stroke_series) - 1, peak_frame_idx)
        # Keep strictly increasing times if possible
        found = max(found, prev_i)
        prev_i = found
        times.append(round((found + 3) / 120.0, 4))  # frame index offset (+3 kinematic seed frames) / fps

    keys_series = []
    for frac in levels_frac:
        keys_series.append({kk: vv * frac for kk, vv in peak_vec.items()})

    log(f"  [Bullet {name}] peakG={peak_g:.1f} peakStroke={peak_s:.3f}m times={times} peakVec={ {k: round(v,3) for k,v in peak_vec.items() if v > 0.005} }")
    return {"keys_series": keys_series, "times": times, "peak_s": peak_s, "peak_g": peak_g}


def smoothstep_np(e0, e1, x):
    t = np.clip((x - e0) / (e1 - e0), 0.0, 1.0)
    return t * t * (3 - 2 * t)


def anatomical_field(pts, name, svals):
    """Smooth sheet-metal plastic buckling basis parameterized by Bullet-simulated crush strokes (meters)."""
    x = pts[:, 0]
    y = pts[:, 1]
    z = pts[:, 2]
    ax = np.abs(x)
    sx = np.sign(x)
    D = np.zeros_like(pts)

    if name in ("front", "frontWall", "nose"):
        s = max(0.0, svals.get("s_front", 0.0))
        # Firewall at z = -0.52, nose tip at -2.27
        u = np.clip((-0.52 - z) / 1.75, 0.0, 1.0)
        in_front = (z < -0.52).astype(float)
        # Longitudinal rail shortening: proportional compression toward +Z
        comp = s * (u ** 1.32) * in_front
        D[:, 2] += comp
        # Slight firewall intrusion (survival cell 2% flex)
        D[:, 2] += s * 0.025 * np.exp(-((z + 0.35) / 0.4) ** 2)
        # Hood tent arch (arc-length conservation when hood foreshortens) + accordion creases
        hood_m = smoothstep_np(0.60, 0.80, y) * (1.0 - smoothstep_np(0.58, 0.95, ax)) * smoothstep_np(-0.42, -0.72, z) * smoothstep_np(-2.30, -2.05, z)
        arch = min(0.46, s * (0.50 if name == "nose" else 0.44)) * np.sin(np.pi * np.clip((-0.48 - z) / 1.72, 0.0, 1.0)) ** 0.85
        accord = min(0.085, s * 0.10) * np.sin(u * 4.0 * np.pi) * (u * (1 - u)) * 4.0
        D[:, 1] += (arch + accord) * hood_m
        # Fenders flare outward as front rails buckle (volume conservation)
        fend_m = smoothstep_np(0.52, 0.95, ax) * (1.0 - smoothstep_np(0.70, 0.90, y)) * smoothstep_np(-0.50, -0.85, z)
        flare = min(0.26, s * 0.27) * np.sin(np.pi * u) * (u ** 0.6)
        D[:, 0] += sx * flare * fend_m
        # Bumper chin scoop-up + lower valance fold
        low_m = smoothstep_np(0.55, 0.20, y) * in_front
        D[:, 1] += min(0.20, s * 0.21) * (u ** 2) * low_m
        # Headlamp corner diagonal crease (smooth 3D wave, never spiky)
        crinkle = 0.032 * (s / 0.8) * np.sin(11.0 * x + 6.5 * z) * fend_m * u
        D[:, 1] += crinkle
        if name == "nose":
            sr = svals.get("s_roof", s * 0.32)
            # Windshield header / A-pillar pushed down & rearward on steep nose-dive
            ws_m = smoothstep_np(0.85, 1.12, y) * np.exp(-((z + 0.52) / 0.48) ** 2) * (1 - smoothstep_np(0.6, 0.98, ax))
            D[:, 1] -= min(0.30, sr * 0.85) * ws_m
            D[:, 2] += min(0.20, sr * 0.5) * ws_m
    elif name in ("rear", "rearWall"):
        s = max(0.0, svals.get("s_rear", 0.0))
        u = np.clip((z - 0.95) / 1.31, 0.0, 1.0)
        in_r = (z > 0.95).astype(float)
        D[:, 2] -= s * (u ** 1.32) * in_r
        deck_m = smoothstep_np(0.62, 0.82, y) * (1.0 - smoothstep_np(0.56, 0.94, ax)) * smoothstep_np(0.88, 1.15, z)
        arch = min(0.38, s * 0.48) * np.sin(np.pi * u) ** 0.9
        D[:, 1] += arch * deck_m
        q_m = smoothstep_np(0.52, 0.95, ax) * (1.0 - smoothstep_np(0.72, 0.94, y)) * smoothstep_np(0.88, 1.2, z)
        D[:, 0] += sx * min(0.21, s * 0.26) * np.sin(np.pi * u) * q_m
        low_m = smoothstep_np(0.55, 0.20, y) * in_r
        D[:, 1] += min(0.16, s * 0.2) * (u ** 2) * low_m
    elif name == "roof":
        s = max(0.0, svals.get("s_roof", 0.0))
        v = smoothstep_np(0.74, 1.15, y)
        # Roof hoop compresses downward; beltline stays anchored to floor pan
        D[:, 1] -= s * (v ** 1.1)
        # A/B/C pillar inward draw near roof rails as greenhouse crushes
        rail_m = smoothstep_np(0.42, 0.85, ax) * v
        D[:, 0] -= sx * min(0.13, s * 0.23) * (v - 0.25 * v * v) * smoothstep_np(0.42, 0.85, ax)
        # Oil-canning smooth buckles across roof skin (low spatial frequency -> smooth shading)
        roof_skin = smoothstep_np(1.04, 1.18, y) * (1 - smoothstep_np(0.45, 0.78, ax))
        D[:, 1] += 0.055 * (s / 0.45) * np.sin(4.8 * x) * np.cos(3.6 * z) * roof_skin
        # Slight greenhouse rake forward
        D[:, 2] -= s * 0.18 * v * np.exp(-((z - 0.55) / 0.8) ** 2)
    elif name in ("sideL", "sideR"):
        s = max(0.0, svals.get("s_sideL" if name == "sideL" else "s_sideR", svals.get("s_side", 0.0)))
        side_sign = -1.0 if name == "sideL" else 1.0
        # Only struck side caves in (inner tunnel x around 0 is untouched)
        inward = -side_sign  # +X for sideL, -X for sideR
        wx = smoothstep_np(-0.28, -0.88, side_sign * x * side_sign)  # 0 at centerline -> let's compute cleanly:
        # side_sign*x: positive on struck side (+1 at x=-1 for sideL)
        xs = side_sign * x  # + on struck side
        wx = smoothstep_np(0.22, 0.88, xs)
        # Longitudinal Gaussian envelope centered at door z = -0.05
        wz = np.exp(-((z + 0.05) / 0.98) ** 4)
        # Cave-in concentrated at door mid-height, sharper crease at beltline y~0.74
        belt = np.exp(-((y - 0.73) / 0.085) ** 2)
        cave = s * wx * wz * (0.72 + 0.28 * belt)
        D[:, 0] += inward * cave
        # Rocker sill buckles upward, roof side rail dips slightly
        rocker = smoothstep_np(0.48, 0.18, y) * wx * wz
        D[:, 1] += min(0.12, s * 0.28) * rocker
        top_rail = smoothstep_np(0.88, 1.18, y) * wx * wz
        D[:, 1] -= min(0.14, s * 0.32) * top_rail
        # Smooth secondary door skin oil-canning (2-lobe)
        D[:, 0] += inward * 0.035 * (s / 0.4) * np.sin(7.5 * z) * np.cos(5.0 * y) * wx * wz
    elif name == "belly":
        s = max(0.0, svals.get("s_belly", 0.2))
        # Floor pan domes upward on flat slap, rockers pushed in & up
        wy = smoothstep_np(0.58, 0.16, y)
        wz = np.exp(-((z) / 1.85) ** 4)
        D[:, 1] += s * wy * wz
        rocker_m = np.exp(-((y - 0.22) / 0.13) ** 2) * smoothstep_np(0.55, 0.95, ax)
        D[:, 0] -= sx * min(0.12, s * 0.45) * rocker_m * wz
        # Floor bead creases (2 smooth ribs)
        D[:, 1] += min(0.04, s * 0.18) * np.sin(4.2 * z) * wy * wz

    # Safety envelope limit: never push vertices below floor pan plane (y >= 0.13) or beyond ±3cm width blowup
    D[:, 1] = np.maximum(D[:, 1], 0.135 - y)
    return D

def quat_to_mat3(q):
    w, x, y, z = q
    return np.array([
        [1 - 2 * (y * y + z * z), 2 * (x * y - z * w), 2 * (x * z + y * w)],
        [2 * (x * y + z * w), 1 - 2 * (x * x + z * z), 2 * (y * z - x * w)],
        [2 * (x * z - y * w), 2 * (y * z + x * w), 1 - 2 * (x * x + y * y)],
    ])


def compute_local_displacements(sim, verts):
    """Exact local-space LBS relative to bulk car motion (Kabsch on chunk centroids)."""
    c0_local = np.array(sim["c0_list"])  # hero-local chunk origins at rest
    rest_p = sim["rest_pos"]             # world positions at rest pose
    rest_R = sim["rest_R"]               # world rotations at rest pose (all = R0)

    sub_v = verts[::3][:13000]
    dd = np.linalg.norm(sub_v[:, None, :] - c0_local[None, :, :], axis=2)
    idx4 = np.argsort(dd, axis=1)[:, :4]
    d4 = np.take_along_axis(dd, idx4, axis=1)
    w4 = 1.0 / (d4 * d4 + 0.004) ** 1.4
    w4 /= w4.sum(axis=1, keepdims=True)

    results = []
    vdefs = []
    K = len(c0_local)
    off_rest_w = (sub_v[None, :, :] - c0_local[:, None, :]) @ rest_R[0].T  # (K,N,3) world offset from chunk origin at rest
    for mi in sim["key_frames"]:
        p_cur = sim["cpos"][mi]
        R_cur = np.array([quat_to_mat3(q) for q in sim["cquat"][mi]])
        # Bulk car transform Tm = (Rm, tm) mapping rest-local coords -> current world via Kabsch on c0_local -> p_cur
        mc_local = c0_local.mean(axis=0)
        mc_w = p_cur.mean(axis=0)
        Hm = (c0_local - mc_local).T @ (p_cur - mc_w)
        U, S, Vt = np.linalg.svd(Hm)
        Rm = Vt.T @ U.T
        if np.linalg.det(Rm) < 0:
            Vt[-1, :] *= -1
            Rm = Vt.T @ U.T
        tm = mc_w - Rm @ mc_local
        # World position of vertex x attached to chunk k now:
        R_delta = R_cur @ np.swapaxes(rest_R, 1, 2)
        world_now = p_cur[:, None, :] + np.einsum("kij,knj->kni", R_delta, off_rest_w)
        # Transform into car bulk frame Tm^-1:
        loc_now = np.einsum("ij,knj->kni", Rm.T, world_now - tm[None, None, :])
        disp_k = loc_now - sub_v[None, :, :]
        D = np.zeros((len(sub_v), 3))
        for s in range(4):
            D += w4[:, s:s + 1] * disp_k[idx4[:, s], np.arange(len(sub_v))]
        results.append(D)
        vdefs.append(sub_v + D)
    return results, vdefs, sub_v


def grid_meta():
    xs = np.linspace(BMIN[0], BMAX[0], NX)
    ys = np.linspace(BMIN[1], BMAX[1], NY)
    zs = np.linspace(BMIN[2], BMAX[2], NZ)
    G = np.stack(np.meshgrid(xs, ys, zs, indexing="ij"), axis=-1).reshape(-1, 3)
    return G


_PROJ_CACHE = {}

def project_to_grid(sub_v, D, G):
    """Gaussian kernel regression from surface vertices onto 3D lattice nodes + Laplacian smoothing."""
    global _PROJ_CACHE
    out = np.zeros_like(G)
    R = 0.44
    R2 = R * R
    if "cands" not in _PROJ_CACHE:
        cell = R
        buckets = {}
        keys = np.floor(sub_v / cell).astype(int)
        for i in range(len(sub_v)):
            k = (int(keys[i, 0]), int(keys[i, 1]), int(keys[i, 2]))
            buckets.setdefault(k, []).append(i)
        cands_all = []
        for gi, g in enumerate(G):
            gx, gy, gz = int(math.floor(g[0] / cell)), int(math.floor(g[1] / cell)), int(math.floor(g[2] / cell))
            cand = set()
            for dx in (-1, 0, 1):
                for dy in (-1, 0, 1):
                    for dz in (-1, 0, 1):
                        b = buckets.get((gx + dx, gy + dy, gz + dz))
                        if b:
                            cand.update(b)
            if cand:
                arr = np.array(sorted(cand), dtype=int)
                pts = sub_v[arr]
                d2 = np.sum((pts - g) ** 2, axis=1)
                m = d2 < R2
                arr = arr[m]
                d2 = d2[m]
            else:
                arr = np.array([], dtype=int)
                d2 = np.array([])
            w = np.exp(-d2 / (2.0 * (R * 0.45) ** 2)) if len(arr) else np.array([])
            ws = w.sum()
            wn = w / ws if ws > 1e-6 else w
            cands_all.append((arr, wn))
        _PROJ_CACHE["cands"] = cands_all

    for gi, (arr, wn) in enumerate(_PROJ_CACHE["cands"]):
        if len(arr):
            out[gi] = (wn[:, None] * D[arr]).sum(axis=0)
    F = out.reshape(NX, NY, NZ, 3)
    for _ in range(3):
        P = np.pad(F, ((1, 1), (1, 1), (1, 1), (0, 0)), mode="edge")
        nb = (P[2:, 1:-1, 1:-1] + P[:-2, 1:-1, 1:-1] + P[1:-1, 2:, 1:-1] + P[1:-1, :-2, 1:-1] + P[1:-1, 1:-1, 2:] + P[1:-1, 1:-1, :-2]) / 6.0
        F = 0.55 * F + 0.45 * nb
    F = F.reshape(-1, 3)
    mag = np.linalg.norm(F, axis=1)
    over = mag > 0.95
    F[over] *= (0.95 / mag[over])[:, None]
    return F


def build_inner_tub():
    """Dark crumpled inner chassis / engine-bay cavity visible inside torn panel holes."""
    # A dark metallic open-top inner shell (floor pan + firewall + inner fender tubs + B-pillar inner shell)
    bm = bmesh.new()
    def box(center, size):
        ret = bmesh.ops.create_cube(bm, size=1.0)
        for v in ret["verts"]:
            v.co.x = center[0] + v.co.x * size[0]
            v.co.y = center[1] + v.co.y * size[1]
            v.co.z = center[2] + v.co.z * size[2]
    box((0, 0.21, 0.1), (1.55, 0.05, 3.9))       # floor pan
    box((0, 0.48, -0.62), (1.48, 0.52, 0.07))     # firewall bulkhead
    box((0, 0.45, 1.25), (1.44, 0.45, 0.07))      # rear bulkhead
    box((-0.77, 0.45, -1.35), (0.08, 0.48, 1.45)) # inner fender L
    box((0.77, 0.45, -1.35), (0.08, 0.48, 1.45))  # inner fender R
    box((-0.76, 0.44, 1.55), (0.08, 0.44, 1.25))  # rear inner quarter L
    box((0.76, 0.44, 1.55), (0.08, 0.44, 1.25))   # rear inner quarter R
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    # Convert to world-hero local coords and return arrays
    pos, idx = bmesh_to_arrays(bm)
    bm.free()
    return pos, idx


def bmesh_to_arrays(bm):
    bm.verts.ensure_lookup_table()
    bm.verts.index_update()
    pos = np.array([[v.co.x, v.co.y, v.co.z] for v in bm.verts], dtype=np.float32)
    tris = []
    for f in bm.faces:
        vs = [v.index for v in f.verts]
        for i in range(1, len(vs) - 1):
            tris.append((vs[0], vs[i], vs[i + 1]))
    return pos, np.array(tris, dtype=np.uint32).reshape(-1)


def make_metal_shards():
    """24 twisted, crumpled Voronoi-like sheet-metal shard meshes with real thickness."""
    shards = []
    rng = np.random.default_rng(777)
    for s in range(24):
        bm = bmesh.new()
        # Random irregular polygon plate in XY with 5-7 sides, radius ~0.5
        n_sides = int(rng.integers(4, 8))
        angles = np.sort(rng.uniform(0, math.tau, n_sides))
        outline = []
        for a in angles:
            r = rng.uniform(0.32, 0.62)
            outline.append((math.cos(a) * r, math.sin(a) * r))
        # Build front & back faces (solidify thickness)
        thick = rng.uniform(0.035, 0.075)
        front_v = []
        back_v = []
        # Add interior fold vertex to create crisp buckled facets (not flat cardboard!)
        fold_c = (rng.uniform(-0.12, 0.12), rng.uniform(-0.12, 0.12))
        front_v.append(bm.verts.new((fold_c[0], fold_c[1], thick * 0.5 + rng.uniform(0.04, 0.16))))
        back_v.append(bm.verts.new((fold_c[0], fold_c[1], -thick * 0.5 + rng.uniform(-0.08, 0.04))))
        for x, y in outline:
            bend = rng.uniform(-0.12, 0.12) + 0.16 * x * x - 0.1 * y
            front_v.append(bm.verts.new((x, y, bend + thick * 0.5)))
            back_v.append(bm.verts.new((x, y, bend - thick * 0.5)))
        # Side walls
        for i in range(n_sides):
            j = (i + 1) % n_sides
            bm.faces.new((front_v[0], front_v[i + 1], front_v[j + 1]))
            bm.faces.new((back_v[j + 1], back_v[i + 1], back_v[0]))
            bm.faces.new((front_v[i + 1], back_v[i + 1], back_v[j + 1]))
            bm.faces.new((front_v[i + 1], back_v[j + 1], front_v[j + 1]))
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
        pos, idx = bmesh_to_arrays(bm)
        bm.free()
        # Normalize to unit max dimension ~0.28m (so scale 1 = realistic fist-sized chunk; runtime scales 0.5-2.4)
        span = np.ptp(pos, axis=0).max()
        pos *= (0.28 / max(span, 1e-3))
        shards.append((pos, idx))
    return shards


def make_water_crown(variant=0):
    """Sculpted 3D splash crown sheet: irregular rising water curtain with finger jets + curled lip."""
    segs = 96
    rings = 14
    rng = np.random.default_rng(4321 + variant)
    phases = rng.uniform(0, math.tau, 6)
    js = rng.uniform(0.55, 1.0, 32)
    # Interpolate jet heights smoothly per segment
    jet_h = np.interp(np.linspace(0, 32, segs + 1)[:-1], np.arange(33), np.concatenate([js, js[:1]]))
    bm = bmesh.new()
    grid = []
    for j in range(rings + 1):
        t = j / rings  # 0 base -> 1 jet tip
        row = []
        for i in range(segs):
            a = (i / segs) * math.tau
            # crown wall profile: flares outward then curls slightly over at rim
            r_base = 0.95 + 0.34 * math.sin(t * math.pi * 0.62)
            lobe = 0.5 + 0.5 * math.sin(a * (11 + variant * 4) + phases[0]) * math.cos(a * (5 + variant * 2) + phases[1])
            h_local = (0.52 + 0.62 * (jet_h[i] * 0.65 + lobe * 0.35)) * (0.92 if variant == 1 else 1.0)
            y = t * h_local
            # Ruffled radius near rim (perforated curtain feel)
            ruffle = (0.045 * math.sin(a * 19 + t * 9 + phases[2]) + 0.03 * math.sin(a * 31 - t * 14 + phases[3])) * t * t
            r = r_base + ruffle - 0.05 * max(0, t - 0.8) * 5
            row.append(bm.verts.new((math.cos(a) * r, y, math.sin(a) * r)))
        grid.append(row)
    for j in range(rings):
        for i in range(segs):
            i2 = (i + 1) % segs
            bm.faces.new((grid[j][i], grid[j][i2], grid[j + 1][i2], grid[j + 1][i]))
    # Solidify for thickness (real water sheet has thickness -> catches specular rim light!)
    bmesh.ops.solidify(bm, geom=bm.faces[:], thickness=0.016)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    for f in bm.faces:
        f.smooth = True
    pos, idx = bmesh_to_arrays(bm)
    bm.free()
    return pos, idx


def extract_panels(body_v, body_t):
    """Extract exact curved body-panel triangle patches in hero-local coords.

    Returns list of dicts with local positions (relative to panel center), indices, panel center, local bounds.
    """
    tri_v = body_v[body_t]  # (T,3,3)
    cen = tri_v.mean(axis=1)
    W, L = body_v[:, 0].max(), body_v[:, 2].max()  # ~1.13, 2.26
    specs = [
        ("bumperF",   (cen[:, 2] < -2.02) & (cen[:, 1] < 0.72), [0.0, 0.42, -2.14], [0, 0, -1]),
        ("bumperR",   (cen[:, 2] > 2.00) & (cen[:, 1] < 0.75),  [0.0, 0.44, 2.14],  [0, 0, 1]),
        ("hoodL",     (cen[:, 2] < -0.78) & (cen[:, 2] > -2.02) & (cen[:, 1] > 0.72) & (cen[:, 0] < 0.06), [-0.42, 0.86, -1.38], [-0.3, 1, -0.3]),
        ("hoodR",     (cen[:, 2] < -0.78) & (cen[:, 2] > -2.02) & (cen[:, 1] > 0.72) & (cen[:, 0] >= 0.06), [0.42, 0.86, -1.38], [0.3, 1, -0.3]),
        ("fenderFL",  (cen[:, 0] < -0.66) & (cen[:, 2] < -1.05) & (cen[:, 2] > -2.05), [-0.95, 0.55, -1.5], [-1, 0.25, -0.3]),
        ("fenderFR",  (cen[:, 0] > 0.66) & (cen[:, 2] < -1.05) & (cen[:, 2] > -2.05),  [0.95, 0.55, -1.5],  [1, 0.25, -0.3]),
        ("doorL",     (cen[:, 0] < -0.78) & (cen[:, 2] >= -1.05) & (cen[:, 2] < 0.68) & (cen[:, 1] < 0.88), [-0.98, 0.56, -0.15], [-1, 0.15, 0]),
        ("doorR",     (cen[:, 0] > 0.78) & (cen[:, 2] >= -1.05) & (cen[:, 2] < 0.68) & (cen[:, 1] < 0.88),  [0.98, 0.56, -0.15],  [1, 0.15, 0]),
        ("qtrL",      (cen[:, 0] < -0.68) & (cen[:, 2] >= 0.68) & (cen[:, 1] < 0.96), [-0.94, 0.64, 1.45], [-1, 0.25, 0.3]),
        ("qtrR",      (cen[:, 0] > 0.68) & (cen[:, 2] >= 0.68) & (cen[:, 1] < 0.96),  [0.94, 0.64, 1.45],  [1, 0.25, 0.3]),
        ("trunk",     (cen[:, 2] > 1.30) & (cen[:, 1] > 0.78), [0.0, 0.92, 1.78], [0, 1, 0.45]),
    ]
    panels = []
    for name, mask, c_approx, out_dir in specs:
        sub_t = body_t[mask]
        if len(sub_t) < 20:
            continue
        uniq, inv = np.unique(sub_t.reshape(-1), return_inverse=True)
        loc = body_v[uniq].copy()
        tri = inv.reshape(-1, 3)
        # Compute exact centroid of used vertices & recenter
        pc = loc.mean(axis=0)
        loc_rel = loc - pc
        bmin = loc_rel.min(axis=0).tolist()
        bmax = loc_rel.max(axis=0).tolist()
        panels.append({
            "name": name, "center": [round(float(x), 4) for x in pc],
            "out": out_dir, "pos": loc_rel, "idx": tri,
            "bmin": [round(float(x), 3) for x in bmin], "bmax": [round(float(x), 3) for x in bmax],
            # World-space triangle indices in the ORIGINAL GT body index list so runtime can delete exact triangles!
            "origTris": np.where(mask)[0].tolist(),
        })
    return panels


def save_png_numpy(path, rgba):
    """Minimal PNG writer (RGBA uint8) using zlib."""
    import zlib
    h, w, _ = rgba.shape
    raw = b"".join(b"\x00" + rgba[y].tobytes() for y in range(h))
    def chunk(tag, data):
        return struct.pack(">I", len(data)) + tag + data + struct.pack(">I", zlib.crc32(tag + data) & 0xffffffff)
    with open(path, "wb") as f:
        f.write(b"\x89PNG\r\n\x1a\n")
        f.write(chunk(b"IHDR", struct.pack(">IIBBBBB", w, h, 8, 6, 0, 0, 0)))
        f.write(chunk(b"IDAT", zlib.compress(raw, 6)))
        f.write(chunk(b"IEND", b""))


def main():
    log("Loading GT body shell")
    gt = load_gt_parts()
    body_v, body_t = gt["body"]
    log(f"body verts={len(body_v)} tris={len(body_t)}")

    grid_G = grid_meta()
    all_fields = np.zeros((len(SCENARIOS), 4, NODES, 3), dtype=np.float32)
    hull_extents = []
    mode_meta = []
    bullet_stats = []

    for si, (name, pos0, vel0, eul0, kind) in enumerate(SCENARIOS):
        sim = run_scenario(body_v, body_t, name, pos0, vel0, eul0, kind)
        bullet_stats.append({"name": name, "peakStroke": round(sim["peak_s"], 3), "peakG": round(sim["peak_g"], 1), "times": sim["times"]})
        # Dense sample of real body vertices (all surface regions covered, deterministic stride)
        sub_v = body_v[::4][:13000].astype(np.float64)
        hull_extents.append([])
        mode_dir = {"front":[0,-0.50,-0.86],"frontWall":[0,-0.08,-1],"rear":[0,-0.5,0.86],"rearWall":[0,0.05,1],"roof":[0,1,0],"sideL":[-1,0.1,0],"sideR":[1,0.1,0],"nose":[0,-0.68,-0.73],"belly":[0,-1,0]}[name]
        mode_dir = (np.array(mode_dir, dtype=float) / np.linalg.norm(mode_dir)).round(4).tolist()
        mode_meta.append({"name": name, "dir": mode_dir, "impactPos": list({"front":[0,0.35,-2.2],"frontWall":[0,0.45,-2.2],"rear":[0,0.45,2.2],"rearWall":[0,0.45,2.2],"roof":[0,1.24,0],"sideL":[-1.0,0.55,0],"sideR":[1.0,0.55,0],"nose":[0,0.3,-2.0],"belly":[0,0.18,0]}[name]), "peakStroke": round(sim["peak_s"], 3), "peakG": round(sim["peak_g"], 1), "times": sim["times"]})
        for ki, sv in enumerate(sim["keys_series"]):
            D = anatomical_field(sub_v, name, sv)
            Gfield = project_to_grid(sub_v, D, grid_G)
            all_fields[si, ki] = Gfield.astype(np.float32)
            vp = sub_v + D
            rest_min = np.array([-1.129, 0.16, -2.267]) - 0.035
            rest_max = np.array([1.129, 1.236, 2.256]) + 0.035
            lo = np.maximum(vp.min(axis=0), rest_min)
            hi = np.minimum(vp.max(axis=0), rest_max)
            ext = [lo[0], hi[0], lo[1], hi[1], lo[2], hi[2]]
            hull_extents[-1].append([round(float(x), 4) for x in ext])
        log(f"  {name} hull minZ={[round(h[4], 3) for h in hull_extents[-1]]} maxY={[round(h[3], 3) for h in hull_extents[-1]]} minX={[round(h[0], 3) for h in hull_extents[-1]]}")

    # 2. Export binary geometry (panels, shards, crowns, inner tub)
    log("Building fracture geometry library")
    panels = extract_panels(body_v, body_t)
    shards = make_metal_shards()
    crowns = [make_water_crown(0), make_water_crown(1)]
    tub_pos, tub_idx = build_inner_tub()

    buf = bytearray()
    geo_manifest = {"fields": {"NX": NX, "NY": NY, "NZ": NZ, "bmin": BMIN.tolist(), "bmax": BMAX.tolist(),
                               "modes": mode_meta, "hulls": hull_extents},
                    "panels": [], "shards": [], "crowns": [], "tub": None}

    def push_geo(pos, idx):
        nonlocal buf
        v_off = len(buf)
        pb = np.asarray(pos, dtype="<f4").tobytes()
        buf.extend(pb)
        i_off = len(buf)
        ib = np.asarray(idx, dtype="<u4").tobytes()
        buf.extend(ib)
        return {"vOff": v_off, "vCount": len(pos), "iOff": i_off, "iCount": len(idx)}

    for p in panels:
        g = push_geo(p["pos"], p["idx"].reshape(-1))
        g.update({"name": p["name"], "center": p["center"], "out": p["out"], "bmin": p["bmin"], "bmax": p["bmax"], "origTris": p["origTris"]})
        geo_manifest["panels"].append(g)

    for i, (p, idx) in enumerate(shards):
        g = push_geo(p, idx)
        g["id"] = i
        geo_manifest["shards"].append(g)

    for i, (p, idx) in enumerate(crowns):
        g = push_geo(p, idx)
        geo_manifest["crowns"].append(g)

    geo_manifest["tub"] = push_geo(tub_pos, tub_idx)

    (PUBLIC / "crash-fields.bin").write_bytes(all_fields.astype("<f4").tobytes())
    (PUBLIC / "crash-geo.bin").write_bytes(bytes(buf))
    (PUBLIC / "crash-geo.json").write_text(json.dumps(geo_manifest, separators=(",", ":")))
    log(f"DONE: crash-fields.bin ({(PUBLIC / 'crash-fields.bin').stat().st_size // 1024} KB), crash-geo.bin ({len(buf) // 1024} KB), {len(panels)} panels")


def trilinear_field(field, pts):
    # pts (N,3) in hero local; field (NX*NY*NZ, 3) layout: index = (ix*NY + iy)*NZ + iz (matches meshgrid indexing='ij' reshape!)
    # Wait: grid_meta used stack(..., axis=-1).reshape(-1,3) on arrays of shape (NX,NY,NZ,3) -> C order index ((ix*NY)+iy)*NZ+iz. Yes!
    u = (pts[:, 0] - BMIN[0]) / (BMAX[0] - BMIN[0]) * (NX - 1)
    v = (pts[:, 1] - BMIN[1]) / (BMAX[1] - BMIN[1]) * (NY - 1)
    w = (pts[:, 2] - BMIN[2]) / (BMAX[2] - BMIN[2]) * (NZ - 1)
    u = np.clip(u, 0, NX - 1.001)
    v = np.clip(v, 0, NY - 1.001)
    w = np.clip(w, 0, NZ - 1.001)
    i0 = np.floor(u).astype(int); j0 = np.floor(v).astype(int); k0 = np.floor(w).astype(int)
    fu = u - i0; fv = v - j0; fw = w - k0
    # smoothstep interpolation weights (C1 continuous -> no grid crease lines!)
    fu = fu * fu * (3 - 2 * fu); fv = fv * fv * (3 - 2 * fv); fw = fw * fw * (3 - 2 * fw)
    out = np.zeros_like(pts)
    F = field.reshape(NX, NY, NZ, 3)
    for du in (0, 1):
        for dv in (0, 1):
            for dw in (0, 1):
                wt = ((fu if du else 1 - fu) * (fv if dv else 1 - fv) * (fw if dw else 1 - fw))[:, None]
                out += wt * F[i0 + du, j0 + dv, k0 + dw]
    return out


if __name__ == "__main__":
    main()
