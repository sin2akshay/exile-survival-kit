"""Palace and fortress builders (the timber keep lives in valako.py). All built around the origin on flat ground."""
import math
import bpy
import valako as V
from valako import box, cyl, cone, assign, smooth, tex_mat, solid, rng

BRICK = tex_mat("obj_brick", "brick_wall_02", 0.3, 1.2, tint=(0.62, 0.26, 0.16, 1), tint_mix=0.95)
SAND_STONE = tex_mat("obj_sandstone", "brick_wall_02", 0.18, 1.0, tint=(0.66, 0.46, 0.33, 1), tint_mix=0.95)
DARK = tex_mat("obj_darkstone", "rock_boulder_cracked", 0.3, 1.5, tint=(0.34, 0.34, 0.37, 1), tint_mix=0.95)
DARK2 = tex_mat("obj_darkstone2", "rock_face", 0.12, 1.5, tint=(0.3, 0.3, 0.33, 1), tint_mix=0.95)
ROOF_D = solid("roofd", (0.1, 0.1, 0.12, 1), 0.6)
DOME_M = tex_mat("obj_dome", "brick_wall_02", 0.5, 1.0, tint=(0.5, 0.13, 0.08, 1), tint_mix=0.95)
DARKWIN = solid("darkwin", (0.01, 0.01, 0.015, 1), 0.4)


def sphere(loc, r, mat, squash=1.0, seg=24):
    bpy.ops.mesh.primitive_uv_sphere_add(location=loc, radius=r, segments=seg, ring_count=seg // 2)
    o = bpy.context.active_object
    o.scale = (1, 1, squash)
    assign(o, mat)
    smooth(o)
    return o


def ribbed_dome(x, y, z, r, mat, ribs=14):
    out = [sphere((x, y, z), r, mat, 0.9)]
    for i in range(ribs):
        a = i / ribs * math.tau
        o = box((x + math.cos(a) * r * 0.5, y + math.sin(a) * r * 0.5, z + r * 0.55), (r * 1.0, 0.18, 0.18), SAND_STONE)
        o.rotation_euler = (0, 0, a)
        o.rotation_euler = (0, math.radians(-35), a)
        out.append(o)
    out.append(cone((x, y, z + r * 0.95), 0.25, 0.0, r * 0.7, SAND_STONE, 8))
    return out


def onion_tower(x, y, z, r, h):
    out = [cyl((x, y, z + h / 2), r, h, BRICK, 20)]
    for k in range(3):  # banded courses
        out.append(cyl((x, y, z + h * (0.25 + 0.25 * k)), r * 1.06, 0.35, SAND_STONE, 20))
    out.append(cyl((x, y, z + h + 0.3), r * 1.18, 0.6, SAND_STONE, 20))
    out += ribbed_dome(x, y, z + h + 1.0, r * 1.15, DOME_M, 10)
    for a in range(6):  # arched windows
        t = a / 6 * math.tau
        w = box((x + math.cos(t) * r * 0.98, y + math.sin(t) * r * 0.98, z + h * 0.62), (0.5, 0.5, 1.1), DARKWIN)
        w.rotation_euler = (0, 0, t)
    return out


def palace():
    parts = []
    parts.append(box((0, 0, 1.0), (26, 19, 2.0), SAND_STONE))                 # plinth
    parts.append(box((0, 0, 5.2), (21, 14, 6.4), BRICK))                      # hall
    parts.append(box((0, 0, 9.0), (15, 10, 1.2), SAND_STONE))                 # parapet band
    for sx in (-1, 1):
        for sy in (-1, 1):
            parts += onion_tower(sx * 10.6, sy * 7.4, 2.0, 2.2, 10.5)
    parts += [cyl((0, 0, 11.5), 4.6, 5.0, BRICK, 24)]                         # central drum
    parts += ribbed_dome(0, 0, 14.0, 5.4, DOME_M, 16)
    for sx in (-1, 1):                                                        # side domes
        parts += ribbed_dome(sx * 6.2, 0, 10.0, 3.0, DOME_M, 10)
    for i in range(5):                                                         # entrance arches + steps
        x = (i - 2) * 3.4
        parts.append(box((x, -7.15, 4.6), (1.6, 0.4, 3.4), DARKWIN))
        parts.append(box((x, -7.2, 6.5), (2.0, 0.5, 0.3), SAND_STONE))
    for s in range(5):
        parts.append(box((0, -8.2 - s * 0.6, 0.3 + (4 - s) * 0.4), (7.0, 0.7, 0.6), SAND_STONE))
    for i in range(14):                                                        # crenel blocks on the plinth edge
        parts.append(box((-13 + i * 2.0, -9.6, 2.35), (1.0, 0.6, 0.7), SAND_STONE))
    return parts


def crenellate_ring(x, y, z, r, n, mat):
    out = []
    for i in range(n):
        a = i / n * math.tau
        b = box((x + math.cos(a) * r, y + math.sin(a) * r, z), (0.9, 0.9, 1.0), mat)
        b.rotation_euler = (0, 0, a)
        out.append(b)
    return out


def round_tower(x, y, z, r, h, mat, roof=False):
    out = [cyl((x, y, z + h / 2), r, h, mat, 16), cyl((x, y, z + h + 0.15), r * 1.12, 0.5, DARK2, 16)]
    out += crenellate_ring(x, y, z + h + 0.9, r * 1.05, 10, mat)
    for a in range(4):
        t = a / 4 * math.tau + 0.4
        w = box((x + math.cos(t) * r * 0.98, y + math.sin(t) * r * 0.98, z + h * 0.6), (0.4, 0.4, 1.0), DARKWIN)
        w.rotation_euler = (0, 0, t)
        out.append(w)
    if roof:
        out.append(cone((x, y, z + h + 2.6), r * 1.25, 0.0, 3.6, ROOF_D, 16))
    return out


def fortress():
    parts = []
    parts.append(box((0, 0, 0.7), (30, 24, 1.4), DARK2))
    # curtain wall: arc of segments facing the camera
    for i in range(13):
        a = math.radians(200 + i * 11.5)
        x, y = math.cos(a) * 13, math.sin(a) * 10.5 + 1
        w = box((x, y, 4.2), (4.6, 1.4, 5.6), DARK)
        w.rotation_euler = (0, 0, a + math.pi / 2)
        parts.append(w)
        for k in range(3):
            c = box((x, y, 7.4), (1.0, 1.5, 1.0), DARK)
            c.rotation_euler = (0, 0, a + math.pi / 2)
            c.location.x += math.cos(a + math.pi / 2) * (k - 1) * 1.6
            c.location.y += math.sin(a + math.pi / 2) * (k - 1) * 1.6
            parts.append(c)
    for i, a in enumerate((196, 225, 255, 285, 315, 344)):
        r = math.radians(a)
        parts += round_tower(math.cos(r) * 13.4, math.sin(r) * 10.9 + 1, 1.2, 2.6, 10 + (i % 2) * 2, DARK, roof=(i % 3 == 0))
    # keep
    parts.append(box((0, 5, 7.5), (13, 9, 12), DARK))
    parts += crenellate_ring(0, 5, 14.2, 7.0, 16, DARK)
    for sx in (-1, 1):
        parts += round_tower(sx * 6.0, 5.0, 1.2, 2.2, 16, DARK, roof=True)
    for i in range(3):
        parts.append(box((-3 + i * 3, -0.1, 6), (0.7, 0.4, 1.5), DARKWIN))
    # courtyard fire
    parts.append(cone((0, -3, 2.6), 1.0, 0.0, 2.6, V.FIRE, 8))
    bpy.ops.object.light_add(type="POINT", location=(0, -3, 3.2))
    L = bpy.context.active_object
    L.data.energy = 5000
    L.data.color = (1, 0.5, 0.16)
    # banners
    for sx in (-1, 1):
        parts.append(box((sx * 3, 0.4, 9), (1.2, 0.08, 4), V.BANNER))
    return parts
