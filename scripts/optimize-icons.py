"""Keeps the icons small. Run after fetching or syncing icons; files already done are left alone.

- Base item art (public/img/bases): the trade CDN gives 47 px per inventory cell. Small files are upscaled 4x
  (Lanczos and a light sharpen), capped at 430 px tall (twice the largest size the site shows) and saved as WebP.
- Currency icons (public/img/currency): reduced to a 256-colour palette with pngquant, same file names.
  A file that would lose visible detail (below quality 80) is kept as it is.

Needs Pillow and pngquant."""
import glob, os, shutil, subprocess, sys
from PIL import Image, ImageFilter

MAX_HEIGHT = 430

for f in sorted(glob.glob("public/img/bases/*.png")):
    im = Image.open(f).convert("RGBA")
    if not (im.width >= 160 or im.height >= 160 and im.width >= 120):
        im = im.resize((im.width * 4, im.height * 4), Image.LANCZOS).filter(ImageFilter.UnsharpMask(radius=1.6, percent=70, threshold=2))
    if im.height > MAX_HEIGHT:
        im = im.resize((round(im.width * MAX_HEIGHT / im.height), MAX_HEIGHT), Image.LANCZOS)
    out = f[:-4] + ".webp"
    im.save(out, "WEBP", quality=90, method=6)
    os.remove(f)
    print("saved", out, im.size)

if not shutil.which("pngquant"):
    sys.exit("pngquant is not installed: currency icons not compressed")
done = 0
for f in sorted(glob.glob("public/img/currency/*.png")):
    with Image.open(f) as im:
        if im.mode == "P":
            continue
    # 98/99: pngquant refused (quality floor) or the result was not smaller; either way the file stays
    r = subprocess.run(["pngquant", "--quality=80-100", "--speed=1", "--strip", "--skip-if-larger", "--force", "--ext", ".png", f])
    if r.returncode not in (0, 98, 99):
        sys.exit(f"pngquant failed on {f}")
    done += r.returncode == 0
print("compressed", done, "currency icons")
