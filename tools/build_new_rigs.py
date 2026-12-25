"""Derive the 3D podium rigs for amara, priya, tane and erik from the base four.

Idempotent: always rebuilds the new entries from maya/elena/dante/luca.
Amara and Priya get a fuller bust, wider hips and bigger glutes/upper thighs than
Maya and Elena (rest pose: y up, +z front, metres).
"""
import copy, gzip, json, math

PATH = "public/podium-rigs.bin"
data = json.load(gzip.open(PATH))
models = data["models"]
g = lambda v, c, s: math.exp(-(((v - c) / s) ** 2))

def sculpt(rig):
    body = {i for i, n in enumerate(rig["nodes"]) if n["name"].startswith(("pelvis", "spine", "thigh", "root"))}
    k = rig["height"] / 1.65
    for part in rig["parts"]:
        if part["mat"] not in ("suit", "trim"):
            continue
        p = part["p"]
        for v in range(len(p) // 3):
            w = sum(part["w"][v * 4 + j] for j in range(4) if part["j"][v * 4 + j] in body)
            if w <= 0:
                continue
            x, y, z = p[v * 3], p[v * 3 + 1] / k, p[v * 3 + 2]
            torso = w * (1 - min(1, max(0, (abs(x) - .17) / .05)))
            if z > 0:  # bust
                z += torso * .062 * g(y, 1.195, .075) * (g(x, .07, .065) + g(x, -.07, .065)) * min(1, z / .08)
            else:  # glutes
                z -= w * .068 * g(y, .85, .12) * (g(x, .072, .088) + g(x, -.072, .088)) * min(1, -z / .07)
            x *= 1 + w * (.17 * g(y, .83, .12) + .08 * g(y, .66, .12))
            z *= 1 + w * .09 * g(y, .68, .12)
            p[v * 3], p[v * 3 + 2] = round(x, 5), round(z, 5)
    m = rig["metrics"]
    m["torso_hip_w"] = round(m["torso_hip_w"] * 1.17, 4)
    m["torso_chest_w"] = round(m["torso_chest_w"] * 1.05, 4)

for new, base in [("amara", "elena"), ("priya", "maya"), ("tane", "dante"), ("erik", "luca")]:
    models[new] = copy.deepcopy(models[base])
    if models[new]["sex"] == "f":
        sculpt(models[new])

with open(PATH, "wb") as f:
    f.write(gzip.compress(json.dumps(data, separators=(",", ":")).encode(), 9, mtime=0))
