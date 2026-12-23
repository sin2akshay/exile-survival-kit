"""Whole-map render: procedural Wraeclast-style terrain + the three castle styles instanced at each castle.
Usage: python fullmap.py <layout.json> <out.png> [width] [samples] [region x0 y0 x1 y1 as 0..1 fractions]
Also writes <out>.layout.json with every castle's pixel position (for the page overlay)."""
import sys, os, json, math, time
import numpy as np
import bpy
from mathutils import Vector
import valako as V            # materials, helpers, Valako (timber) builder; resets the scene on import
import styles as S

LAY = json.load(open(sys.argv[1]))
OUT = sys.argv[2]
WIDTH = int(sys.argv[3]) if len(sys.argv) > 3 else 1500
SAMPLES = int(sys.argv[4]) if len(sys.argv) > 4 else 4
REGION = [float(v) for v in sys.argv[5:9]] if len(sys.argv) >= 9 else None
WW, WH = LAY["world"]
rng = np.random.default_rng(5)
T0 = time.time()
def lap(s): print(f"[{time.time()-T0:6.1f}s] {s}", flush=True)

sc = bpy.context.scene
sc.render.resolution_x = WIDTH
ELEV = 50.0
# ---------- terrain fields (metres) ----------
STEP = 2.5
PADX, PADY = 170, 380
gx = np.arange(-PADX, WW + PADX + 1, STEP)
gy = np.arange(-PADY, WH + PADY + 1, STEP)
X, Y = np.meshgrid(gx, gy)


def vnoise(scale, seed):
    r = np.random.default_rng(seed)
    n = int(max(WW, WH) * 1.6 / scale) + 4
    lat = r.random((n, n))
    u = (X + PADX) / scale; v = (Y + PADY) / scale
    iu, iv = u.astype(int), v.astype(int)
    fu, fv = u - iu, v - iv
    fu = fu * fu * (3 - 2 * fu); fv = fv * fv * (3 - 2 * fv)
    a = lat[iv, iu]; b = lat[iv, iu + 1]; c = lat[iv + 1, iu]; d = lat[iv + 1, iu + 1]
    return a * (1 - fu) * (1 - fv) + b * fu * (1 - fv) + c * (1 - fu) * fv + d * fu * fv


def fbm(scale, seed, octs=4):
    s, amp, tot, norm = 0, 1.0, 0, 0
    for o in range(octs):
        s += vnoise(scale / (2 ** o), seed + o) * amp; norm += amp; amp *= 0.5
    return s / norm


def smoothstep(a, b, x):
    t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)


pos = {int(k): v for k, v in LAY["pos"].items()}
# keep land around castles (no lakes / mountains under them)
near = np.zeros_like(X)
for k, (cx, cy) in pos.items():
    d = np.hypot(X - cx, Y - cy)
    near = np.maximum(near, 1 - smoothstep(22, 52, d))

# Land like the game's atlas: broad massifs of overlapping peaks, teal lakes with sandy shores, clear dark-green ground.
# castle clearings get a ragged edge so lakes and rock don't form neat circles around them
wob = 16 * (fbm(34, 71, 3) - 0.5)
near = np.zeros_like(X)
for k, (cx, cy) in pos.items():
    d = np.hypot(X - cx, Y - cy)
    near = np.maximum(near, 1 - smoothstep(20, 46, d + wob * 2))

lake = fbm(230, 11, 3) + 0.10 * (fbm(48, 12, 3) - 0.5)
lake_m = smoothstep(0.40, 0.32, lake) * (1 - near)
ridge = 1 - np.abs(2 * fbm(330, 31, 3) - 1)          # long ridgelines carry the massifs
massif = smoothstep(0.785, 0.94, ridge + 0.14 * (fbm(60, 33, 3) - 0.5)) * smoothstep(0.40, 0.55, fbm(260, 23, 3)) * (1 - near) * (1 - lake_m)
# many overlapping peaks inside the massif mask
peaks = np.zeros_like(X)
prng_m = np.random.default_rng(91)
facet = fbm(11, 17, 3) - 0.5
crag = 1 - np.abs(2 * fbm(9, 19, 3) - 1)
for gx_ in np.arange(-PADX, WW + PADX, 30.0):
    for gy_ in np.arange(-PADY, WH + PADY, 30.0):
        px_, py_ = gx_ + prng_m.uniform(-11, 11), gy_ + prng_m.uniform(-11, 11)
        i = min(max(int(round((px_ + PADX) / STEP)), 0), X.shape[1] - 1); j = min(max(int(round((py_ + PADY) / STEP)), 0), X.shape[0] - 1)
        m_ = massif[j, i]
        if m_ < 0.25:
            continue
        r_ = prng_m.uniform(34, 62) * (0.6 + 0.4 * m_); h_ = prng_m.uniform(26, 52) * (0.45 + 0.55 * m_)
        i0, i1 = max(0, i - int(r_ * 1.5 / STEP)), min(X.shape[1], i + int(r_ * 1.5 / STEP) + 1)
        j0, j1 = max(0, j - int(r_ * 1.5 / STEP)), min(X.shape[0], j + int(r_ * 1.5 / STEP) + 1)
        sx = X[j0:j1, i0:i1] - px_; sy = Y[j0:j1, i0:i1] - py_
        ang = np.arctan2(sy, sx); arms = prng_m.integers(4, 7); ph = prng_m.uniform(0, 6.28)
        d_ = np.hypot(sx, sy) * (1 + 0.55 * np.abs(np.sin(ang * arms / 2 + ph)) + 0.45 * facet[j0:j1, i0:i1])   # spurs and gullies
        peaks[j0:j1, i0:i1] = np.maximum(peaks[j0:j1, i0:i1], h_ * np.clip(1 - d_ / r_, 0, 1) ** 1.05)
mount_m = np.clip(peaks / 9.0, 0, 1) * (1 - near * 0.98)
dune_m = smoothstep(0.60, 0.68, fbm(260, 41, 3)) * (1 - lake_m) * (1 - mount_m)
forest_m = smoothstep(0.44, 0.54, fbm(62, 53, 4)) * (1 - dune_m) * (1 - mount_m)
Z = 6 * (fbm(150, 3, 4) - 0.5) + 2.0 * (fbm(18, 7, 3) - 0.5)
Z += dune_m * (1.0 * np.sin(X / 6.0 + 4 * fbm(40, 9, 2)) * np.sin(Y / 9.0) + 1.0)
Z += (peaks + mount_m * (5.0 * (crag - 0.6))) * (1 - near * 0.98)
Z -= lake_m * 10
# flatten plateaus under castles
for k, (cx, cy) in pos.items():
    d = np.hypot(X - cx, Y - cy)
    m = d < 34
    if not m.any():
        continue
    h0 = float(Z[(d < 10)].mean())
    w = 1 - smoothstep(9, 34, d)
    Z = np.where(m, Z * (1 - w) + h0 * w, Z)
lap("fields")

# ---------- terrain mesh ----------
ny, nx = Z.shape
verts = np.stack([X.ravel(), Y.ravel(), Z.ravel()], 1)
idx = np.arange(nx * ny).reshape(ny, nx)
faces = np.stack([idx[:-1, :-1].ravel(), idx[:-1, 1:].ravel(), idx[1:, 1:].ravel(), idx[1:, :-1].ravel()], 1)
me = bpy.data.meshes.new("terrain")
me.from_pydata(verts.tolist(), [], faces.tolist())
me.update()
wn = 0.02 * (fbm(26, 77, 3) - 0.5)
shore_band = smoothstep(0.425 + wn, 0.395 + wn, lake) * (1 - smoothstep(0.1, 0.35, near)) * (1 - mount_m)
dune_only = dune_m * (1 - mount_m)
sand = np.maximum(dune_m * (1 - mount_m), shore_band)
slope = np.hypot(*np.gradient(Z, STEP))
rockw = np.clip(mount_m * 1.6 - 0.15 + smoothstep(0.7, 1.4, slope), 0, 1)
# pale faces: high ground and crests, broken into streaks
snow = np.clip(smoothstep(14, 36, peaks) * smoothstep(0.36, 0.68, fbm(16, 61, 3)) * 0.85 + smoothstep(30, 46, peaks) * 0.4, 0, 1) * mount_m
shore = smoothstep(-1.5, 0.6, Z)
cw = np.stack([sand, 1 - sand, rockw, snow], 1 if False else -1).reshape(-1, 4)
attr = me.color_attributes.new("cw", "FLOAT_COLOR", "POINT")
attr.data.foreach_set("color", cw.ravel().astype(np.float32))
ground = bpy.data.objects.new("ground", me)
sc.collection.objects.link(ground)
flat_ = (rockw.ravel()[faces[:, 0]] > 0.55)
for p, fl_ in zip(me.polygons, flat_):
    p.use_smooth = not bool(fl_)
V.ground = ground
mt = bpy.data.materials.new("terrain")
mt.use_nodes = True
nt = mt.node_tree
bsdf = nt.nodes["Principled BSDF"]
coord = nt.nodes.new("ShaderNodeTexCoord")
mapn = nt.nodes.new("ShaderNodeMapping"); mapn.inputs["Scale"].default_value = (0.05, 0.05, 0.05)
nt.links.new(coord.outputs["Object"], mapn.inputs["Vector"])


def timg(base, kind, cs):
    n = nt.nodes.new("ShaderNodeTexImage")
    n.image = bpy.data.images.load(os.path.join(V.TEX, f"{base}_{kind}.jpg"))
    n.image.colorspace_settings.name = cs
    n.projection = "BOX"; n.projection_blend = 0.3
    nt.links.new(mapn.outputs["Vector"], n.inputs["Vector"])
    return n


def tinted(node, col, f=1.0):
    m = nt.nodes.new("ShaderNodeMixRGB"); m.blend_type = "MULTIPLY"; m.inputs["Fac"].default_value = f
    m.inputs["Color2"].default_value = col
    nt.links.new(node.outputs["Color"], m.inputs["Color1"]); return m


sandc = tinted(timg("coast_sand_rocks_02", "diff", "sRGB"), (1.0, 0.95, 0.74, 1))
grassc = tinted(timg("forest_ground_04", "diff", "sRGB"), (0.075, 0.23, 0.11, 1))
_rt = timg("rock_face", "diff", "sRGB")
_gr = nt.nodes.new("ShaderNodeHueSaturation"); _gr.inputs["Saturation"].default_value = 0.0; _gr.inputs["Value"].default_value = 1.1
nt.links.new(_rt.outputs["Color"], _gr.inputs["Color"])
rockc = tinted(_gr, (0.36, 0.52, 0.84, 1))
attrn = nt.nodes.new("ShaderNodeVertexColor"); attrn.layer_name = "cw"
sep = nt.nodes.new("ShaderNodeSeparateColor"); nt.links.new(attrn.outputs["Color"], sep.inputs["Color"])


def mixc(a, b, fac):
    m = nt.nodes.new("ShaderNodeMixRGB")
    nt.links.new(fac, m.inputs["Fac"]); nt.links.new(a, m.inputs["Color1"]); nt.links.new(b, m.inputs["Color2"]); return m.outputs["Color"]


c1 = mixc(grassc.outputs["Color"], sandc.outputs["Color"], sep.outputs[0])
c2 = mixc(c1, rockc.outputs["Color"], sep.outputs[2])
snowc = nt.nodes.new("ShaderNodeRGB"); snowc.outputs[0].default_value = (0.34, 0.45, 0.66, 1)
c3 = mixc(c2, snowc.outputs[0], attrn.outputs["Alpha"])
nz = nt.nodes.new("ShaderNodeTexNoise"); nz.inputs["Scale"].default_value = 0.012; nz.inputs["Detail"].default_value = 4
nt.links.new(coord.outputs["Object"], nz.inputs["Vector"])
var = nt.nodes.new("ShaderNodeMixRGB"); var.blend_type = "MULTIPLY"; var.inputs["Fac"].default_value = 0.8
cr = nt.nodes.new("ShaderNodeValToRGB"); cr.color_ramp.elements[0].color = (0.62, 0.74, 0.7, 1); cr.color_ramp.elements[1].color = (1.25, 1.2, 0.95, 1)
nt.links.new(nz.outputs["Fac"], cr.inputs["Fac"])
nt.links.new(c3, var.inputs["Color1"]); nt.links.new(cr.outputs["Color"], var.inputs["Color2"])
nt.links.new(var.outputs["Color"], bsdf.inputs["Base Color"])
bsdf.inputs["Roughness"].default_value = 0.92
ground.data.materials.append(mt)
lap("terrain mesh")


def hz(x, y):
    i = min(max(int(round((x + PADX) / STEP)), 0), nx - 1); j = min(max(int(round((y + PADY) / STEP)), 0), ny - 1)
    return float(Z[j, i])


def region(x, y):
    i = min(max(int(round((x + PADX) / STEP)), 0), nx - 1); j = min(max(int(round((y + PADY) / STEP)), 0), ny - 1)
    return dict(sand=float(dune_only[j, i]), mount=float(mount_m[j, i]), forest=float(forest_m[j, i]), lake=float(lake_m[j, i]))


# water
bpy.ops.mesh.primitive_plane_add(size=1, location=(WW / 2, WH / 2, -4.6))
w = bpy.context.active_object; w.scale = (WW + 2 * PADX, WH + 2 * PADY, 1)
_before = set(sc.objects)
V.make_water(); wm = bpy.data.materials["water"]; w.data.materials.clear(); w.data.materials.append(wm)
for o_ in [o for o in sc.objects if o not in _before]:
    bpy.data.objects.remove(o_)          # the helper also adds a second, higher plane; keep only ours
_wb = wm.node_tree.nodes["Principled BSDF"]   # deep teal, soft
_wb.inputs["Base Color"].default_value = (0.006, 0.085, 0.085, 1); _wb.inputs["Roughness"].default_value = 0.22; _wb.inputs["Transmission Weight"].default_value = 0.15
bpy.data.objects.remove(bpy.context.scene.objects[-1]) if False else None
_st = 2
_wz = Z[::_st, ::_st]; _wx = X[::_st, ::_st]; _wy = Y[::_st, ::_st]
_h, _wd = _wz.shape
_wi = np.arange(_h * _wd).reshape(_h, _wd)
_wme = bpy.data.meshes.new("water2")
_wme.from_pydata(np.stack([_wx.ravel(), _wy.ravel(), np.full(_h * _wd, -4.6)], 1).tolist(), [],
                 np.stack([_wi[:-1, :-1].ravel(), _wi[:-1, 1:].ravel(), _wi[1:, 1:].ravel(), _wi[1:, :-1].ravel()], 1).tolist())
_depth = smoothstep(0.0, 4.5, -4.6 - _wz)[..., None]
_col = np.array([0.035, 0.17, 0.15]) * (1 - _depth) + np.array([0.003, 0.050, 0.065]) * _depth
_col = _col * (0.8 + 0.4 * fbm(45, 88, 3)[::_st, ::_st])[..., None]
_ca = _wme.color_attributes.new("wc", "FLOAT_COLOR", "POINT")
_ca.data.foreach_set("color", np.concatenate([_col, np.ones((_h, _wd, 1))], -1).ravel().astype(np.float32))
_vc = wm.node_tree.nodes.new("ShaderNodeVertexColor"); _vc.layer_name = "wc"
wm.node_tree.links.new(_vc.outputs["Color"], _wb.inputs["Base Color"])
_wb.inputs["Transmission Weight"].default_value = 0.0; _wb.inputs["Roughness"].default_value = 0.3
_wme.materials.append(wm)
sc.collection.objects.link(bpy.data.objects.new("water2", _wme))
bpy.data.objects.remove(w)
lap("water")

# ---------- castle masters ----------
V.ground = None
masters = {}


def finish_master(name, parts):
    # remove build-time lights, join into one mesh, hide
    meshes = [o for o in parts if o.type == "MESH"]
    for o in list(sc.objects):
        if o.type == "LIGHT":
            bpy.data.objects.remove(o)
    bpy.ops.object.select_all(action="DESELECT")
    for o in meshes:
        o.select_set(True)
    bpy.context.view_layer.objects.active = meshes[0]
    # bake every part's own placement into its mesh first, so the joined model sits at the origin unrotated
    # (otherwise the first part's rotation and scale leak onto the whole castle and it renders leaning and thin)
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
    bpy.ops.object.join()
    m = bpy.context.active_object
    m.name = f"master_{name}"
    return m


# flat build ground for height lookups inside builders
bpy.ops.mesh.primitive_plane_add(size=400, location=(0, 0, 0))
flat = bpy.context.active_object
V.ground = flat; V._BVH.clear()
for vi in range(3):
    masters[f"palace{vi}"] = finish_master(f"palace{vi}", S.palace(vi))
    masters[f"fortress{vi}"] = finish_master(f"fortress{vi}", S.fortress(vi))
lap("palace+fortress variants")
for vi in range(3):
    masters[f"timber{vi}"] = finish_master(f"timber{vi}", S.manor(vi))
lap("timber variants")
bpy.data.objects.remove(flat)
for m in masters.values():
    m.hide_render = True; m.hide_viewport = True

# ---------- CUTOUTS=1: render every castle model alone on a transparent background ----------
if os.environ.get("CUTOUTS"):
    keep = set(masters.values())
    for o in list(sc.objects):
        if o not in keep and o.type != "CAMERA":
            o.hide_render = True
    outdir = os.environ.get("CUTDIR", "/tmp/cut"); os.makedirs(outdir, exist_ok=True)
    OS = float(os.environ.get("CUTOS", "84")); RES = int(os.environ.get("CUTRES", "720"))
    CS = 1.4   # model scale used for the cut-outs; the page scales relative to this
    w = bpy.data.worlds.new("wc"); sc.world = w; w.use_nodes = True
    bg = w.node_tree.nodes["Background"]
    bg.inputs["Color"].default_value = (0.36, 0.48, 0.66, 1); bg.inputs["Strength"].default_value = float(os.environ.get("SKY", "0.6"))
    bpy.ops.object.light_add(type="SUN"); sun = bpy.context.active_object
    sun.rotation_euler = (math.radians(40), 0, math.radians(35)); sun.data.energy = float(os.environ.get("SUN", "1.9"))
    sun.data.color = (1.0, 0.94, 0.84); sun.data.angle = math.radians(14)
    V.sc.view_settings.exposure = float(os.environ.get("EXPO", "-0.4"))
    bpy.ops.mesh.primitive_plane_add(size=400, location=(0, 0, 0)); catcher = bpy.context.active_object
    catcher.is_shadow_catcher = True
    bpy.ops.object.camera_add(); cam = bpy.context.active_object
    cam.data.type = "ORTHO"; cam.rotation_euler = (math.radians(90 - ELEV), 0, 0)
    ctr = Vector((0, 0, 9)); back = Vector((0, -math.cos(math.radians(ELEV)), math.sin(math.radians(ELEV))))
    cam.location = ctr + back * 900; cam.data.ortho_scale = OS; cam.data.clip_end = 3000; sc.camera = cam
    sc.render.resolution_x = RES; sc.render.resolution_y = RES
    sc.render.film_transparent = True
    sc.cycles.samples = int(os.environ.get("CUTSPP", "96")); sc.cycles.use_denoising = True
    sc.render.image_settings.file_format = "PNG"; sc.render.image_settings.color_mode = "RGBA"
    # brazier bowls and their light; the flames themselves are drawn by the page (see make-flame.py)
    fires = [(-20.0, -12.0, 1.0), (20.0, -12.0, 1.0), (-21.0, 9.0, 0.85), (21.0, 9.0, 0.85)]
    for ax, ay, sz in fires:
        bpy.ops.mesh.primitive_cylinder_add(vertices=12, radius=1.7 * sz, depth=1.6, location=(ax, ay, 0.8))
        bpy.context.active_object.data.materials.append(V.solid("brazier", (0.06, 0.05, 0.045, 1), 0.9))
        bpy.ops.object.light_add(type="POINT", location=(ax, ay, 3.2)); L = bpy.context.active_object
        L.data.energy = 1400; L.data.color = (1, 0.5, 0.16); L.data.shadow_soft_size = 0.6
    bpy.ops.object.light_add(type="POINT", location=(0, -10, 14)); cl = bpy.context.active_object
    cl.data.energy = float(os.environ.get("CASTLIGHT", "5000")); cl.data.color = (1, 0.55, 0.22); cl.data.shadow_soft_size = 9
    bpy.ops.object.light_add(type="SUN"); fill = bpy.context.active_object   # warm fill from the front, so the dark timber reads
    fill.rotation_euler = (math.radians(55), 0, math.radians(-15)); fill.data.energy = 1.6; fill.data.color = (1.0, 0.82, 0.6); fill.data.angle = math.radians(20)
    names = os.environ.get("CUTONLY", "").split(",") if os.environ.get("CUTONLY") else list(masters)
    oss = {}
    for nme in names:
        m = masters[nme]
        cam.data.ortho_scale = oss[nme] = OS
        fill.hide_render = not nme.startswith("timber")
        m.hide_render = False; m.hide_viewport = False
        m.location = (0, 0, 0); m.rotation_euler = (0, 0, 0); m.scale = (CS, CS, CS)
        sc.render.filepath = f"{outdir}/{nme}.png"
        bpy.ops.render.render(write_still=True); lap(f"cutout {nme}")
        m.hide_render = True; m.hide_viewport = True
    fl = {n: [[x, y, 1.8, s] for x, y, s in fires] + ([[0.0, -3.0, 1.6, 1.3]] if n.startswith("fortress") else []) for n in names}   # x, y, z, size (world metres)
    json.dump({"fires": fl, "os": OS, "oss": oss, "res": RES, "cs": CS, "elev": ELEV}, open(f"{outdir}/cutouts.json", "w"))
    lap("cutouts done"); sys.exit(0)

def build_prop(fn, *a):
    before = set(sc.objects)
    fn(*a)
    return [o for o in sc.objects if o not in before and o.type == "MESH"]


def camp():
    V.campfire(0, 0)
    for i in range(3):
        a = i * 2.1 + 0.4
        V.cone((math.cos(a) * 4.5, math.sin(a) * 4.5, 1.3), 2.0, 0.05, 2.6, V.TENT, 4)
    for i in range(4):
        V.box((3 + i * 0.9, -3 + (i % 2) * 0.8, 0.5), (0.9, 0.9, 0.9), V.WOOD_DARK)


bpy.ops.mesh.primitive_plane_add(size=300, location=(0, 0, 0))
flat = bpy.context.active_object
V.ground = flat; V._BVH.clear()
pm = {}
pm["camp"] = finish_master("camp", build_prop(camp))
pm["tower"] = finish_master("tower", build_prop(V.watchtower, 0, 0))
pm["ruin"] = finish_master("ruin", build_prop(V.ruin, 0, 0, 0.3))
pm["siege"] = finish_master("siege", build_prop(V.catapult, 0, 0, 0.4))
bpy.data.objects.remove(flat)
for m in pm.values():
    m.hide_render = True; m.hide_viewport = True
lap("prop masters")

# ---------- place castles ----------
STYLE_BY = {}
placed = {}
for k, (cx, cy) in pos.items():
    r = region(cx, cy)
    near_m = max(region(cx + dx, cy + dy)["mount"] for dx in (-45, 0, 45) for dy in (-45, 0, 45))
    st = "palace" if r["sand"] > 0.7 else ("timber" if near_m > 0.5 else "fortress")
    if k == 18:
        st = "timber"
    if os.environ.get("STYLES"):
        st = json.load(open(os.environ["STYLES"]))["castles"].get(str(k), [0, 0, st])[2]
    STYLE_BY[k] = st
    mk = f"{st}{(k * 7) % 3}"
    o = masters[mk].copy(); o.data = masters[mk].data
    o.hide_render = False; o.hide_viewport = False
    sc.collection.objects.link(o)
    z = hz(cx, cy)
    o.location = (cx, cy, z)
    o.rotation_euler = (0, 0, math.radians((k * 37) % 40 - 20) if st != "timber" else math.radians(((k * 29) % 30) - 15))
    nn = min(math.hypot(cx - qx, cy - qy) for j, (qx, qy) in pos.items() if j != k)
    s = 1.34 + ((k * 13) % 7) * 0.035
    if any(abs(cx - qx) < 60 and abs(cy - qy) < 70 for j, (qx, qy) in pos.items() if j != k):
        s *= 0.82
    o.scale = (-s if k % 2 else s, s, s)
    if os.environ.get("NOCASTLES"):
        o.hide_render = True   # the page draws the castles as sprites over this terrain
    placed[k] = (cx, cy, z)
    bpy.ops.object.light_add(type="POINT", location=(cx, cy - 10, z + 14))
    L = bpy.context.active_object; L.data.energy = float(os.environ.get('CASTLIGHT', '5000')); L.data.color = (1, 0.55, 0.22); L.data.shadow_soft_size = 9
# props around every castle
prng = np.random.default_rng(77)
for k, (cx, cy, z) in placed.items():
    kinds = ["camp"] + (["tower"] if k % 2 == 0 else []) + (["ruin"] if k % 3 == 0 else []) + (["siege"] if k % 5 == 0 else [])
    for kind in kinds:
        a = prng.uniform(0, 6.28); r = prng.uniform(30, 46)
        x, y = cx + math.cos(a) * r, cy + math.sin(a) * r * 0.9
        if region(x, y)["lake"] > 0.2 or any(math.hypot(x - qx, y - qy) < 22 for j, (qx, qy, _) in placed.items() if j != k):
            continue
        o = pm[kind].copy(); o.data = pm[kind].data; o.hide_render = False; o.hide_viewport = False
        sc.collection.objects.link(o); o.location = (x, y, hz(x, y)); o.rotation_euler = (0, 0, prng.uniform(0, 6.28))
        sz = prng.uniform(1.0, 1.35); o.scale = (sz, sz, sz)
        if kind in ("camp", "tower"):
            bpy.ops.object.light_add(type="POINT", location=(x, y, hz(x, y) + (9.5 if kind == "tower" else 1.5)))
            L = bpy.context.active_object; L.data.energy = 7000 if kind == "tower" else 1800; L.data.color = (1, 0.5, 0.16); L.data.shadow_soft_size = 0.6
lap("castles placed")

# ---------- trees, rocks, props ----------
variants = V.build_tree_variants()
for v in variants:
    v.hide_render = True
coll = bpy.data.collections.new("trees"); sc.collection.children.link(coll)
n_trees = 0
dens = forest_m * (1 - near) * (1 - lake_m) * (1 - snow) * (1 - sand * 0.9) * (1 - rockw * 0.9) + 0.03 * (1 - near) * (1 - lake_m)
target = int(WW * WH / 17.0 * 0.85)
pts = rng.random((target * 2, 2)) * [WW + 2 * PADX - 20, WH + 2 * PADY - 20] - [PADX - 10, PADY - 10]
autumn = smoothstep(0.62, 0.68, fbm(90, 83, 3))
tree_greens = [v for v in variants if not v.name.startswith("treeA")]
tree_autumn = [v for v in variants if v.name.startswith("treeA")]
for x, y in pts:
    i = min(max(int(round((x + PADX) / STEP)), 0), nx - 1); j = min(max(int(round((y + PADY) / STEP)), 0), ny - 1)
    if rng.random() > dens[j, i] * 1.6:
        continue
    pick_ = tree_autumn if (autumn[j, i] > 0.5 and rng.random() < 0.55) else tree_greens
    o = pick_[int(rng.integers(0, len(pick_)))].copy()
    o.hide_render = False; o.location = (x, y, Z[j, i] - 0.1)
    sc_ = 0.8 + rng.random() * 0.9
    o.scale = (sc_, sc_, sc_ * (0.9 + rng.random() * 0.4)); o.rotation_euler = (0, 0, rng.random() * 6.28)
    coll.objects.link(o); n_trees += 1
for v in variants:
    v.hide_viewport = True
lap(f"trees {n_trees}")

# ---------- lighting and camera ----------
w = bpy.data.worlds.new("w"); sc.world = w; w.use_nodes = True
bg = w.node_tree.nodes["Background"]
bg.inputs["Color"].default_value = (0.36, 0.48, 0.66, 1); bg.inputs["Strength"].default_value = float(os.environ.get("SKY", "0.6"))
bpy.ops.object.light_add(type="SUN"); sun = bpy.context.active_object
sun.rotation_euler = (math.radians(40), 0, math.radians(35)); sun.data.energy = float(os.environ.get("SUN", "1.9"))
sun.data.color = (1.0, 0.94, 0.84); sun.data.angle = math.radians(14)      # big sun: soft, short shadows
V.sc.view_settings.exposure = float(os.environ.get("EXPO", "-0.4"))

bpy.ops.object.camera_add()
cam = bpy.context.active_object
cam.data.type = "ORTHO"
cam.rotation_euler = (math.radians(90 - ELEV), 0, 0)
ctr = Vector((WW / 2, WH / 2, 6))
back = Vector((0, -1, 0)).rotated(cam.rotation_euler) if False else Vector((0, -math.cos(math.radians(ELEV)), math.sin(math.radians(ELEV))))
cam.location = ctr + back * 900
cam.data.ortho_scale = WW + 40
cam.data.clip_end = 3000
sc.camera = cam
visible_h = (WH * math.sin(math.radians(ELEV)) + 70 * math.cos(math.radians(ELEV)))
aspect = (WW + 40) / visible_h
sc.render.resolution_y = int(WIDTH * 112 / 200)   # page view box is 200 x 112
sc.cycles.samples = SAMPLES
sc.cycles.use_denoising = True
if REGION:
    sc.render.use_border = True; sc.render.use_crop_to_border = True
    sc.render.border_min_x, sc.render.border_min_y, sc.render.border_max_x, sc.render.border_max_y = REGION

# pixel positions for the page overlay
bpy.context.view_layer.update()
from bpy_extras.object_utils import world_to_camera_view
pix = {}
for k, (cx, cy, z) in placed.items():
    c = world_to_camera_view(sc, cam, Vector((cx, cy, z + 4)))
    pix[k] = [round(c.x, 5), round(1 - c.y, 5), STYLE_BY[k]]
json.dump({"res": [sc.render.resolution_x, sc.render.resolution_y], "castles": pix}, open(OUT + ".layout.json", "w"))
lap("setup done, rendering")
if os.environ.get("QUAD"):
    stem = OUT[:-4]
    for r in range(2):
        for c in range(2):
            sc.render.use_border = True; sc.render.use_crop_to_border = True
            sc.render.border_min_x, sc.render.border_max_x = c / 2, (c + 1) / 2
            sc.render.border_min_y, sc.render.border_max_y = 1 - (r + 1) / 2, 1 - r / 2
            sc.render.filepath = f"{stem}_{r}{c}.png"
            bpy.ops.render.render(write_still=True); lap(f"quarter {r}{c} saved")
else:
    sc.render.filepath = OUT
    bpy.ops.render.render(write_still=True)
lap("done")
