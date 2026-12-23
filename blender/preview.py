"""Render uji: python preview.py <day|night> <keluaran.png> [x y z tx ty tz fov]"""
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy
import room

mode, out = sys.argv[1], os.path.abspath(sys.argv[2])
room.build_all()
room.setup_scene(48)
room.set_light(mode)
if len(sys.argv) > 9:
    v = [float(a) for a in sys.argv[3:10]]
    room.camera(v[0:3], v[3:6], v[6])
else:
    room.camera()
sc = bpy.context.scene
sc.render.resolution_x, sc.render.resolution_y = 1280, 720
sc.render.filepath = out
bpy.ops.render.render(write_still=True)
print("TRIS", sum(len(p.vertices) - 2 for o in bpy.data.objects if o.type == "MESH" for p in o.data.polygons))
