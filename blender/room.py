"""Ruang kerja Alfarezel: geometri, material, dan cahaya. Semua dibuat dari kode.

Satuan meter, Z ke atas. Dinding belakang di y=+0.62, kamera melihat ke arah +Y.
"""
import math
import os

import bmesh
import bpy
from mathutils import Matrix, Vector

HERE = os.path.dirname(os.path.abspath(__file__))
FONT = os.path.join(
    HERE, "..", "node_modules", "@fontsource", "alfa-slab-one", "files",
    "alfa-slab-one-latin-400-normal.woff",
)

WALL_Y = 0.62
DESK_Z = 0.76
PARTS = {}  # nama node -> list objek
SCREENS = []


# ------------------------------------------------------------------ util
def lin(hex_):
    h = hex_.lstrip("#")
    out = []
    for i in (0, 2, 4):
        c = int(h[i:i + 2], 16) / 255
        out.append(c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4)
    return (*out, 1.0)


MATS = {}


def mat(name, color="#ffffff", rough=0.55, metal=0.0, vary=0.06, scale=9.0,
        bump=0.0, emit=None, strength=0.0, coat=0.0):
    if name in MATS:
        return MATS[name]
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    nt = m.node_tree
    b = nt.nodes["Principled BSDF"]
    b.inputs["Roughness"].default_value = rough
    b.inputs["Metallic"].default_value = metal
    b.inputs["Coat Weight"].default_value = coat
    base = lin(color)
    if vary > 0 or bump > 0:
        tc = nt.nodes.new("ShaderNodeTexCoord")
        no = nt.nodes.new("ShaderNodeTexNoise")
        no.inputs["Scale"].default_value = scale
        no.inputs["Detail"].default_value = 6
        nt.links.new(tc.outputs["Object"], no.inputs["Vector"])
        ramp = nt.nodes.new("ShaderNodeValToRGB")
        ramp.color_ramp.elements[0].position = 0.3
        ramp.color_ramp.elements[1].position = 0.7
        ramp.color_ramp.elements[0].color = tuple(c * (1 - vary * 2) for c in base[:3]) + (1,)
        ramp.color_ramp.elements[1].color = tuple(min(1, c * (1 + vary)) for c in base[:3]) + (1,)
        nt.links.new(no.outputs["Fac"], ramp.inputs["Fac"])
        nt.links.new(ramp.outputs["Color"], b.inputs["Base Color"])
        if bump > 0:
            bp = nt.nodes.new("ShaderNodeBump")
            bp.inputs["Strength"].default_value = bump
            bp.inputs["Distance"].default_value = 0.004
            nt.links.new(no.outputs["Fac"], bp.inputs["Height"])
            nt.links.new(bp.outputs["Normal"], b.inputs["Normal"])
    else:
        b.inputs["Base Color"].default_value = base
    if emit:
        b.inputs["Emission Color"].default_value = lin(emit)
        b.inputs["Emission Strength"].default_value = strength
    MATS[name] = m
    return m


def wood(name, a, b_, rough=0.45):
    if name in MATS:
        return MATS[name]
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    nt = m.node_tree
    b = nt.nodes["Principled BSDF"]
    b.inputs["Roughness"].default_value = rough
    b.inputs["Coat Weight"].default_value = 0.15
    tc = nt.nodes.new("ShaderNodeTexCoord")
    mp = nt.nodes.new("ShaderNodeMapping")
    mp.inputs["Scale"].default_value = (0.9, 14, 14)
    no = nt.nodes.new("ShaderNodeTexNoise")
    no.inputs["Scale"].default_value = 2.4
    no.inputs["Detail"].default_value = 9
    no.inputs["Distortion"].default_value = 1.1
    ramp = nt.nodes.new("ShaderNodeValToRGB")
    ramp.color_ramp.elements[0].position = 0.32
    ramp.color_ramp.elements[1].position = 0.68
    ramp.color_ramp.elements[0].color = lin(a)
    ramp.color_ramp.elements[1].color = lin(b_)
    nt.links.new(tc.outputs["Object"], mp.inputs["Vector"])
    nt.links.new(mp.outputs["Vector"], no.inputs["Vector"])
    nt.links.new(no.outputs["Fac"], ramp.inputs["Fac"])
    nt.links.new(ramp.outputs["Color"], b.inputs["Base Color"])
    MATS[name] = m
    return m


def reg(ob, part, material):
    if material:
        ob.data.materials.clear()
        ob.data.materials.append(material)
    PARTS.setdefault(part, []).append(ob)
    return ob


def obj_from_bm(bm, name):
    me = bpy.data.meshes.new(name)
    bm.normal_update()
    bm.to_mesh(me)
    bm.free()
    ob = bpy.data.objects.new(name, me)
    bpy.context.collection.objects.link(ob)
    return ob


def smooth(ob, angle=40):
    for p in ob.data.polygons:
        p.use_smooth = True
    ob.data.set_sharp_from_angle(angle=math.radians(angle))
    return ob


def box(part, size, loc, material, bevel=0.004, seg=2, rot=(0, 0, 0), pivot=None):
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1)
    bmesh.ops.scale(bm, vec=size, verts=bm.verts)
    if bevel > 0:
        bmesh.ops.bevel(bm, geom=bm.edges[:], offset=min(bevel, min(size) * 0.49),
                        segments=seg, profile=0.5, affect="EDGES")
    ob = obj_from_bm(bm, part)
    ob.matrix_world = Matrix.Translation(loc) @ euler(rot)
    if pivot:
        ob.matrix_world = pivot @ ob.matrix_world
    if bevel > 0:
        smooth(ob)
    return reg(ob, part, material)


def euler(r):
    return (Matrix.Rotation(r[2], 4, "Z") @ Matrix.Rotation(r[1], 4, "Y")
            @ Matrix.Rotation(r[0], 4, "X"))


def cyl(part, r, h, loc, material, rot=(0, 0, 0), seg=32, bevel=0.002, r2=None, pivot=None):
    bm = bmesh.new()
    bmesh.ops.create_cone(bm, cap_ends=True, segments=seg, radius1=r,
                          radius2=r if r2 is None else r2, depth=h)
    if bevel > 0:
        caps = [e for e in bm.edges if any(len(f.verts) > 4 for f in e.link_faces)]
        bmesh.ops.bevel(bm, geom=caps, offset=bevel, segments=2, profile=0.5, affect="EDGES")
    ob = obj_from_bm(bm, part)
    ob.matrix_world = Matrix.Translation(loc) @ euler(rot)
    if pivot:
        ob.matrix_world = pivot @ ob.matrix_world
    smooth(ob)
    return reg(ob, part, material)


def lathe(part, profile, loc, material, seg=48, pivot=None):
    """profile: daftar (radius, z)."""
    bm = bmesh.new()
    rings = []
    for r, z in profile:
        if r < 1e-5:
            rings.append([bm.verts.new((0, 0, z))])
        else:
            rings.append([bm.verts.new((r * math.cos(2 * math.pi * i / seg),
                                        r * math.sin(2 * math.pi * i / seg), z))
                          for i in range(seg)])
    for a, b in zip(rings, rings[1:]):
        for i in range(seg):
            j = (i + 1) % seg
            if len(a) == 1:
                bm.faces.new((a[0], b[i], b[j]))
            elif len(b) == 1:
                bm.faces.new((a[i], a[j], b[0]))
            else:
                bm.faces.new((a[i], a[j], b[j], b[i]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    ob = obj_from_bm(bm, part)
    ob.matrix_world = (pivot or Matrix()) @ Matrix.Translation(loc)
    smooth(ob, 50)
    return reg(ob, part, material)


def tube(part, pts, r, material, cyclic=False, res=3, smoothc=True, pivot=None):
    cu = bpy.data.curves.new(part, "CURVE")
    cu.dimensions = "3D"
    cu.bevel_depth = r
    cu.bevel_resolution = res
    cu.use_fill_caps = True
    sp = cu.splines.new("NURBS" if smoothc else "POLY")
    sp.points.add(len(pts) - 1)
    for p, c in zip(sp.points, pts):
        p.co = (*c, 1)
    sp.use_cyclic_u = cyclic
    if smoothc:
        sp.order_u = min(4, len(pts))
        sp.use_endpoint_u = not cyclic
        sp.resolution_u = 6
    tmp = bpy.data.objects.new(part, cu)
    bpy.context.collection.objects.link(tmp)
    ob = to_mesh(tmp)
    if pivot:
        ob.matrix_world = pivot @ ob.matrix_world
    for p in ob.data.polygons:
        p.use_smooth = True
    return reg(ob, part, material)


def to_mesh(tmp):
    dg = bpy.context.evaluated_depsgraph_get()
    me = bpy.data.meshes.new_from_object(tmp.evaluated_get(dg))
    ob = bpy.data.objects.new(tmp.name + "_m", me)
    ob.matrix_world = tmp.matrix_world.copy()
    bpy.context.collection.objects.link(ob)
    bpy.data.objects.remove(tmp)
    return ob


def text(part, body, size, loc, material, rot=(math.pi / 2, 0, 0), extrude=0.0,
         align="LEFT", pivot=None, spacing=1.0):
    cu = bpy.data.curves.new(part, "FONT")
    cu.body = body
    cu.font = bpy.data.fonts.load(FONT, check_existing=True)
    cu.size = size
    cu.align_x = align
    cu.extrude = extrude
    cu.space_character = spacing
    cu.resolution_u = 5
    tmp = bpy.data.objects.new(part, cu)
    bpy.context.collection.objects.link(tmp)
    bpy.context.view_layer.update()
    ob = to_mesh(tmp)
    ob.matrix_world = (pivot or Matrix()) @ Matrix.Translation(loc) @ euler(rot)
    return reg(ob, part, material)


def screen(name, w, h, matrix, color, strength):
    """Bidang layar: tidak di-bake, teksturnya digambar langsung di browser."""
    bm = bmesh.new()
    vs = [bm.verts.new(v) for v in
          ((-w / 2, 0, -h / 2), (w / 2, 0, -h / 2), (w / 2, 0, h / 2), (-w / 2, 0, h / 2))]
    f = bm.faces.new(vs)
    uv = bm.loops.layers.uv.new("UVMap")
    for lp, c in zip(f.loops, ((0, 0), (1, 0), (1, 1), (0, 1))):
        lp[uv].uv = c
    ob = obj_from_bm(bm, name)
    ob.matrix_world = matrix
    m = mat("m_" + name, "#111111", 0.4, vary=0, emit=color, strength=strength)
    ob.data.materials.append(m)
    SCREENS.append(ob)
    return ob


def T(x, y, z, rz=0.0, s=1.0):
    return Matrix.Translation((x, y, z)) @ Matrix.Rotation(rz, 4, "Z") @ Matrix.Scale(s, 4)


# ------------------------------------------------------------------ ruangan
def build_room():
    upper = mat("cat_atas", "#dfe8dc", 0.75, vary=0.025, scale=3, bump=0.12)
    lower = mat("cat_bawah", "#2f8a7c", 0.28, vary=0.05, scale=4, bump=0.1, coat=0.3)
    stripe = mat("lis", "#17403c", 0.4, vary=0.02)
    band = 1.12

    def wall(size, loc, m):
        box("room", size, loc, m, bevel=0)

    # belakang
    wall((4.4, 0.1, 3.0 - band), (0.2, WALL_Y + 0.05, band + (3.0 - band) / 2), upper)
    wall((4.4, 0.1, band), (0.2, WALL_Y + 0.05, band / 2), lower)
    wall((4.4, 0.012, 0.028), (0.2, WALL_Y - 0.003, band), stripe)
    box("room", (4.4, 0.022, 0.11), (0.2, WALL_Y - 0.01, 0.055), stripe, 0.004)

    # kiri, dengan bukaan jendela nako y -1.15..0.15, z 1.12..2.32
    lx = -1.95
    y0, y1, z0, z1 = -1.2, 0.2, band, 2.36
    wall((0.1, 3.4, band), (lx, WALL_Y - 1.7, band / 2), lower)
    wall((0.1, WALL_Y - y1, 3.0 - band), (lx, (WALL_Y + y1) / 2, band + (3.0 - band) / 2), upper)
    wall((0.1, 1.6, 3.0 - band), (lx, y0 - 0.8, band + (3.0 - band) / 2), upper)
    wall((0.1, y1 - y0, 3.0 - z1), (lx, (y0 + y1) / 2, z1 + (3.0 - z1) / 2), upper)
    wall((0.012, 3.4, 0.028), (lx + 0.053, WALL_Y - 1.7, band), stripe)
    fr = wood("kusen", "#7a4a2a", "#935d38")
    for y in (y0, (y0 + y1) / 2, y1):
        box("room", (0.13, 0.055, z1 - z0 + 0.05), (lx, y, (z0 + z1) / 2), fr, 0.004)
    for z in (z0, z1):
        box("room", (0.15, y1 - y0 + 0.1, 0.055), (lx, (y0 + y1) / 2, z), fr, 0.004)
    glass = mat("nako", "#bcd9d2", 0.2, vary=0.02)
    n = 9
    for i in range(n):
        z = z0 + 0.09 + i * (z1 - z0 - 0.14) / (n - 1)
        for a, b in ((y0, (y0 + y1) / 2), ((y0 + y1) / 2, y1)):
            box("room", (0.115, b - a - 0.06, 0.006), (lx, (a + b) / 2, z), glass, 0,
                rot=(0, math.radians(-38), 0))

    # lantai tegel kunci
    t = 0.2
    cols = (mat("tegel_a", "#c8963a", 0.32, vary=0.05, scale=6, coat=0.2),
            mat("tegel_b", "#e4dcc4", 0.32, vary=0.04, scale=6, coat=0.2),
            mat("tegel_c", "#8e3b2c", 0.32, vary=0.05, scale=6, coat=0.2))
    grout = mat("nat", "#6d675a", 0.9)
    box("room", (4.4, 3.4, 0.02), (0.2, WALL_Y - 1.7, -0.012), grout, 0)
    bms = [bmesh.new() for _ in cols]
    for i in range(-10, 13):
        for j in range(0, 17):
            cx, cy = i * t + 0.1, WALL_Y - 0.1 - j * t
            if cx < -1.9 or cx > 2.4:
                continue
            k = 0 if (i + j) % 2 else 1
            quad(bms[k], cx, cy, 0.0, t * 0.492, 0)
            if k == 1:
                quad(bms[2], cx, cy, 0.0006, t * 0.2, math.pi / 4)
    for b, m in zip(bms, cols):
        reg(obj_from_bm(b, "room"), "room", m)


def quad(bm, x, y, z, h, a):
    vs = []
    for sx, sy in ((-1, -1), (1, -1), (1, 1), (-1, 1)):
        px, py = sx * h, sy * h
        vs.append(bm.verts.new((x + px * math.cos(a) - py * math.sin(a),
                                y + px * math.sin(a) + py * math.cos(a), z)))
    bm.faces.new(vs)


def build_name():
    ink = mat("cat_huruf", "#c4230f", 0.8, vary=0.04, scale=14)
    shade = mat("cat_bayang", "#173f3b", 0.45, vary=0.04)
    y = WALL_Y - 0.0025
    for body, size, x, z in (("Muhammad", 0.255, -1.22, 1.89), ("Alfarezel", 0.47, -1.235, 1.545)):
        text("name", body, size, (x + size * 0.045, y + 0.0012, z - size * 0.045), shade)
        text("name", body, size, (x, y, z), ink)


def build_desk():
    top = wood("jati", "#a9703c", "#c98f55")
    steel = mat("besi", "#26302f", 0.4, metal=0.3, vary=0.03)
    box("desk", (2.12, 0.86, 0.04), (0, 0.17, DESK_Z - 0.02), top, 0.008, 3)
    for x in (-0.98, 0.98):
        for y in (-0.2, 0.52):
            box("desk", (0.045, 0.045, DESK_Z - 0.04), (x, y, (DESK_Z - 0.04) / 2), steel, 0.004)
        box("desk", (0.035, 0.72, 0.035), (x, 0.16, 0.16), steel, 0.004)
    box("desk", (1.96, 0.03, 0.05), (0, 0.52, DESK_Z - 0.075), steel, 0.004)
    box("desk", (1.96, 0.03, 0.05), (0, -0.2, DESK_Z - 0.075), steel, 0.004)
    # tumpukan buku di bawah meja
    cs = ("#e7e2cf", "#cf3a24", "#24489a", "#d7a73a")
    z = 0.0
    for i, c in enumerate(cs):
        h = 0.045 + 0.012 * (i % 2)
        box("desk", (0.3, 0.22, h), (-0.62 + 0.012 * i, 0.25, z + h / 2),
            mat("buku%d" % i, c, 0.6), 0.005, rot=(0, 0, 0.12 * ((i % 3) - 1)))
        z += h


def build_stool():
    p = mat("plastik_biru", "#24489a", 0.35, vary=0.03, coat=0.2)
    x, y, h = 0.18, -0.16, 0.46
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1)
    bmesh.ops.scale(bm, vec=(0.3, 0.3, 0.03), verts=bm.verts)
    bmesh.ops.bevel(bm, geom=bm.edges[:], offset=0.014, segments=3, affect="EDGES", profile=0.5)
    ob = obj_from_bm(bm, "stool")
    ob.matrix_world = Matrix.Translation((x, y, h))
    smooth(ob)
    reg(ob, "stool", p)
    for sx in (-1, 1):
        for sy in (-1, 1):
            bm = bmesh.new()
            bmesh.ops.create_cube(bm, size=1)
            for v in bm.verts:
                top_ = v.co.z > 0
                w = 0.065 if top_ else 0.045
                spread = 0.105 if top_ else 0.16
                v.co = Vector((x + sx * spread + v.co.x * w, y + sy * spread + v.co.y * w,
                               h - 0.01 if top_ else 0))
            bmesh.ops.bevel(bm, geom=bm.edges[:], offset=0.008, segments=2, affect="EDGES", profile=0.5)
            ob = obj_from_bm(bm, "stool")
            smooth(ob)
            reg(ob, "stool", p)
    for s in (-1, 1):
        box("stool", (0.25, 0.012, 0.05), (x, y + s * 0.135, 0.24), p, 0.004)
        box("stool", (0.012, 0.25, 0.05), (x + s * 0.135, y, 0.24), p, 0.004)


# ------------------------------------------------------------------ benda proyek
def build_laptop():
    P = T(-0.27, 0.17, DESK_Z, math.radians(5), 1.32)
    al = mat("aluminium", "#8f9694", 0.32, metal=0.75, vary=0.03)
    key = mat("tuts", "#1c2222", 0.5, vary=0)
    dark = mat("bezel", "#0d1111", 0.25, vary=0)
    box("laptop", (0.36, 0.25, 0.016), (0, 0, 0.009), al, 0.006, 3, pivot=P)
    for r in range(5):
        n = 13 if r < 4 else 0
        for c in range(n):
            box("laptop", (0.0205, 0.0205, 0.004), (-0.147 + c * 0.0245, 0.075 - r * 0.0245, 0.018),
                key, 0.002, 1, pivot=P)
    box("laptop", (0.15, 0.0205, 0.004), (0, 0.075 - 4 * 0.0245, 0.018), key, 0.002, 1, pivot=P)
    box("laptop", (0.11, 0.06, 0.002), (0, -0.075, 0.0175), mat("trackpad", "#7e8583", 0.3, 0.5, vary=0),
        0.0008, 1, pivot=P)
    H = P @ Matrix.Translation((0, 0.122, 0.016)) @ Matrix.Rotation(math.radians(-17), 4, "X")
    box("laptop", (0.36, 0.009, 0.24), (0, 0.004, 0.122), al, 0.004, 2, pivot=H)
    box("laptop", (0.35, 0.002, 0.23), (0, -0.0012, 0.122), dark, 0.001, 1, pivot=H)
    screen("screen_laptop", 0.334, 0.209, H @ Matrix.Translation((0, -0.0028, 0.126)), "#9fc9c0", 1.4)


def build_lightbox():
    x, z, w, h = 0.8, 1.66, 0.5, 0.62
    fr = mat("rangka_viewer", "#d9ddd8", 0.35, metal=0.15, vary=0.02)
    P = Matrix.Translation((x, WALL_Y - 0.045, z))
    box("lightbox", (w + 0.07, 0.085, 0.045), (0, 0, h / 2 + 0.022), fr, 0.006, pivot=P)
    box("lightbox", (w + 0.07, 0.085, 0.075), (0, 0, -h / 2 - 0.037), fr, 0.006, pivot=P)
    for s in (-1, 1):
        box("lightbox", (0.036, 0.085, h + 0.02), (s * (w / 2 + 0.017), 0, 0), fr, 0.006, pivot=P)
    box("lightbox", (w, 0.02, h), (0, 0.025, 0), fr, 0, pivot=P)
    cyl("lightbox", 0.012, 0.014, (w / 2 - 0.05, -0.047, -h / 2 - 0.037),
        mat("tombol_merah", "#cf3a24", 0.3, vary=0), rot=(math.pi / 2, 0, 0), seg=20, pivot=P)
    for s in (-0.16, 0, 0.16):
        box("lightbox", (0.05, 0.014, 0.018), (s, -0.032, h / 2 - 0.004),
            mat("klip", "#5b6462", 0.3, metal=0.8, vary=0), 0.003, pivot=P)
    screen("screen_lightbox", w, h, P @ Matrix.Translation((0, 0.008, 0)), "#dcefff", 2.4)


def tooth_mesh(kind, w, d, h):
    """Mahkota gigi: superelips dengan cusp sesuai jenisnya, z=0 di leher, z=h di oklusal."""
    bm = bmesh.new()
    nu, nv = 20, 9
    rings = []
    for j in range(nv + 1):
        v = j / nv
        zz = h * v
        bul = 0.8 + 0.24 * math.sin(math.pi * min(1, v * 1.05) * 0.8)
        ring = []
        for i in range(nu):
            a = 2 * math.pi * i / nu
            c, s = math.cos(a), math.sin(a)
            p = 0.62 if kind == "M" else 0.8
            x = math.copysign(abs(c) ** p, c) * w / 2 * bul
            y = math.copysign(abs(s) ** p, s) * d / 2 * bul
            if kind in "IC":
                y *= 1 - 0.68 * v ** 1.4
            if kind == "C":
                x *= 1 - 0.5 * v ** 2.6
            z = zz
            if j == nv:
                if kind == "M":
                    z += h * 0.1 * abs(math.sin(2 * a))
                    x *= 0.86
                    y *= 0.86
                elif kind == "P":
                    z += h * 0.13 * abs(s)
                    x *= 0.8
                    y *= 0.86
                else:
                    x *= 0.93
            ring.append(bm.verts.new((x, y, z)))
        rings.append(ring)
    if kind in "MP":
        inner = [bm.verts.new((v.co.x * 0.5, v.co.y * 0.5, h * (0.93 + 0.03 * math.cos(4 * k))))
                 for k, v in enumerate(rings[-1])]
        rings.append(inner)
    for a, b in zip(rings, rings[1:]):
        for i in range(nu):
            j = (i + 1) % nu
            bm.faces.new((a[i], a[j], b[j], b[i]))
    cz = h * (0.86 if kind in "MP" else 1.02 if kind == "I" else 1.12)
    c = bm.verts.new((0, 0, cz))
    for i in range(nu):
        bm.faces.new((rings[-1][i], rings[-1][(i + 1) % nu], c))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    ob = obj_from_bm(bm, "tooth")
    smooth(ob, 75)
    return ob


TEETH = (("I", 0.0088, 0.0072, 0.0105), ("I", 0.0072, 0.0068, 0.0095), ("C", 0.0082, 0.0085, 0.0118),
         ("P", 0.0076, 0.0095, 0.009), ("P", 0.0076, 0.0098, 0.0086), ("M", 0.0112, 0.0112, 0.0082),
         ("M", 0.0106, 0.011, 0.0078))


def arch_point(s, scale):
    """Titik pada lengkung gigi, s = jarak busur dari garis tengah."""
    a, k = 0.0265 * scale, 0.0
    x = y = 0.0
    n = 60
    for i in range(n):
        u = (k + abs(s) / n / 2)
        ang = math.radians(86) * (1 - math.exp(-((u / a) ** 1.25) * 0.75))
        x += math.cos(ang) * abs(s) / n
        y += math.sin(ang) * abs(s) / n
        k += abs(s) / n
    ang = math.radians(86) * (1 - math.exp(-((k / a) ** 1.25) * 0.75))
    return math.copysign(x, s), y, math.copysign(ang, s)


def jaw(part, P, scale, flip):
    gips = mat("gips_kuning", "#e0ab3e", 0.72, vary=0.05, scale=60, bump=0.08)
    gigi = mat("gips_gigi", "#f0e6cc", 0.5, vary=0.03, scale=80)
    F = Matrix.Scale(-1, 4, (0, 0, 1)) if flip else Matrix()
    for side in (-1, 1):
        s = 0.0
        for kind, w, d, h in TEETH:
            w2 = w * scale
            x, y, ang = arch_point(side * (s + w2 / 2), scale)
            s += w2 * 0.985
            ob = tooth_mesh(kind, w2, d * scale, h * scale)
            ob.matrix_world = (P @ F @ Matrix.Translation((x, y, 0.0125))
                               @ Matrix.Rotation(ang, 4, "Z"))
            reg(ob, part, gigi)
    # gusi + alas gips yang dipangkas datar
    L = sum(t[1] for t in TEETH) * scale
    for wid, z0, z1 in ((0.0085, 0.002, 0.0155), (0.0125, -0.013, 0.004)):
        bm = bmesh.new()
        n = 40
        rows = []
        for i in range(n + 1):
            s = -L * 1.03 + 2 * L * 1.03 * i / n
            x, y, ang = arch_point(s, scale)
            nx, ny = math.sin(ang), -math.cos(ang)
            sc = scale * wid
            rows.append([bm.verts.new((x + nx * sc, y + ny * sc, z0)),
                         bm.verts.new((x + nx * sc * 0.88, y + ny * sc * 0.88, z1)),
                         bm.verts.new((x - nx * sc * 0.88, y - ny * sc * 0.88, z1)),
                         bm.verts.new((x - nx * sc, y - ny * sc, z0))])
        for a, b in zip(rows, rows[1:]):
            for k in range(4):
                bm.faces.new((a[k], b[k], b[(k + 1) % 4], a[(k + 1) % 4]))
        bm.faces.new(rows[0])
        bm.faces.new(rows[-1])
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
        ob = obj_from_bm(bm, part)
        ob.matrix_world = P @ F
        smooth(ob, 50)
        reg(ob, part, gips)
    # alas segi tujuh
    bm = bmesh.new()
    wd, back = 0.037 * scale, 0.052 * scale
    pts = [(-wd, back), (-wd * 1.02, back * 0.5), (-wd * 0.62, -0.009 * scale), (0, -0.0155 * scale),
           (wd * 0.62, -0.009 * scale), (wd * 1.02, back * 0.5), (wd, back)]
    f = bm.faces.new([bm.verts.new((x, y, -0.026)) for x, y in pts])
    r = bmesh.ops.extrude_face_region(bm, geom=[f])
    bmesh.ops.translate(bm, vec=(0, 0, 0.018), verts=[g for g in r["geom"] if isinstance(g, bmesh.types.BMVert)])
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bmesh.ops.bevel(bm, geom=bm.edges[:], offset=0.002, segments=2, affect="EDGES", profile=0.5)
    ob = obj_from_bm(bm, part)
    ob.matrix_world = P @ F
    smooth(ob)
    reg(ob, part, gips)


JAW_HINGE = None


def build_teeth():
    global JAW_HINGE
    s = 2.25
    P = T(0.335, 0.16, DESK_Z + 0.027, math.radians(-14))
    jaw("teeth", P, s, False)
    back = 0.052 * s
    hinge = P @ Matrix.Translation((0, back + 0.006, 0.036))
    JAW_HINGE = hinge
    open_ = Matrix.Rotation(math.radians(-19), 4, "X")
    U = hinge @ open_ @ Matrix.Translation((0, -back - 0.006, 0.0265))
    jaw("jaw_upper", U, s, True)
    st = mat("engsel", "#8b9290", 0.3, metal=0.85, vary=0)
    for x in (-0.05, 0.05):
        tube("teeth", [(x, back - 0.004, -0.014), (x, back + 0.012, 0.0), (x, back + 0.008, 0.036)],
             0.0028, st, pivot=P)
        tube("jaw_upper", [(x, back + 0.008, -0.0265 + 0.0265), (x, back + 0.012, 0.022), (x, back - 0.004, 0.038)],
             0.0028, st, pivot=U @ Matrix.Translation((0, 0, -0.0265)))
    cyl("teeth", 0.004, 0.125, (0, back + 0.008, 0.036), st, rot=(0, math.pi / 2, 0), seg=16, pivot=P)


def build_console():
    P = (T(0.60, -0.10, DESK_Z + 0.001, math.radians(-9), 1.25)
         @ Matrix.Translation((0, 0, 0.034)) @ Matrix.Rotation(math.radians(32), 4, "X"))
    body = mat("konsol", "#cf3a24", 0.32, vary=0.03, coat=0.3)
    dk = mat("konsol_gelap", "#141b1b", 0.35, vary=0)
    ye = mat("konsol_tombol", "#e3b23c", 0.35, vary=0)
    box("console", (0.235, 0.105, 0.022), (0, 0, 0), body, 0.0105, 4, pivot=P)
    box("console", (0.128, 0.084, 0.003), (0, 0, 0.0112), dk, 0.0014, 1, pivot=P)
    box("console", (0.034, 0.011, 0.007), (-0.09, 0.012, 0.012), dk, 0.002, pivot=P)
    box("console", (0.011, 0.034, 0.007), (-0.09, 0.012, 0.012), dk, 0.002, pivot=P)
    for x, y in ((0.082, 0.003), (0.1, 0.021)):
        cyl("console", 0.0082, 0.009, (x, y, 0.013), ye, seg=24, pivot=P)
    for i in range(4):
        box("console", (0.02, 0.0022, 0.002), (0.091, -0.028 - i * 0.005, 0.0112), dk, 0.0005, 1, pivot=P)
    # penyangga kawat
    Q = T(0.60, -0.10, DESK_Z, math.radians(-9), 1.25)
    st = mat("engsel", "#8b9290", 0.3, metal=0.85, vary=0)
    for x in (-0.06, 0.06):
        tube("console", [(x, -0.056, 0.0135), (x, -0.066, 0.004), (x, 0.0, 0.003), (x, 0.06, 0.003), (x, 0.04, 0.05)],
             0.0022, st, pivot=Q)
    screen("screen_console", 0.118, 0.0755,
           P @ Matrix.Translation((0, 0, 0.0131)) @ Matrix.Rotation(-math.pi / 2, 4, "X"), "#2b9fb5", 1.2)


def build_phone():
    P = T(0.88, 0.2, DESK_Z, math.radians(-16), 1.35)
    dk = mat("ponsel", "#16211f", 0.28, vary=0)
    st = mat("dudukan", "#e7e2cf", 0.5, vary=0.02)
    cyl("phone", 0.042, 0.01, (0, 0.012, 0.005), st, pivot=P)
    tube("phone", [(0, 0.03, 0.008), (0, 0.036, 0.05), (0, 0.022, 0.085)], 0.005, st, pivot=P)
    H = P @ Matrix.Translation((0, 0.0, 0.02)) @ Matrix.Rotation(math.radians(-13), 4, "X")
    box("phone", (0.05, 0.022, 0.007), (0, 0.0, 0.0), st, 0.003, pivot=H)
    box("phone", (0.079, 0.0085, 0.162), (0, 0.0, 0.085), dk, 0.004, 3, pivot=H)
    screen("screen_phone", 0.0715, 0.1525, H @ Matrix.Translation((0, -0.0049, 0.085)), "#cfe6df", 1.2)


def build_speaker():
    P = T(-0.70, 0.31, DESK_Z, math.radians(13), 1.25)
    body = mat("speaker", "#d7a73a", 0.42, vary=0.03, coat=0.15)
    dk = mat("kisi", "#1b2524", 0.7, vary=0)
    kn = mat("kenop", "#efe9d6", 0.35, vary=0)
    box("speaker", (0.165, 0.1, 0.2), (0, 0, 0.1035), body, 0.016, 4, pivot=P)
    cyl("speaker", 0.062, 0.006, (0, -0.05, 0.125), dk, rot=(math.pi / 2, 0, 0), seg=48, pivot=P)
    # titik braille "suara" di badan speaker
    cells = {"s": (2, 3, 4), "u": (1, 3, 6), "a": (1,), "r": (1, 2, 3, 5)}
    for ci, ch in enumerate("suara"):
        for d in cells[ch]:
            col, row = (0, d - 1) if d <= 3 else (1, d - 4)
            cyl("speaker", 0.0021, 0.004, (-0.05 + ci * 0.0155 + col * 0.006, -0.0505, 0.043 - row * 0.006),
                kn, rot=(math.pi / 2, 0, 0), seg=10, bevel=0.0009, pivot=P)
    cyl("speaker", 0.0135, 0.016, (0.056, -0.054, 0.036), kn, rot=(math.pi / 2, 0, 0), seg=28, pivot=P)
    cone = lathe("speaker_cone", [(0.055, 0.0), (0.05, 0.004), (0.045, 0.0015), (0.02, -0.007), (0.016, -0.005), (0, 0.001)],
                 (0, 0, 0), mat("membran", "#3a4746", 0.6, vary=0),
                 pivot=P @ Matrix.Translation((0, -0.0545, 0.125)) @ Matrix.Rotation(math.pi / 2, 4, "X"))
    return cone


def build_notebook():
    P = T(0.115, -0.125, DESK_Z, math.radians(8), 1.12)
    cov = mat("sampul", "#24489a", 0.55, vary=0.03)
    pg = mat("kertas", "#f3efe2", 0.85, vary=0.01)
    box("notebook", (0.36, 0.235, 0.004), (0, 0, 0.002), cov, 0.0015, pivot=P)
    for s in (-1, 1):
        box("notebook", (0.172, 0.225, 0.007), (s * 0.0875, 0, 0.0075), pg, 0.002, pivot=P)
    pr = mat("pensil", "#e3b23c", 0.4, vary=0)
    Q = P @ Matrix.Translation((-0.085, -0.03, 0.0152)) @ Matrix.Rotation(math.radians(58), 4, "Z")
    cyl("notebook", 0.0038, 0.14, (0, 0, 0), pr, rot=(0, math.pi / 2, 0), seg=6, bevel=0, pivot=Q)
    cyl("notebook", 0.0038, 0.014, (0.077, 0, 0), pg, rot=(0, math.pi / 2, 0), seg=6, bevel=0, r2=0.0006, pivot=Q)
    screen("screen_notebook", 0.166, 0.218,
           P @ Matrix.Translation((0.0875, 0, 0.0114)) @ Matrix.Rotation(-math.pi / 2, 4, "X"), "#f3efe2", 0.0)


def build_film():
    P = Matrix.Translation((1.335, WALL_Y - 0.006, 1.52)) @ Matrix.Rotation(math.radians(2.2), 4, "Y")
    tp = mat("selotip", "#d8c47c", 0.5, vary=0.02)
    box("film", (0.3, 0.003, 0.36), (0, 0, 0), mat("film_tepi", "#10181d", 0.25, vary=0), 0.001, 1, pivot=P)
    for x, r in ((-0.13, 0.7), (0.13, -0.7)):
        box("film", (0.075, 0.0015, 0.026), (x, -0.003, 0.172), tp, 0, rot=(0, r, 0), pivot=P)
    screen("screen_film", 0.284, 0.344, P @ Matrix.Translation((0, -0.0025, 0)), "#1c2a33", 0.1)


def build_clock():
    P = Matrix.Translation((1.36, WALL_Y - 0.03, 1.97))
    dk = mat("jam", "#151a19", 0.35, vary=0, coat=0.2)
    al = mat("aluminium", "#8f9694", 0.32, metal=0.75, vary=0.03)
    box("clock", (0.5, 0.05, 0.19), (0, 0, 0), al, 0.006, pivot=P)
    box("clock", (0.474, 0.006, 0.164), (0, -0.024, 0), dk, 0.002, pivot=P)
    screen("screen_clock", 0.46, 0.15, P @ Matrix.Translation((0, -0.0282, 0)), "#ff3b20", 0.5)


DRAWER_OUT = 0.34


def build_cabinet():
    x, y, w, d, h = 1.46, 0.31, 0.68, 0.56, 1.02
    st = mat("baja", "#aeb8b6", 0.3, metal=0.7, vary=0.04, scale=3)
    dr = mat("baja_pintu", "#c3ccca", 0.28, metal=0.6, vary=0.04, scale=4)
    dk = mat("rongga", "#1a2526", 0.6, vary=0)
    hd = mat("gagang", "#39413f", 0.3, metal=0.6, vary=0)
    fy = y - d / 2
    # rangka terbuka di muka
    t = 0.03
    box("cabinet", (w, d, t), (x, y, h - t / 2 + 0.05), st, 0.006)
    box("cabinet", (w, d, t), (x, y, 0.065), st, 0.006)
    for s in (-1, 1):
        box("cabinet", (t, d, h), (x + s * (w / 2 - t / 2), y, h / 2 + 0.05), st, 0.006)
    box("cabinet", (w - 0.02, 0.02, h - 0.02), (x, y + d / 2 - 0.012, h / 2 + 0.05), dk, 0)
    box("cabinet", (t, d - 0.03, h - 0.14), (x, y + 0.005, h / 2), st, 0.003)
    box("cabinet", (w - 0.03, d - 0.03, t), (x, y + 0.005, 0.49), st, 0.003)
    box("cabinet", (w - 0.03, d - 0.02, 0.13), (x, y + 0.004, h - 0.035), st, 0.004)
    for sx in (-1, 1):
        for sy in (-1, 1):
            cyl("cabinet", 0.022, 0.05, (x + sx * (w / 2 - 0.05), y + sy * (d / 2 - 0.05), 0.025), hd, seg=16)
    dw, dh = w / 2 - 0.05, 0.402
    for col in (0, 1):
        for row in (0, 1):
            cx = x + (-1 if col == 0 else 1) * (w / 4 - 0.004)
            cz = 0.284 + (1 - row) * 0.42
            part = "drawer" if (col, row) == (1, 0) else "cabinet"
            oy = -DRAWER_OUT if part == "drawer" else 0
            box(part, (dw + 0.018, 0.03, dh), (cx, fy - 0.004 + oy, cz), dr, 0.01, 3)
            box(part, (0.13, 0.018, 0.022), (cx, fy - 0.045 + oy, cz - 0.09), hd, 0.007, 3)
            for s in (-1, 1):
                box(part, (0.014, 0.034, 0.016), (cx + s * 0.052, fy - 0.03 + oy, cz - 0.09), hd, 0.003)
            box(part, (0.085, 0.004, 0.034), (cx, fy - 0.0205 + oy, cz + 0.11), mat("label", "#f3efe2", 0.7, vary=0), 0.001, 1)
            text(part, "CH0%d" % (row * 2 + col + 1), 0.026, (cx, fy - 0.0232 + oy, cz + 0.1005),
                 mat("tinta", "#17302e", 0.6, vary=0), align="CENTER")
            if part == "drawer":
                box(part, (dw - 0.03, 0.44, 0.012), (cx, fy + 0.225 + oy, cz - 0.12), st, 0.004)
                for s in (-1, 1):
                    box(part, (0.01, 0.44, 0.045), (cx + s * (dw / 2 - 0.018), fy + 0.225 + oy, cz - 0.1), st, 0.003)
    box("cabinet", (0.2, 0.012, 0.07), (x, fy + 0.006, h - 0.03), mat("jam", "#151a19", 0.35, vary=0), 0.003)
    screen("screen_cabinet", 0.186, 0.056, Matrix.Translation((x, fy - 0.0013, h - 0.03)), "#6fd8ff", 0.8)


# ------------------------------------------------------------------ pelengkap
LAMP_HEAD = None


def build_lamp():
    global LAMP_HEAD
    P = T(-0.94, 0.3, DESK_Z, 0, 1.15)
    en = mat("lampu", "#1f6b60", 0.3, vary=0.02, coat=0.4)
    st = mat("engsel", "#8b9290", 0.3, metal=0.85, vary=0)
    lathe("lamp", [(0, 0), (0.075, 0), (0.078, 0.006), (0.07, 0.016), (0.02, 0.022), (0.012, 0.03), (0, 0.03)],
          (0, 0, 0), en, pivot=P)
    tube("lamp", [(0, 0, 0.02), (0, 0, 0.21), (0.002, 0, 0.215)], 0.006, st, smoothc=False, pivot=P)
    tube("lamp", [(0, 0, 0.2), (-0.01, 0, 0.32), (0.05, -0.02, 0.43), (0.16, -0.05, 0.43)], 0.006, st, pivot=P)
    H = (P @ Matrix.Translation((0.17, -0.055, 0.425)) @ Matrix.Rotation(math.radians(-16), 4, "Y")
         @ Matrix.Rotation(math.radians(-14), 4, "X"))
    lathe("lamp", [(0, 0.03), (0.018, 0.03), (0.024, 0.02), (0.03, 0.0), (0.075, -0.06), (0.078, -0.066),
                   (0.074, -0.064), (0.027, -0.004), (0, -0.002)], (0, 0, 0), en, pivot=H)
    LAMP_HEAD = H


def build_mug():
    """Cangkir enamel blirik."""
    m = bpy.data.materials.new("blirik")
    m.use_nodes = True
    nt = m.node_tree
    b = nt.nodes["Principled BSDF"]
    b.inputs["Roughness"].default_value = 0.18
    b.inputs["Coat Weight"].default_value = 0.4
    tc = nt.nodes.new("ShaderNodeTexCoord")
    no = nt.nodes.new("ShaderNodeTexNoise")
    no.inputs["Scale"].default_value = 85
    no.inputs["Detail"].default_value = 2
    rp = nt.nodes.new("ShaderNodeValToRGB")
    rp.color_ramp.elements[0].position = 0.5
    rp.color_ramp.elements[1].position = 0.56
    rp.color_ramp.elements[0].color = lin("#1f7a55")
    rp.color_ramp.elements[1].color = lin("#e6efe4")
    nt.links.new(tc.outputs["Object"], no.inputs["Vector"])
    nt.links.new(no.outputs["Fac"], rp.inputs["Fac"])
    nt.links.new(rp.outputs["Color"], b.inputs["Base Color"])
    MATS["blirik"] = m
    P = T(-0.665, 0.02, DESK_Z, math.radians(-30), 1.2)
    lathe("mug", [(0, 0.0), (0.036, 0.0), (0.04, 0.006), (0.04, 0.078), (0.042, 0.081), (0.0385, 0.081),
                  (0.0375, 0.07)], (0, 0, 0), m, pivot=P)
    lathe("mug", [(0.0378, 0.068), (0, 0.068)], (0, 0, 0), mat("kopi", "#2a150b", 0.12, vary=0), pivot=P)
    tube("mug", [(0.039, 0, 0.068), (0.062, 0, 0.066), (0.068, 0, 0.042), (0.058, 0, 0.02), (0.039, 0, 0.018)],
         0.0042, m, pivot=P)
    tube("mug", [(0.0412 * math.cos(a), 0.0412 * math.sin(a), 0.081) for a in
                 [i * math.pi / 12 for i in range(24)]], 0.0016, mat("bibir", "#17302e", 0.3, vary=0), cyclic=True, pivot=P)


FAN_HUB = None


def build_fan():
    global FAN_HUB
    x, y = -1.42, 0.12
    wh = mat("kipas", "#e9e6da", 0.35, vary=0.02)
    bl = mat("kipas_bilah", "#4d9fb0", 0.3, vary=0.02, coat=0.2)
    st = mat("kipas_kawat", "#c9cfcc", 0.35, metal=0.5, vary=0)
    lathe("fan", [(0, 0), (0.19, 0), (0.195, 0.01), (0.18, 0.028), (0.04, 0.05), (0.028, 0.08), (0, 0.08)], (x, y, 0), wh)
    cyl("fan", 0.016, 0.98, (x, y, 0.55), st)
    cyl("fan", 0.024, 0.34, (x, y, 0.24), wh)
    H = Matrix.Translation((x, y - 0.04, 1.13)) @ Matrix.Rotation(math.radians(24), 4, "Z") @ Matrix.Rotation(math.pi / 2, 4, "X")
    FAN_HUB = H
    lathe("fan", [(0, -0.16), (0.045, -0.155), (0.06, -0.13), (0.062, -0.05), (0.05, -0.035), (0, -0.035)], (0, 0, 0), wh, pivot=H)
    cyl("fan", 0.02, 0.1, (x, y, 1.04), wh)
    R = 0.215
    for z, r in ((-0.03, R * 0.94), (0.02, R), (0.055, R * 0.72), (0.066, R * 0.4)):
        tube("fan", [(r * math.cos(i * math.pi / 16), r * math.sin(i * math.pi / 16), z) for i in range(32)],
             0.0034 if z == 0.02 else 0.0018, st, cyclic=True, res=2, pivot=H)
    for i in range(28):
        a = i * 2 * math.pi / 28
        c, s = math.cos(a), math.sin(a)
        tube("fan", [(0.03 * c, 0.03 * s, 0.069), (0.13 * c, 0.13 * s, 0.064), (R * 0.95 * c, R * 0.95 * s, 0.045),
                     (R * c, R * s, 0.02), (R * 0.96 * c, R * 0.96 * s, -0.026), (0.06 * c, 0.06 * s, -0.04)],
             0.0013, st, res=1, pivot=H)
    cyl("fan", 0.034, 0.008, (0, 0, 0.071), mat("konsol", "#cf3a24", 0.32, vary=0.03, coat=0.3), pivot=H)
    cyl("fan_blades", 0.032, 0.045, (0, 0, 0.012), bl, pivot=H)
    for k in range(3):
        bm = bmesh.new()
        rows = []
        for i in range(9):
            u = i / 8
            r = 0.026 + u * 0.165
            half = math.radians(18 + 30 * math.sin(math.pi * min(1, u * 0.9 + 0.08)))
            row = []
            for j in range(7):
                v = j / 6 * 2 - 1
                a = v * half + 0.35 * u + k * 2 * math.pi / 3
                row.append(bm.verts.new((r * math.cos(a), r * math.sin(a), 0.012 + v * 0.016 * (1 - 0.3 * u))))
            rows.append(row)
        for a, b in zip(rows, rows[1:]):
            for j in range(6):
                bm.faces.new((a[j], a[j + 1], b[j + 1], b[j]))
        ob = obj_from_bm(bm, "fan_blades")
        md = ob.modifiers.new("s", "SOLIDIFY")
        md.thickness = 0.002
        ob = to_mesh(ob)
        ob.matrix_world = H
        smooth(ob, 60)
        reg(ob, "fan_blades", bl)


# ------------------------------------------------------------------ cahaya
def light(name, kind, matrix, energy, color, **kw):
    ld = bpy.data.lights.new(name, kind)
    ld.energy = energy
    ld.color = lin(color)[:3]
    for k, v in kw.items():
        setattr(ld, k, v)
    ob = bpy.data.objects.new(name, ld)
    ob.matrix_world = matrix
    bpy.context.collection.objects.link(ob)
    return ob


def aim(loc, target):
    d = Vector(target) - Vector(loc)
    return Matrix.Translation(loc) @ d.to_track_quat("-Z", "Y").to_matrix().to_4x4()


SCREEN_NIGHT = {"screen_laptop": 7.0, "screen_lightbox": 15.0, "screen_console": 6.0, "screen_phone": 5.0,
                "screen_clock": 5.0, "screen_cabinet": 4.0, "screen_film": 0.03, "screen_notebook": 0.0}
SCREEN_DAY = {"screen_laptop": 1.0, "screen_lightbox": 1.8, "screen_console": 0.8, "screen_phone": 0.8,
              "screen_clock": 0.4, "screen_cabinet": 0.5, "screen_film": 0.03, "screen_notebook": 0.0}


def set_light(mode):
    for ob in [o for o in bpy.data.objects if o.type == "LIGHT"]:
        bpy.data.objects.remove(ob)
    sc = bpy.context.scene
    w = sc.world or bpy.data.worlds.new("w")
    sc.world = w
    w.use_nodes = True
    bg = w.node_tree.nodes["Background"]
    if mode == "day":
        bg.inputs[0].default_value = lin("#dbeaf2")
        bg.inputs[1].default_value = 0.8
        light("sun", "SUN", aim((-5.75, -2.74, 2.55), (-1.95, -0.5, 1.75)), 6.5, "#ffdca6", angle=0.012)
        light("fill", "AREA", aim((0.6, -3.2, 2.9), (0.1, 0.4, 0.9)), 34, "#fff6e6", size=2.6)
        light("jendela", "AREA", aim((-1.8, -0.5, 1.8), (0.4, 0.3, 0.9)), 12, "#e4f2ff", size=1.1)
    else:
        bg.inputs[0].default_value = lin("#16305a")
        bg.inputs[1].default_value = 0.42
        light("bulan", "SUN", aim((-5.75, -2.74, 2.55), (-1.95, -0.5, 1.75)), 0.35, "#7fa8ff", angle=0.02)
        loc = LAMP_HEAD @ Vector((0, 0, -0.03))
        tgt = LAMP_HEAD @ Vector((0, 0, -1))
        light("lampu", "SPOT", aim(loc, tgt), 58, "#ffc285", spot_size=math.radians(128), spot_blend=0.55,
              shadow_soft_size=0.03)
        light("fill", "AREA", aim((0.8, -3.2, 2.6), (0.2, 0.4, 0.9)), 9, "#5f7fc8", size=3.0)
    vals = SCREEN_DAY if mode == "day" else SCREEN_NIGHT
    for n, v in vals.items():
        MATS["m_" + n].node_tree.nodes["Principled BSDF"].inputs["Emission Strength"].default_value = v


def setup_scene(samples=48):
    sc = bpy.context.scene
    sc.render.engine = "CYCLES"
    p = bpy.context.preferences.addons["cycles"].preferences
    p.compute_device_type = "OPTIX"
    p.get_devices()
    for d in p.devices:
        d.use = d.type == "OPTIX"
    sc.cycles.device = "GPU"
    sc.cycles.samples = samples
    sc.cycles.use_denoising = True
    sc.cycles.max_bounces = 8
    sc.cycles.sample_clamp_indirect = 6
    sc.view_settings.view_transform = "AgX"
    sc.view_settings.look = "AgX - Medium High Contrast"
    sc.view_settings.exposure = 0.35


def camera(loc=(0.1, -3.3, 1.5), target=(0.1, 0.4, 1.13), fov=55):
    cd = bpy.data.cameras.new("cam")
    cd.angle = math.radians(fov)
    ob = bpy.data.objects.new("cam", cd)
    ob.matrix_world = aim(loc, target)
    bpy.context.collection.objects.link(ob)
    bpy.context.scene.camera = ob
    return ob


def build_all():
    for ob in list(bpy.data.objects):
        bpy.data.objects.remove(ob)
    build_room()
    # build_name()  tulisan dinding dilepas; namanya sekarang tampil di halaman
    build_desk()
    build_stool()
    build_laptop()
    build_lightbox()
    build_teeth()
    build_console()
    build_phone()
    build_speaker()
    build_notebook()
    build_film()
    build_clock()
    build_cabinet()
    build_lamp()
    build_mug()
    build_fan()
    bpy.context.view_layer.update()
