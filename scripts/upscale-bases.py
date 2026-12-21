"""Upscales freshly fetched base icons (47 px per inventory cell) 4x with Lanczos and a light sharpen,
so the item art stays crisp when shown large. Skips files that are already big. Run after fetch-base-icons.mjs."""
import glob
from PIL import Image, ImageFilter
for f in sorted(glob.glob("public/img/bases/*.png")):
    im = Image.open(f).convert("RGBA")
    if im.width >= 160 or im.height >= 160 and im.width >= 120:
        continue
    big = im.resize((im.width * 4, im.height * 4), Image.LANCZOS).filter(ImageFilter.UnsharpMask(radius=1.6, percent=70, threshold=2))
    big.save(f)
    print("upscaled", f, im.size, "->", big.size)
