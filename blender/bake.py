"""Bake cahaya ke dua atlas (ruang & benda) untuk siang dan malam, lalu ekspor GLB.

python bake.py <folder_keluaran> [resolusi] [sampel]
"""
import math
import os
import sys
import time

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy
import numpy as np
import room
from mathutils import Matrix

OUT = os.path.abspath(sys.argv[1])
RES = int(sys.argv[2]) if len(sys.argv) > 2 else 4096
SPP = int(sys.argv[3]) if len(sys.argv) > 3 else 160
os.makedirs(OUT, exist_ok=True)
t0 = time.time()


def log(*a):
    print("[%5.0fs]" % (time.time() - t0), *a, flush=True)


room.build_all()
room.setup_scene(SPP)
room.camera()
sc = bpy.context.scene

import bmesh
# ---- buang sisi luar ruangan yang tidak pernah terlihat
for ob in room.PARTS["room"]:
    bm = bmesh.new()
    bm.from_mesh(ob.data)
    mw = ob.matrix_world
    kill = []
    for f in bm.faces:
        n = (mw.to_3x3() @ f.normal).normalized()
        c = mw @ f.calc_center_median()
        a = f.calc_area()
        if (n.y > 0.9 and c.y > room.WALL_Y - 0.02) or (n.x < -0.9 and c.x < -1.98) or n.z < -0.9 \
                or (a > 0.05 and abs(n.y) < 0.2 and abs(c.y - (room.WALL_Y + 0.05)) < 0.02 and c.x > 2.3):
            kill.append(f)
    bmesh.ops.delete(bm, geom=kill, context="FACES")
    bm.to_mesh(ob.data)
    bm.free()

# ---- satukan per node
NODES = {}
for name, obs in room.PARTS.items():
    obs = [o for o in obs if len(o.data.polygons)]
    bpy.ops.object.select_all(action="DESELECT")
    for o in obs:
        o.select_set(True)
    bpy.context.view_layer.objects.active = obs[0]
    if len(obs) > 1:
        bpy.ops.object.join()
    o = bpy.context.view_layer.objects.active
    o.name = name
    o.data.name = name
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
    # bagian yang dicerminkan (rahang atas) normalnya terbalik: luruskan lagi
    if name in ("jaw_upper", "teeth"):
        bm = bmesh.new()
        bm.from_mesh(o.data)
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
        bm.to_mesh(o.data)
        bm.free()
    while o.data.uv_layers:
        o.data.uv_layers.remove(o.data.uv_layers[0])
    o.data.uv_layers.new(name="UVMap")
    NODES[name] = o
log("node:", sorted(NODES))

ATLAS = {
    "ruang": {"room": 1.0},
    "benda": {n: 1.0 for n in NODES if n not in ("room", "name")},
}
ATLAS["benda"].update({
    "desk": 0.62, "stool": 0.45, "fan": 0.5, "fan_blades": 0.6, "cabinet": 0.62, "drawer": 0.85,
    "teeth": 1.7, "jaw_upper": 1.7, "console": 1.7, "laptop": 1.35, "phone": 1.3, "speaker": 1.4,
    "speaker_cone": 1.4, "notebook": 1.3, "mug": 1.3, "lamp": 1.1, "clock": 0.9, "film": 1.0, "lightbox": 0.9,
})

for an, members in ATLAS.items():
    obs = [NODES[n] for n in members]
    bpy.ops.object.select_all(action="DESELECT")
    for o in obs:
        o.select_set(True)
    bpy.context.view_layer.objects.active = obs[0]
    bpy.ops.object.mode_set(mode="EDIT")
    bpy.ops.mesh.select_all(action="SELECT")
    bpy.ops.uv.smart_project(angle_limit=math.radians(60), island_margin=0.0, scale_to_bounds=False)
    bpy.ops.uv.select_all(action="SELECT")
    bpy.ops.uv.average_islands_scale()
    bpy.ops.object.mode_set(mode="OBJECT")
    for n, f in members.items():
        for l in NODES[n].data.uv_layers[0].data:
            l.uv = l.uv * f
    bpy.ops.object.mode_set(mode="EDIT")
    bpy.ops.mesh.select_all(action="SELECT")
    bpy.ops.uv.select_all(action="SELECT")
    bpy.ops.uv.pack_islands(rotate=True, scale=True, margin_method="FRACTION", margin=6.0 / 4096,
                            shape_method="AABB")
    bpy.ops.object.mode_set(mode="OBJECT")
    log("uv", an)

# ---- ekspor GLB (laci tertutup, engsel di titik putarnya)
drawer = NODES["drawer"]
CLOSED = Matrix.Translation((0, room.DRAWER_OUT, 0))
PIVOT = {"jaw_upper": room.JAW_HINGE, "fan_blades": room.FAN_HUB}


def export():
    saved = {}
    drawer.matrix_world = CLOSED
    for n, m in PIVOT.items():
        o = NODES[n]
        rigid = m.normalized() if hasattr(m, "normalized") else m
        saved[n] = rigid
        o.data.transform(rigid.inverted())
        o.matrix_world = rigid
    bpy.context.view_layer.update()
    bpy.ops.object.select_all(action="DESELECT")
    for o in list(NODES.values()) + room.SCREENS:
        o.select_set(True)
    bpy.ops.export_scene.gltf(filepath=os.path.join(OUT, "ruang.glb"), export_format="GLB", use_selection=True,
                              export_materials="NONE", export_apply=True, export_yup=True, export_normals=True)
    for n, m in saved.items():
        o = NODES[n]
        o.data.transform(m)
        o.matrix_world = Matrix()
    drawer.matrix_world = Matrix()
    bpy.context.view_layer.update()


export()
hinge = room.LAMP_HEAD.translation
log("glb", os.path.getsize(os.path.join(OUT, "ruang.glb")) // 1024, "KB; kepala lampu", tuple(round(v, 3) for v in hinge))

if "--glb" in sys.argv:
    sys.exit()


# ---- bake
def set_target(img):
    for m in bpy.data.materials:
        if not m.use_nodes:
            continue
        nt = m.node_tree
        n = nt.nodes.get("BAKE") or nt.nodes.new("ShaderNodeTexImage")
        n.name = "BAKE"
        n.image = img
        nt.nodes.active = n


def bake(objs, clear):
    bpy.ops.object.select_all(action="DESELECT")
    for o in objs:
        o.select_set(True)
    bpy.context.view_layer.objects.active = objs[0]
    bpy.ops.object.bake(type="COMBINED", margin=max(1, 3 * RES // 4096), margin_type="EXTEND", use_clear=clear)


def denoise_save(img, path):
    ng = bpy.data.node_groups.new("bersih", "CompositorNodeTree")
    ng.interface.new_socket("Image", in_out="OUTPUT", socket_type="NodeSocketColor")
    i = ng.nodes.new("CompositorNodeImage")
    i.image = img
    d = ng.nodes.new("CompositorNodeDenoise")
    o = ng.nodes.new("NodeGroupOutput")
    ng.links.new(i.outputs["Image"], d.inputs["Image"])
    ng.links.new(d.outputs["Image"], o.inputs[0])
    sc.compositing_node_group = ng
    sc.render.use_compositing = True
    old = (sc.cycles.samples, sc.cycles.max_bounces, sc.render.resolution_x, sc.render.resolution_y)
    sc.cycles.samples, sc.cycles.max_bounces = 1, 0
    sc.render.resolution_x = sc.render.resolution_y = RES
    sc.render.image_settings.file_format = "PNG"
    sc.render.filepath = path
    bpy.ops.render.render(write_still=True)
    sc.cycles.samples, sc.cycles.max_bounces, sc.render.resolution_x, sc.render.resolution_y = old
    sc.compositing_node_group = None
    bpy.data.node_groups.remove(ng)


# satu objek gabungan per atlas: jauh lebih cepat dan tepinya tidak saling menimpa
GAB = {}
for an, members in ATLAS.items():
    bpy.ops.object.select_all(action="DESELECT")
    dup = []
    for n in members:
        if n == "drawer":
            continue
        d = NODES[n].copy()
        d.data = NODES[n].data.copy()
        bpy.context.collection.objects.link(d)
        d.select_set(True)
        NODES[n].hide_render = True
        dup.append(d)
    bpy.context.view_layer.objects.active = dup[0]
    bpy.ops.object.join()
    GAB[an] = bpy.context.view_layer.objects.active

HANYA = [a.split("=")[1] for a in sys.argv if a.startswith("--hanya=")]
sc.render.bake.view_from = "ACTIVE_CAMERA"
sc.cycles.use_denoising = False
for mode in ("day", "night"):
    room.set_light(mode)
    for an, members in ATLAS.items():
        if HANYA and an not in HANYA:
            continue
        img = bpy.data.images.new(f"{an}_{mode}", RES, RES, alpha=True, float_buffer=True)
        img.pixels.foreach_set(np.zeros(RES * RES * 4, dtype=np.float32))
        set_target(img)
        drawer.matrix_world = CLOSED
        bpy.context.view_layer.update()
        bake([GAB[an]], False)
        if "drawer" in members:
            drawer.matrix_world = Matrix()
            bpy.context.view_layer.update()
            bake([drawer], False)
        log("bake", an, mode)
        if mode == "day":
            px = np.empty(RES * RES * 4, dtype=np.float32)
            img.pixels.foreach_get(px)
            m = px.reshape(RES, RES, 4)[::-1, :, 3] > 0.5
            log("terisi %.0f%%" % (m.mean() * 100))
            np.save(os.path.join(OUT, an + "_mask.npy"), m)
        denoise_save(img, os.path.join(OUT, f"{an}_{mode}.png"))
        bpy.data.images.remove(img)
        log("simpan", an, mode)
