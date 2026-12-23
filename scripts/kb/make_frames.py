#!/usr/bin/env python3
"""Draws the card frames and the marble ground on the Factions page: our own artwork in the spirit of the game's windows.
A 9-slice SVG (CSS border-image): fixed 40px corners with thorned ornaments, plain stretchable edges."""
import pathlib
import numpy as np
from PIL import Image
OUT = pathlib.Path(__file__).resolve().parents[2] / "public/img/frames"
S, C = 120, 40

def corner(m, hi, lo):
    """Ornament for the top-left corner; the other three are mirror images."""
    return f'''
    <path fill="url(#m)" stroke="#050404" stroke-width="1" d="M2 2 H22 Q19 6 24 7 L39 8.5 Q30 10 27 12 Q22 9 18 12 Q14 14 12 18 Q9 22 12 27 Q10 30 8.5 39 L7 24 Q6 19 2 22 Z"/>
    <path fill="url(#m)" stroke="#050404" stroke-width=".8" d="M13 13 Q22 11 25 17 Q21 15 19 18 Q17 21 20 24 Q13 25 13 13 Z"/>
    <path fill="{m}" stroke="#050404" stroke-width=".6" d="M24 7 L29 2 L28 8 Z M7 24 L2 29 L8 28 Z"/>
    <path fill="none" stroke="{hi}" stroke-width=".9" opacity=".8" d="M4 4 H20 M4 4 V20 M24 8 L36 9 M8 24 L9 36"/>
    <path fill="url(#m)" stroke="#050404" d="M11 4.5 L17.5 11 L11 17.5 L4.5 11 Z"/>
    <circle cx="11" cy="11" r="2.6" fill="{lo}" stroke="{hi}" stroke-width=".6"/>'''

def frame(metal, hi, accent, dark):
    edges = "".join(f'<rect x="{i}" y="{i}" width="{S-2*i}" height="{S-2*i}" fill="none" stroke="{c}" stroke-width="{w}"/>'
                    for i, c, w in [(4.5, "#050404", 3), (7.5, metal, 3.4), (6.3, hi, .7), (10, "#050404", 2), (12.5, accent, 2.2), (14.5, "#050404", 1.6)])
    corners = "".join(f'<g transform="{t}">{corner(metal, hi, accent)}</g>' for t in
                      ["", f"translate({S} 0) scale(-1 1)", f"translate(0 {S}) scale(1 -1)", f"translate({S} {S}) scale(-1 -1)"])
    return f'''<svg xmlns="http://www.w3.org/2000/svg" width="{S}" height="{S}" viewBox="0 0 {S} {S}">
<defs><linearGradient id="m" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="{hi}"/><stop offset=".45" stop-color="{metal}"/><stop offset="1" stop-color="{dark}"/></linearGradient></defs>
{edges}{corners}
</svg>
'''

(OUT / "iron.svg").write_text(frame("#57504c", "#a49a92", "#6a211c", "#25201e"))
(OUT / "bronze.svg").write_text(frame("#6b5533", "#c3a46a", "#3b2c17", "#2a2012"))

# one building line's outline: a thin bronze double line whose corners curve inward
def notched(o, r):
    a, b = o, S - o
    return f"M{a+r} {a} H{b-r} Q{b-r} {a+r} {b} {a+r} V{b-r} Q{b-r} {b-r} {b-r} {b} H{a+r} Q{a+r} {b-r} {a} {b-r} V{a+r} Q{a+r} {a+r} {a+r} {a} Z"

(OUT / "notch.svg").write_text(f'''<svg xmlns="http://www.w3.org/2000/svg" width="{S}" height="{S}" viewBox="0 0 {S} {S}">
<path d="{notched(1, 15)}" fill="none" stroke="#8a6d3c" stroke-width="1.8"/>
<path d="{notched(5, 13)}" fill="none" stroke="#4a3920" stroke-width="1"/>
</svg>
''')

# the bracket at each end of a building's name bar (mirrored by CSS for the right end)
(OUT / "bracket.svg").write_text('''<svg xmlns="http://www.w3.org/2000/svg" width="10" height="24" viewBox="0 0 10 24" preserveAspectRatio="none">
<path d="M9 2 H4 Q2 2 2 5 V9 Q2 11.5 4.5 12 Q2 12.5 2 15 V19 Q2 22 4 22 H9" fill="none" stroke="#d8be80" stroke-width="1.3"/>
<path d="M4.5 12 L7 10 L9 12 L7 14 Z" fill="#d8be80"/>
</svg>
''')

# near-black marble with faint red veins, tileable because the noise is built in frequency space
N = 512
rng = np.random.default_rng(7)
fy, fx = np.meshgrid(np.fft.fftfreq(N), np.fft.fftfreq(N), indexing="ij")
radius = np.hypot(fx, fy)
radius[0, 0] = 1

def noise(power):
    a = np.real(np.fft.ifft2(np.fft.fft2(rng.standard_normal((N, N))) / radius ** power))
    return (a - a.mean()) / a.std()

def veins(power, width):
    return np.exp(-(noise(power) / width) ** 2)

cloud, grain = noise(1.7), noise(.6)
red = veins(1.8, .055) * np.clip(noise(1.6), 0, 1.6) + .6 * veins(1.5, .04) * np.clip(noise(1.6), 0, 1.4)
rgb = np.stack([15 + 4 * cloud + 2.5 * grain + 30 * red,
                12 + 3 * cloud + 2.5 * grain + 4 * red,
                11 + 3 * cloud + 2.5 * grain + 2 * red], axis=-1)
Image.fromarray(np.clip(rgb, 0, 255).astype(np.uint8)).save(OUT / "marble.webp", quality=82)
