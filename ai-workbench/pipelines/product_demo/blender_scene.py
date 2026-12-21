"""Blender (bpy 5.x) scene builder for the product demo pipeline.
Run with the Python 3.11 venv that has the bpy wheel:  $WB_BPY -I blender_scene.py job.json
Builds one procedural studio scene for the whole timeline and renders PNG frames (resumable).
Scene kinds: intro (3D title + ring), feature (floating device showing a UI screen + side title), outro (CTA).
"""
import json, math, sys
from pathlib import Path

import bpy

job = json.loads(Path([a for a in sys.argv[1:] if a.endswith(".json")][-1]).read_text())
spec, TL, FPS = job["spec"], job["timeline"], job["fps"]
brand = spec.get("brand", {})


def hex_rgba(h, a=1.0):
    h = h.lstrip("#"); c = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    return [x / 12.92 if x <= 0.04045 else ((x + 0.055) / 1.055) ** 2.4 for x in c] + [a]


ACC = hex_rgba(brand.get("accent", "#5B8CFF")); ACC2 = hex_rgba(brand.get("accent2", "#B66BFF"))
BG = hex_rgba(brand.get("background", "#05070D"))
FONT = brand.get("blender_font", "/usr/share/fonts/truetype/noto/NotoSans-Bold.ttf")

bpy.ops.wm.read_factory_settings(use_empty=True)
S = bpy.context.scene
F = lambda t: 1 + int(round(t * FPS))
S.frame_start, S.frame_end = 1, max(1, int(round(job["total"] * FPS)))
S.render.fps = FPS


def mat(name, color=None, emit=0.0, rough=0.4, metal=0.0, img=None, alpha_img=False):
    m = bpy.data.materials.new(name); nt = m.node_tree; b = nt.nodes["Principled BSDF"]
    b.inputs["Roughness"].default_value = rough; b.inputs["Metallic"].default_value = metal
    if color: b.inputs["Base Color"].default_value = color
    if img:
        tx = nt.nodes.new("ShaderNodeTexImage"); tx.image = bpy.data.images.load(img)
        nt.links.new(tx.outputs["Color"], b.inputs["Base Color"]); nt.links.new(tx.outputs["Color"], b.inputs["Emission Color"])
        if alpha_img: nt.links.new(tx.outputs["Alpha"], b.inputs["Alpha"])
    elif color: b.inputs["Emission Color"].default_value = color
    b.inputs["Emission Strength"].default_value = emit
    return m


def ease(obj, path, frames_vals, idx=None):
    for f, v in frames_vals:
        if idx is None: setattr(obj, path, v); obj.keyframe_insert(path, frame=f)
        else: getattr(obj, path)[idx] = v; obj.keyframe_insert(path, index=idx, frame=f)


def vis(obj, on_ranges):
    """Keyframe hide_render/hide_viewport so obj shows only inside [f0,f1) ranges."""
    obj.hide_render = True; obj.keyframe_insert("hide_render", frame=0)
    for f0, f1 in on_ranges:
        obj.hide_render = False; obj.keyframe_insert("hide_render", frame=f0)
        obj.hide_render = True; obj.keyframe_insert("hide_render", frame=f1)


# --- world & studio ---
w = bpy.data.worlds.new("W"); S.world = w; bgn = w.node_tree.nodes["Background"]
bgn.inputs["Color"].default_value = BG; bgn.inputs["Strength"].default_value = 1.0
bpy.ops.mesh.primitive_plane_add(size=60, location=(0, 0, -1.25)); floor = bpy.context.object
floor.data.materials.append(mat("floor", hex_rgba("#0A0D16"), rough=0.18, metal=0.2))
for loc, en, col in [((-4, -3, 4), 900, (1, 1, 1, 1)), ((4.5, -1, 2.5), 500, ACC), ((0, 4, 3), 700, ACC2)]:
    bpy.ops.object.light_add(type="AREA", location=loc); L = bpy.context.object
    L.data.energy = en; L.data.size = 4; L.data.color = col[:3]
    d = L.location.normalized(); L.rotation_euler = (math.acos(d.z), 0, math.atan2(d.y, d.x) + math.pi / 2)
# accent ring behind everything
bpy.ops.mesh.primitive_torus_add(major_radius=2.6, minor_radius=0.025, location=(0, 3.2, 0.6), rotation=(math.radians(90), 0, 0))
ring = bpy.context.object; ring.data.materials.append(mat("ring", ACC, emit=6))
ease(ring, "rotation_euler", [(1, 0), (S.frame_end, math.radians(40))], idx=1)
# floating particles for depth
import random
random.seed(3)
pm = mat("dots", ACC2, emit=3)
for _ in range(40):
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=1, radius=random.uniform(0.015, 0.04),
                                          location=(random.uniform(-6, 6), random.uniform(1, 8), random.uniform(-0.8, 3.5)))
    o = bpy.context.object; o.data.materials.append(pm)
    z = o.location.z; ease(o, "location", [(1, z), (S.frame_end, z + random.uniform(0.3, 1.2))], idx=2)

# --- device (floating screen) ---
bpy.ops.object.empty_add(location=(0.7, 0, 0.35)); dev = bpy.context.object  # rig: all device motion lives here
bpy.ops.mesh.primitive_cube_add(location=(0, 0, 0)); shell = bpy.context.object
shell.scale = (1.6, 0.05, 1.0); bpy.ops.object.transform_apply(scale=True)
bv = shell.modifiers.new("bevel", "BEVEL"); bv.width = 0.04; bv.segments = 4
shell.data.materials.append(mat("shell", hex_rgba("#1B1F2B"), rough=0.25, metal=0.8))
shell.parent = dev; shell.matrix_parent_inverse.identity(); shell.location = (0, 0, 0)
feature_ranges, screens = [], []
for sc in TL:
    if sc.get("kind", "feature") != "feature": continue
    f0, f1 = F(sc["start"]), F(sc["start"] + sc["dur"])
    feature_ranges.append((f0, f1))
    bpy.ops.mesh.primitive_plane_add(size=1, location=(0, 0, 0)); scr = bpy.context.object
    scr.scale = (3.0, 1.875, 1); scr.rotation_euler = (math.radians(90), 0, 0)
    scr.data.materials.append(mat(f"screen{sc['i']}", img=sc["screen"], emit=1.6, rough=0.15))
    scr.parent = dev; scr.matrix_parent_inverse.identity(); scr.location = (0, -0.056, 0); vis(scr, [(f0, f1)])
# device scale in/out and gentle yaw per feature scene
dev.scale = (0, 0, 0); dev.keyframe_insert("scale", frame=1)
for k, (f0, f1) in enumerate(feature_ranges):
    yaw = math.radians(-14 if k % 2 == 0 else 12)
    for f, s in [(f0, 0.001), (f0 + 10, 1.0), (f1 - 6, 1.0), (f1, 0.001)]:
        dev.scale = (s, s, s); dev.keyframe_insert("scale", frame=f)
    ease(dev, "rotation_euler", [(f0, yaw), (f1, yaw * -0.4)], idx=2)
    ease(dev, "location", [(f0, 0.25), (f1, 0.45)], idx=2)


# --- titles ---
def title_obj(sc, size, loc, align="CENTER"):
    if sc.get("title_png"):
        bpy.ops.mesh.primitive_plane_add(size=1, location=loc, rotation=(math.radians(90), 0, 0)); o = bpy.context.object
        o.scale = (size * 6, size * 1.2, 1); o.data.materials.append(mat("tp", img=sc["title_png"], emit=2.0, alpha_img=True))
        return o
    bpy.ops.object.text_add(location=loc, rotation=(math.radians(90), 0, 0)); o = bpy.context.object
    o.data.body = sc.get("title", ""); o.data.font = bpy.data.fonts.load(FONT)
    o.data.size = size; o.data.extrude = 0.04 * size; o.data.bevel_depth = 0.01 * size
    o.data.align_x = align; o.data.align_y = "CENTER"
    o.data.materials.append(mat("txt", hex_rgba("#F4F6FF"), emit=0.6, rough=0.3, metal=0.3))
    return o


for sc in TL:
    kind = sc.get("kind", "feature"); f0, f1 = F(sc["start"]), F(sc["start"] + sc["dur"])
    if not sc.get("title"): continue
    x = -2.35 if kind == "feature" else 0.0
    big = {"feature": 0.36, "intro": 0.62}.get(kind, 0.5)
    objs = [(title_obj(sc, big, (x, -0.4, 0.55)), 0)]
    if sc.get("subtitle"):
        sub = dict(sc, title=sc["subtitle"], title_png=sc.get("subtitle_png"))
        s2 = title_obj(sub, big * 0.36, (x, -0.4, 0.55 - big * 1.2))
        if s2.type == "FONT": s2.data.materials[0] = mat("sub", ACC, emit=3)
        objs.append((s2, 8))
    for o, lag in objs:
        vis(o, [(f0, f1)]); base_z = o.location.z
        for f, s_, dz in [(f0 + lag, 0.001, -0.3), (f0 + lag + 14, 1.0, 0), (f1 - 6, 1.0, 0.05), (f1, 0.001, 0.2)]:
            o.scale = (s_, s_, s_); o.keyframe_insert("scale", frame=f)
            o.location.z = base_z + dz; o.keyframe_insert("location", index=2, frame=f)

# --- camera choreography: continuous glide through per-scene poses ---
bpy.ops.object.camera_add(); cam = bpy.context.object; S.camera = cam; cam.data.lens = 40
cam.data.dof.use_dof = True; cam.data.dof.aperture_fstop = 2.8
bpy.ops.object.empty_add(location=(0, 0, 0.4)); tgt = bpy.context.object
tc = cam.constraints.new("TRACK_TO"); tc.target = tgt; tc.track_axis = "TRACK_NEGATIVE_Z"; tc.up_axis = "UP_Y"
cam.data.dof.focus_object = tgt
poses = {"intro": [(-1.2, -7.5, 1.3), (1.0, -6.2, 0.9)], "feature": [(-0.6, -7.4, 1.1), (0.6, -6.9, 0.8)],
         "outro": [(0.8, -7.8, 1.2), (-0.4, -6.6, 0.9)]}
for k, sc in enumerate(TL):
    kind = sc.get("kind", "feature"); a, b = poses.get(kind, poses["feature"])
    if k % 2: a, b = (-a[0], a[1], a[2]), (-b[0], b[1], b[2])
    f0, f1 = F(sc["start"]), F(sc["start"] + sc["dur"]) - 1
    for f, p in [(f0, a), (f1, b)]:
        cam.location = p; cam.keyframe_insert("location", frame=f)
    tz = (-0.4, 0, 0.45) if kind == "feature" else (0, 0, 0.45)
    tgt.location = tz; tgt.keyframe_insert("location", frame=f0)

# --- render settings ---
R = S.render; R.engine = "CYCLES"; S.cycles.device = "CPU"
S.cycles.samples = job["samples"]; S.cycles.use_denoising = True; S.cycles.use_adaptive_sampling = True
S.cycles.max_bounces = 4; S.cycles.glossy_bounces = 2; S.cycles.transmission_bounces = 2; S.cycles.diffuse_bounces = 2
R.use_persistent_data = True
R.resolution_x, R.resolution_y, R.resolution_percentage = job["w"], job["h"], 100
S.view_settings.view_transform = "AgX"
for look in ("AgX - Punchy", "Punchy"):
    try: S.view_settings.look = look; break
    except TypeError: pass
R.image_settings.file_format = "PNG"; R.image_settings.color_mode = "RGB"
R.use_overwrite = False; R.use_placeholder = True
Path(job["frames_dir"]).mkdir(parents=True, exist_ok=True)
R.filepath = str(Path(job["frames_dir"]) / "f#####")
bpy.ops.wm.save_as_mainfile(filepath=str(Path(job["frames_dir"]).parent / "scene.blend"))
if "--build-only" not in sys.argv:
    bpy.ops.render.render(animation=True)
print("BLENDER_DONE", S.frame_end)
