"""Valako Manor close-up, path-traced with Blender Cycles (pip install bpy).
Textures are CC0 from Poly Haven (polyhaven.com), downloaded to TEX (see fetch-textures.sh).
Usage: python valako.py <out.png> [samples] [width]
Everything else (geometry, layout, lighting) is generated here.
"""
import bpy, bmesh, math, random, sys, os, time
T0 = time.time()
def lap(s): print(f'[{time.time()-T0:6.1f}s] {s}', flush=True)
from mathutils import Vector, Euler

_main = __name__ == "__main__"
OUT = sys.argv[1] if _main and len(sys.argv) > 1 else "/tmp/valako.png"
SAMPLES = int(sys.argv[2]) if _main and len(sys.argv) > 2 else 48
WIDTH = int(sys.argv[3]) if _main and len(sys.argv) > 3 else 1280
TEX = os.environ.get("TEX", "/tmp/tex")
rng = random.Random(18)

bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene
sc.render.engine = "CYCLES"
sc.cycles.device = "CPU"
sc.cycles.samples = SAMPLES
sc.cycles.use_adaptive_sampling = True
sc.cycles.use_denoising = True
sc.cycles.max_bounces = 6
sc.render.resolution_x = WIDTH
sc.render.resolution_y = int(WIDTH * 9 / 16)
sc.render.image_settings.file_format = "PNG"
sc.view_settings.view_transform = "Filmic" if "Filmic" in [v.identifier for v in sc.view_settings.bl_rna.properties["view_transform"].enum_items] else "AgX"
sc.view_settings.look = "None"
sc.view_settings.exposure = -0.3


# ---------- materials ----------
def tex_mat(name, base, scale=1.0, bump=1.0, disp=None, tint=(1, 1, 1, 1), tint_mix=0.0, rough_mul=1.0, sat=1.0):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    nt = m.node_tree
    bsdf = nt.nodes["Principled BSDF"]
    tc = nt.nodes.new("ShaderNodeTexCoord")
    mp = nt.nodes.new("ShaderNodeMapping")
    mp.inputs["Scale"].default_value = (scale, scale, scale)
    nt.links.new(tc.outputs["Object" if name.startswith("obj_") else "UV"], mp.inputs["Vector"])

    def img(kind, cs):
        p = os.path.join(TEX, f"{base}_{kind}.jpg")
        n = nt.nodes.new("ShaderNodeTexImage")
        n.image = bpy.data.images.load(p)
        n.image.colorspace_settings.name = cs
        n.extension = "REPEAT"
        if name.startswith("obj_"):  # box (triplanar) projection so vertical walls are not streaked
            n.projection = "BOX"
            n.projection_blend = 0.25
        nt.links.new(mp.outputs["Vector"], n.inputs["Vector"])
        return n

    d = img("diff", "sRGB")
    col = d.outputs["Color"]
    if sat != 1.0:
        hs = nt.nodes.new("ShaderNodeHueSaturation")
        hs.inputs["Saturation"].default_value = sat
        nt.links.new(col, hs.inputs["Color"])
        col = hs.outputs["Color"]
    if tint_mix > 0:
        mx = nt.nodes.new("ShaderNodeMixRGB")
        mx.blend_type = "MULTIPLY"
        mx.inputs["Fac"].default_value = tint_mix
        mx.inputs["Color2"].default_value = tint
        nt.links.new(col, mx.inputs["Color1"])
        col = mx.outputs["Color"]
    nt.links.new(col, bsdf.inputs["Base Color"])
    r = img("rough", "Non-Color")
    if rough_mul != 1.0:
        mm = nt.nodes.new("ShaderNodeMath")
        mm.operation = "MULTIPLY"
        mm.inputs[1].default_value = rough_mul
        nt.links.new(r.outputs["Color"], mm.inputs[0])
        nt.links.new(mm.outputs["Value"], bsdf.inputs["Roughness"])
    else:
        nt.links.new(r.outputs["Color"], bsdf.inputs["Roughness"])
    n = img("nor_gl", "Non-Color")
    nm = nt.nodes.new("ShaderNodeNormalMap")
    nm.inputs["Strength"].default_value = bump
    nt.links.new(n.outputs["Color"], nm.inputs["Color"])
    nt.links.new(nm.outputs["Normal"], bsdf.inputs["Normal"])
    return m


def solid(name, color, rough=0.8, emit=None, strength=0.0):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    b = m.node_tree.nodes["Principled BSDF"]
    b.inputs["Base Color"].default_value = color
    b.inputs["Roughness"].default_value = rough
    if emit:
        b.inputs["Emission Color"].default_value = emit
        b.inputs["Emission Strength"].default_value = strength
    return m


WOOD = tex_mat("obj_wood", "wood_plank_wall", 0.35, 1.0, tint=(0.9, 0.64, 0.45, 1), tint_mix=0.85)
SHINGLE2 = tex_mat("obj_shingle2", "wood_plank_wall", 1.3, 1.2, tint=(0.9, 0.72, 0.55, 1), tint_mix=0.9)
WOOD_DARK = tex_mat("obj_wood_dark", "wood_plank_wall", 0.5, 1.0, tint=(0.34, 0.22, 0.15, 1), tint_mix=0.9)
SHINGLE = tex_mat("obj_shingle", "wood_plank_wall", 0.9, 1.2, tint=(0.78, 0.52, 0.35, 1), tint_mix=0.9)
STONE = tex_mat("obj_stone", "rock_boulder_cracked", 0.22, 1.4, tint=(0.55, 0.56, 0.6, 1), tint_mix=0.85)
ROCKM = tex_mat("obj_rock", "rock_face", 0.07, 1.6, tint=(0.62, 0.64, 0.68, 1), tint_mix=0.5)
GRASS = tex_mat("obj_grass", "forest_ground_04", 0.06, 1.0, tint=(0.28, 0.5, 0.17, 1), tint_mix=1.0)
SNOW = solid("snow", (0.8, 0.84, 0.9, 1), 0.7)
def foliage(name, a, b):
    m = bpy.data.materials.new(name); m.use_nodes = True; nt = m.node_tree
    oi = nt.nodes.new("ShaderNodeObjectInfo"); mx = nt.nodes.new("ShaderNodeMix"); mx.data_type = "RGBA"
    mx.inputs["A"].default_value = a; mx.inputs["B"].default_value = b
    nt.links.new(oi.outputs["Random"], mx.inputs["Factor"])
    bs = nt.nodes["Principled BSDF"]; nt.links.new(mx.outputs["Result"], bs.inputs["Base Color"]); bs.inputs["Roughness"].default_value = 0.9
    return m
FOLIAGE = foliage("foliage", (0.008, 0.035, 0.016, 1), (0.04, 0.085, 0.022, 1))
FOLIAGE2 = foliage("foliage2", (0.03, 0.075, 0.018, 1), (0.13, 0.13, 0.028, 1))
BARK = solid("bark", (0.07, 0.045, 0.03, 1), 0.95)
FIRE = solid("fire", (1, 0.45, 0.1, 1), 0.5, emit=(1, 0.42, 0.08, 1), strength=60)
TENT = solid("tent", (0.45, 0.4, 0.3, 1), 0.9)
WINDOW = solid("win", (1, .6, .25, 1), .4, emit=(1, .5, .15, 1), strength=6)
BANNER = solid("banner", (0.1, 0.25, 0.65, 1), 0.7)


def assign(obj, mat):
    obj.data.materials.clear()
    obj.data.materials.append(mat)


def smooth(obj):
    for p in obj.data.polygons:
        p.use_smooth = True


# ---------- helpers ----------
def box(loc, size, mat, rot=(0, 0, 0)):
    bpy.ops.mesh.primitive_cube_add(location=loc)
    o = bpy.context.active_object
    o.scale = (size[0] / 2, size[1] / 2, size[2] / 2)
    o.rotation_euler = rot
    bpy.ops.object.transform_apply(scale=True)
    assign(o, mat)
    return o


def cyl(loc, r, h, mat, verts=12, rot=(0, 0, 0)):
    bpy.ops.mesh.primitive_cylinder_add(location=loc, radius=r, depth=h, vertices=verts)
    o = bpy.context.active_object
    o.rotation_euler = rot
    assign(o, mat)
    return o


def cone(loc, r1, r2, h, mat, verts=12):
    bpy.ops.mesh.primitive_cone_add(location=loc, radius1=r1, radius2=r2, depth=h, vertices=verts)
    o = bpy.context.active_object
    assign(o, mat)
    return o


def uv_box_fix(o):
    # cube UVs from add_cube are fine for tiling at our scale
    return o


def pivot_rotate(parts, pivot, rot):
    e = bpy.data.objects.new("pv", None)
    sc.collection.objects.link(e)
    e.location = pivot
    bpy.context.view_layer.update()
    for o in parts:
        o.parent = e
        o.matrix_parent_inverse = e.matrix_world.inverted()
    e.rotation_euler = rot
    return e


def gable_ends(cx, cy, z, w, d, rise, overhang, mat):
    half = w / 2 + overhang
    out = []
    for sy in (-1, 1):
        me = bpy.data.meshes.new("gbl")
        y = cy + sy * (d / 2 + 0.02)
        me.from_pydata([(cx - w / 2, y, z), (cx + w / 2, y, z), (cx, y, z + rise * (w / 2) / half)], [], [(0, 1, 2)])
        o = bpy.data.objects.new("gbl", me)
        sc.collection.objects.link(o)
        o.data.materials.append(mat)
        out.append(o)
    return out


def gable_roof(cx, cy, z, w, d, rise, overhang, mat, rows=10):
    """Gabled roof along Y axis built from real shingle rows (slightly offset for a layered look)."""
    out = []
    half = w / 2 + overhang
    slope_len = math.hypot(half, rise)
    ang = math.atan2(rise, half)
    row_h = slope_len / rows
    for side in (-1, 1):
        for i in range(rows):
            t = (i + 0.5) / rows
            x = side * (half * (1 - t))
            zz = z + rise * t
            o = box((cx + x, cy, zz), (row_h * 1.25, d + overhang * 2, 0.07), (SHINGLE2 if i % 2 else mat),
                    rot=(0, side * ang, 0))
            out.append(o)
    out += gable_ends(cx, cy, z, w, d, rise, overhang, WOOD)
    # ridge beam
    out.append(box((cx, cy, z + rise + 0.06), (0.22, d + overhang * 2 + 0.3, 0.16), WOOD_DARK))
    return out


def pyramid_roof(cx, cy, z, r, h, mat):
    return cone((cx, cy, z + h / 2), r, 0.0, h, mat, verts=8)


def tier(cx, cy, z0, w, d, h, roof_rise, label):
    """One timber storey: planked walls, corner posts, beams, windows, balcony, gabled roof."""
    parts = []
    parts.append(box((cx, cy, z0 + h / 2), (w, d, h), WOOD))
    # corner posts and horizontal beams (heavier timber)
    for sx in (-1, 1):
        for sy in (-1, 1):
            parts.append(box((cx + sx * w / 2, cy + sy * d / 2, z0 + h / 2), (0.34, 0.34, h + 0.15), WOOD_DARK))
    for zz in (z0 + 0.05, z0 + h * 0.55, z0 + h):
        parts.append(box((cx, cy, zz), (w + 0.28, d + 0.28, 0.2), WOOD_DARK))
    # vertical studs
    n = int(w / 1.1)
    for i in range(n):
        x = cx - w / 2 + (i + 0.5) * w / n
        parts.append(box((x, cy - d / 2 - 0.05, z0 + h / 2), (0.12, 0.12, h), WOOD_DARK))
        parts.append(box((x, cy + d / 2 + 0.05, z0 + h / 2), (0.12, 0.12, h), WOOD_DARK))
    # windows with warm glow
    for i in range(max(2, int(w / 2.6))):
        x = cx - w / 2 + (i + 0.5) * w / max(2, int(w / 2.6))
        parts.append(box((x, cy - d / 2 - 0.07, z0 + h * 0.62), (0.55, 0.06, 0.8), WINDOW))
    # overhanging balcony rail
    parts.append(box((cx, cy - d / 2 - 0.55, z0 + 0.5), (w * 0.8, 0.9, 0.12), WOOD_DARK))
    for i in range(int(w * 0.8 / 0.5)):
        parts.append(box((cx - w * 0.4 + i * 0.5 + 0.25, cy - d / 2 - 0.98, z0 + 1.0), (0.07, 0.07, 0.9), WOOD_DARK))
    parts += gable_roof(cx, cy, z0 + h + 0.1, w, d, roof_rise, 0.9, SHINGLE)
    return parts


# ---------- terrain ----------
def make_terrain():
    bpy.ops.mesh.primitive_grid_add(x_subdivisions=360, y_subdivisions=360, size=360, location=(0, 0, 0))
    g = bpy.context.active_object
    g.name = "ground"
    assign(g, GRASS)
    # large-scale shape by noise displacement (keeps a flat clearing at the castle, ridge behind)
    t = bpy.data.textures.new("n1", "CLOUDS")
    t.noise_scale = 60
    t.noise_depth = 4
    dm = g.modifiers.new("d1", "DISPLACE")
    dm.texture = t
    dm.strength = 14
    dm.mid_level = 0.45
    t2 = bpy.data.textures.new("n2", "CLOUDS")
    t2.noise_scale = 6
    t2.noise_depth = 3
    dm2 = g.modifiers.new("d2", "DISPLACE")
    dm2.texture = t2
    dm2.strength = 1.4
    dm2.mid_level = 0.5
    # ridge: raise ground behind the castle (negative Y is toward camera, positive Y is away)
    bm = bmesh.new()
    bm.from_mesh(g.data)
    for v in bm.verts:
        x, y = v.co.x, v.co.y
        ridge = max(0.0, (y - 22) / 80.0)
        v.co.z += 38 * ridge ** 1.7 + 6 * math.sin(x / 33.0) * ridge
        # castle plateau
        r = math.hypot(x, y + 8)
        flat = max(0.0, 1 - r / 46.0)
        v.co.z *= (1 - 0.92 * flat ** 0.5)
        # river on the left
        wd = abs(x + 78 + 18 * math.sin(y / 38.0))
        if wd < 13:
            v.co.z -= (13 - wd) * 0.5
    bm.to_mesh(g.data)
    bm.free()
    smooth(g)
    # rock overlay on steep faces: assign rock material to steep faces
    g.data.materials.append(ROCKM)
    g.data.materials.append(SNOW)
    for p in g.data.polygons:
        if abs(p.normal.z) < 0.78:
            p.material_index = 1
        zc = sum(g.data.vertices[i].co.z for i in p.vertices) / len(p.vertices)
        if zc > 26 and p.normal.z > 0.55:
            p.material_index = 2
    return g


ground = None
_BVH = {}


def height_at(ground, x, y):
    """Ray-cast against a BVH of the evaluated terrain, built once (re-evaluating the depsgraph per call is very slow)."""
    if "b" not in _BVH:
        from mathutils.bvhtree import BVHTree
        dg = bpy.context.evaluated_depsgraph_get()
        ev = ground.evaluated_get(dg)
        me = ev.to_mesh()
        _BVH["b"] = BVHTree.FromPolygons([v.co.copy() for v in me.vertices], [tuple(p.vertices) for p in me.polygons])
        ev.to_mesh_clear()
    hit = _BVH["b"].ray_cast(Vector((x, y, 200)), Vector((0, 0, -1)))
    return hit[0].z if hit and hit[0] else 0.0


# ---------- castle ----------
def valako(cx, cy, z):
    parts = []
    # rocky outcrop foundation: ring of boulders
    for i in range(46):
        a = rng.random() * math.tau
        r = 9 + rng.random() * 4
        s = 1.6 + rng.random() * 2.6
        bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=3, radius=s, location=(cx + math.cos(a) * r, cy + math.sin(a) * r * 0.75, z + s * 0.25))
        o = bpy.context.active_object
        o.scale = (1.2, 1.0, 0.7)
        o.rotation_euler = (rng.random(), rng.random(), rng.random() * 6)
        # roughen
        t = bpy.data.textures.new("rk", "CLOUDS")
        t.noise_scale = 0.9
        dm = o.modifiers.new("d", "DISPLACE")
        dm.texture = t
        dm.strength = s * 0.55
        assign(o, STONE)
        smooth(o)
        parts.append(o)
    # stone base platform with stepped courses
    for i, (w, d, h) in enumerate([(24, 19, 1.1), (21, 16.5, 1.1)]):
        parts.append(box((cx, cy, z + 0.55 + i * 1.1), (w, d, h), STONE))
    z0 = z + 2.2
    # stacked, narrowing storeys with gabled roofs, each leaning a little more
    specs = [(18, 13, 4.2, 3.2), (14.5, 11, 4.0, 3.0), (11, 8.5, 3.8, 3.0), (7.6, 6.4, 3.4, 2.8)]
    zz = z0
    lean_x = 0.0
    for i, (w, d, h, rise) in enumerate(specs):
        grp = tier(cx, cy, zz, w, d, h, rise, f"t{i}")
        if i < 3:  # side wings with perpendicular gables
            for sx in (-1, 1):
                wd, ww = d * 0.62, w * 0.42
                wing = tier(cx + sx * (w / 2 + ww / 2 - 0.4), cy + 0.4, zz, wd, ww, h * 0.78, rise * 0.7, f"w{i}")
                pivot_rotate(wing, (cx + sx * (w / 2 + ww / 2 - 0.4), cy + 0.4, zz), (0, 0, math.radians(90)))
        if i > 0:
            pivot_rotate(grp, (cx, cy, zz), (math.radians(1.2 * i), math.radians(-2.0 * i), math.radians(2.5 * i)))
        parts += grp
        zz += h + rise * 0.55
    # tall top tower with beacon
    parts.append(box((cx + 1.4, cy, zz + 2.2), (3.2, 3.2, 4.4), WOOD))
    parts += gable_roof(cx + 1.4, cy, zz + 4.5, 3.2, 3.2, 2.6, 0.7, SHINGLE, rows=8)
    parts.append(cone((cx + 1.4, cy, zz + 8.3), 0.2, 0, 1.4, BARK, 8))
    # palisade ring of pointed logs
    for i in range(112):
        a = i / 112 * math.tau
        if abs(math.sin(a - 0.4)) < 0.1 and math.cos(a - 0.4) < 0:
            continue  # gate gap
        x = cx + math.cos(a) * 15.5
        y = cy + math.sin(a) * 12.5
        h = 3.4 + rng.random() * 1.0
        zl = height_at(ground, x, y)
        c = cyl((x, y, zl + h / 2 - 0.2), 0.2, h, BARK, 8)
        t = cone((x, y, zl + h - 0.2 + 0.28), 0.2, 0.01, 0.6, BARK, 8)
        parts += [c, t]
    # watch posts with torches
    for a in (0.7, 2.3, 3.9, 5.3):
        x = cx + math.cos(a) * 15.8
        y = cy + math.sin(a) * 12.8
        zl = height_at(ground, x, y)
        cyl((x, y, zl + 2.8), 0.28, 5.6, WOOD_DARK, 8)
        cone((x, y, zl + 6.0), 0.22, 0.0, 1.0, FIRE, 8)
        bpy.ops.object.light_add(type="POINT", location=(x, y, zl + 6.2))
        L = bpy.context.active_object
        L.data.energy = 3500
        L.data.color = (1, 0.5, 0.18)
        L.data.shadow_soft_size = 0.5
    # blue banners on the front of the keep
    for i, x in enumerate((-4.2, 4.2)):
        box((cx + x, cy - 6.8, z0 + 3.0), (1.0, 0.05, 3.0), BANNER)
    # camp props: tents and crates near the gate
    for i in range(5):
        a = -0.3 + i * 0.35
        x = cx + math.cos(a) * 24
        y = cy - 14 + math.sin(a) * 6
        zl = height_at(ground, x, y)
        cone((x, y, zl + 1.4), 2.3, 0.05, 2.8, TENT, 4)
    return parts



def rubble(cx, cy, n=140):
    for i in range(n):
        a = rng.random() * math.tau
        r = 12 + rng.random() ** 0.7 * 34
        x, y = cx + math.cos(a) * r, cy + math.sin(a) * r * 0.8
        zl = height_at(ground, x, y)
        s = 0.12 + rng.random() ** 2 * 0.7
        bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=1, radius=s, location=(x, y, zl + s * 0.3))
        o = bpy.context.active_object
        o.scale = (1.2, 1.0, 0.7)
        o.rotation_euler = (rng.random(), rng.random(), rng.random() * 6)
        assign(o, STONE if i % 3 else ROCKM)


def campfire(x, y):
    zl = height_at(ground, x, y)
    for k in range(6):
        a = k / 6 * math.tau
        cyl((x + math.cos(a) * 0.55, y + math.sin(a) * 0.55, zl + 0.15), 0.11, 0.9, BARK, 6, rot=(math.radians(70) * math.cos(a), math.radians(70) * math.sin(a), 0))
    cone((x, y, zl + 0.7), 0.4, 0.0, 1.3, FIRE, 8)
    bpy.ops.object.light_add(type="POINT", location=(x, y, zl + 1.0))
    L = bpy.context.active_object
    L.data.energy = 900
    L.data.color = (1, 0.5, 0.16)
    L.data.shadow_soft_size = 0.4


def watchtower(x, y, fire=True):
    zl = height_at(ground, x, y)
    for sx in (-1, 1):
        for sy in (-1, 1):
            cyl((x + sx * 1.1, y + sy * 1.1, zl + 4.0), 0.16, 8.0, WOOD_DARK, 6, rot=(-sy * 0.06, sx * 0.06, 0))
    box((x, y, zl + 8.0), (3.2, 3.2, 0.25), WOOD_DARK)
    for sx in (-1, 1):
        box((x + sx * 1.5, y, zl + 8.7), (0.14, 3.2, 1.2), WOOD)
        box((x, y + sx * 1.5, zl + 8.7), (3.2, 0.14, 1.2), WOOD)
    pyramid_roof(x, y, zl + 9.3, 2.6, 1.8, SHINGLE)
    if fire:
        cone((x, y, zl + 8.6), 0.5, 0.0, 2.2, FIRE, 8)
        bpy.ops.object.light_add(type="POINT", location=(x, y, zl + 9.0))
        L = bpy.context.active_object
        L.data.energy = 6000
        L.data.color = (1, 0.5, 0.16)


def ruin(x, y, ang):
    zl = height_at(ground, x, y)
    for i in range(7):
        h = 1.2 + rng.random() * 3.2
        box((x + math.cos(ang) * i * 1.9, y + math.sin(ang) * i * 1.9, zl + h / 2), (1.8, 0.9, h), STONE, rot=(0, 0, ang + rng.random() * .2))
    cyl((x + 3, y + 5, zl + 2.5), 0.9, 5, STONE, 10)


def catapult(x, y, ang):
    zl = height_at(ground, x, y)
    parts = [box((x, y, zl + 0.5), (3.2, 1.6, 0.4), WOOD_DARK), cyl((x, y, zl + 1.6), 0.12, 2.8, WOOD, 6, rot=(0, math.radians(55), 0))]
    for sx in (-1, 1):
        parts.append(cyl((x + sx * 1.3, y - 0.9, zl + 0.5), 0.5, 0.15, WOOD, 12, rot=(math.radians(90), 0, 0)))
        parts.append(cyl((x + sx * 1.3, y + 0.9, zl + 0.5), 0.5, 0.15, WOOD, 12, rot=(math.radians(90), 0, 0)))
    pivot_rotate(parts, (x, y, zl), (0, 0, ang))


def props(cx, cy):
    for a, r in [(0.4, 38), (2.6, 42), (4.2, 36), (5.3, 44)]:
        campfire(cx + math.cos(a) * r, cy + math.sin(a) * r * 0.8)
    watchtower(cx - 44, cy + 6)
    watchtower(cx + 48, cy + 20)
    ruin(cx - 34, cy - 34, 0.4)
    ruin(cx + 30, cy + 40, 2.5)
    for a in (0.9, 3.3):
        catapult(cx + math.cos(a) * 30, cy + math.sin(a) * 24, a)
    rubble(cx, cy)


# ---------- trees ----------
def build_tree_variants():
    vs = []
    for k in range(6):
        parts = []
        h = 6 + rng.random() * 3
        trunk = cyl((0, 0, h * 0.4), 0.22, h * 0.8, BARK, 7)
        parts.append(trunk)
        if k < 4:  # pine: stacked jittered cones
            for j in range(9):
                r = (1.9 - (k % 2) * 0.3) * (1 - j / 9.5) + rng.random() * 0.25
                c = cone(((rng.random() - .5) * .25, (rng.random() - .5) * .25, h * 0.22 + j * h * 0.095), r, 0.04, h * 0.16, FOLIAGE if (j + k) % 3 else FOLIAGE2, 8)
                c.rotation_euler = ((rng.random() - .5) * .12, (rng.random() - .5) * .12, rng.random() * 6)
                parts.append(c)
        else:  # broadleaf: clumped icospheres
            for j in range(14):
                bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=2, radius=0.55 + rng.random() * 0.55,
                                                       location=((rng.random() - .5) * 2.6, (rng.random() - .5) * 2.6, h * 0.75 + rng.random() * 1.8))
                s = bpy.context.active_object
                assign(s, FOLIAGE2 if j % 2 else FOLIAGE)
                tn = bpy.data.textures.new("lf", "CLOUDS"); tn.noise_scale = 0.5
                dmm = s.modifiers.new("d", "DISPLACE"); dmm.texture = tn; dmm.strength = 1.1
                smooth(s)
                parts.append(s)
        bpy.ops.object.select_all(action="DESELECT")
        for p in parts:
            p.select_set(True)
        bpy.context.view_layer.objects.active = parts[0]
        bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)   # keep the whole tree above ground
        bpy.ops.object.join()
        o = bpy.context.active_object
        o.name = f"tree{k}"
        vs.append(o)
    # two autumn trees, used in a few patches
    for k in range(2):
        o = vs[4 + k].copy(); o.data = vs[4 + k].data.copy(); o.name = f"treeA{k}"
        sc.collection.objects.link(o)
        au = foliage(f"autumn{k}", (0.16, 0.035, 0.008, 1), (0.22, 0.09, 0.012, 1))
        for si, slot in enumerate(o.data.materials):
            if slot and slot.name.startswith("foliage"):
                o.data.materials[si] = au
        vs.append(o)
    return vs


def scatter_trees(variants, center, n=4200):
    coll = bpy.data.collections.new("trees")
    sc.collection.children.link(coll)
    placed = 0
    tries = 0
    while placed < n and tries < n * 12:
        tries += 1
        x = rng.uniform(-170, 170)
        y = rng.uniform(-110, 150)
        if math.hypot(x - center[0], y - center[1]) < 30:
            continue
        if abs(x + 78 + 18 * math.sin(y / 38.0)) < 16:
            continue
        # clump with noise: reject some to leave open meadows
        if math.sin(x / 19.0) * math.cos(y / 23.0) + rng.random() * 0.9 < -0.2:
            continue
        zl = height_at(ground, x, y)
        # skip steep ridge faces
        if y > 70 and rng.random() < 0.7:
            continue
        v = rng.choice(variants)
        o = v.copy()
        o.data = v.data
        o.location = (x, y, zl - 0.1)
        s = 0.5 + rng.random() * 0.55
        o.scale = (s, s, s * (0.9 + rng.random() * 0.4))
        o.rotation_euler = (0, 0, rng.random() * 6.28)
        coll.objects.link(o)
        placed += 1
    for v in variants:
        v.hide_render = True
        v.hide_viewport = True


# ---------- boulders and snow ----------
def scatter_rocks(n=160):
    for i in range(n):
        x = rng.uniform(-160, 160)
        y = rng.uniform(-100, 140)
        zl = height_at(ground, x, y)
        s = 0.5 + rng.random() ** 2 * 2.8
        bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=2, radius=s, location=(x, y, zl + s * 0.2))
        o = bpy.context.active_object
        o.scale = (1.0 + rng.random() * .6, 1.0 + rng.random() * .5, 0.6 + rng.random() * .3)
        o.rotation_euler = (rng.random(), rng.random(), rng.random() * 6)
        t = bpy.data.textures.new("rk2", "CLOUDS")
        t.noise_scale = 0.8
        dm = o.modifiers.new("d", "DISPLACE")
        dm.texture = t
        dm.strength = s * 0.5
        assign(o, ROCKM)
        smooth(o)


# ---------- water ----------
def make_water():
    bpy.ops.mesh.primitive_plane_add(size=520, location=(0, 0, -1.6))
    w = bpy.context.active_object
    m = bpy.data.materials.new("water")
    m.use_nodes = True
    b = m.node_tree.nodes["Principled BSDF"]
    b.inputs["Base Color"].default_value = (0.012, 0.055, 0.07, 1)
    b.inputs["Roughness"].default_value = 0.04
    b.inputs["Transmission Weight"].default_value = 0.6
    b.inputs["IOR"].default_value = 1.33
    nt = m.node_tree
    n = nt.nodes.new("ShaderNodeTexNoise")
    n.inputs["Scale"].default_value = 3.0
    n.inputs["Detail"].default_value = 8
    bp = nt.nodes.new("ShaderNodeBump")
    bp.inputs["Strength"].default_value = 0.05
    nt.links.new(n.outputs["Fac"], bp.inputs["Height"])
    nt.links.new(bp.outputs["Normal"], b.inputs["Normal"])
    assign(w, m)


# ---------- world, sun, camera ----------
def lighting_and_camera(target):
    w = bpy.data.worlds.new("w")
    sc.world = w
    w.use_nodes = True
    nt = w.node_tree
    bg = nt.nodes["Background"]
    sky = nt.nodes.new("ShaderNodeTexSky")
    try:
        sky.sky_type = "MULTIPLE_SCATTERING"
        sky.sun_elevation = math.radians(24)
        sky.sun_rotation = math.radians(210)
        sky.air_density = 1.2
        sky.dust_density = 3.0
        nt.links.new(sky.outputs["Color"], bg.inputs["Color"])
    except Exception:
        bg.inputs["Color"].default_value = (0.35, 0.42, 0.5, 1)
    bg.inputs["Strength"].default_value = 0.55
    # low warm sun, long shadows
    bpy.ops.object.light_add(type="SUN")
    s = bpy.context.active_object
    s.rotation_euler = (math.radians(66), 0, math.radians(35))
    s.data.energy = 4.2
    s.data.color = (1.0, 0.82, 0.62)
    s.data.angle = math.radians(1.2)
    # camera: elevated three-quarter view, like the in-game world map
    bpy.ops.object.camera_add(location=(target[0] + 34, target[1] - 98, target[2] + 50))
    c = bpy.context.active_object
    c.data.lens = 40
    d = Vector((target[0], target[1] + 14, target[2] + 4)) - c.location
    c.rotation_euler = d.to_track_quat("-Z", "Y").to_euler()
    sc.camera = c


if __name__ == "__main__":
    ground = make_terrain(); lap('terrain')
    CX, CY = 0, -8
    ZC = height_at(ground, CX, CY)
    make_water(); lap('water')
    castle_parts = valako(CX, CY, ZC); lap('castle')
    variants = build_tree_variants()
    scatter_trees(variants, (CX, CY)); lap('trees')
    scatter_rocks(); lap('rocks')
    props(CX, CY); lap('props')
    lighting_and_camera((CX, CY, ZC + 6))
    sc.render.filepath = OUT
    bpy.ops.render.render(write_still=True)
    print("done", OUT)
