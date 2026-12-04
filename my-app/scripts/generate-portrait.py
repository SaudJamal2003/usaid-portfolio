"""Portrait assets for the hero's particle portrait.

    python -P scripts/generate-portrait.py

Reads scripts/art/portrait-cutout.png (Usaid's photo, background removed
with BiRefNet; edges checked at 2x) and writes src/assets/portrait/:

- portrait-384.webp, portrait-192.webp: the rest state, head and shoulders,
  square. 384 covers the 192px desktop size at 2x and the 144px phone size.
- portrait-data.png (160 x 160): what the particles are sampled from.
  R = tone (luminance), G = depth, B = ink weight (where particles gather:
  shadow and edges, like the stipple), A = alpha. No depth model is installed
  here, so depth is a pseudo-depth: a dome from the distance to the
  silhouette's edge, plus a little relief from the tone.
- portrait-stipple.png (384 x 384): white dots with alpha, for reduced
  motion; the page paints it in --ink-line through a mask.
"""
import os

import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = os.path.join(ROOT, 'scripts', 'art', 'portrait-cutout.png')
OUT = os.path.join(ROOT, 'src', 'assets', 'portrait')

# Head and shoulders, square, ending above the shirt's fade to white.
BOX = (215, 40, 995, 820)


def bottom_fade(n):
    # Matches the CSS mask on the photo: solid to 78%, then fading out.
    ramp = np.ones(n, dtype=np.float32)
    start = int(n * 0.78)
    ramp[start:] = np.linspace(1, 0, n - start)
    return ramp[:, None]


def main():
    sq = Image.open(SRC).convert('RGBA').crop(BOX)
    for px in (384, 192):
        sq.resize((px, px), Image.LANCZOS).save(os.path.join(OUT, f'portrait-{px}.webp'), 'WEBP', quality=88, method=6)

    # Particle data.
    n = 160
    small = np.asarray(sq.resize((n, n), Image.LANCZOS)).astype(np.float32) / 255
    alpha = small[..., 3] * bottom_fade(n)
    tone = small[..., :3] @ np.array([0.2126, 0.7152, 0.0722], dtype=np.float32)
    inside = ndimage.distance_transform_edt(alpha > 0.5)
    dome = np.sqrt(np.clip(inside / max(inside.max(), 1), 0, 1))
    relief = ndimage.gaussian_filter(tone, 2) - ndimage.gaussian_filter(tone, 8)
    depth = np.clip(ndimage.gaussian_filter(dome, 3) * 0.85 + relief * 0.6 + 0.08, 0, 1)
    data = np.zeros((n, n, 4), dtype=np.uint8)
    data[..., 0] = (tone * 255).round()
    data[..., 1] = (depth * 255).round()
    data[..., 3] = (alpha * 255).round()
    edges_small = ndimage.gaussian_gradient_magnitude(tone, 0.8)
    # The photo is dark overall, so the weight follows its own tone range
    # (5th to 92nd percentile inside the cutout), not absolute values.
    solid = alpha > 0.4
    lo, hi = np.percentile(tone[solid], [5, 92])
    weight = np.clip(np.clip((hi - tone) / (hi - lo), 0, 1) ** 1.3 + np.clip(edges_small * 3, 0, 0.35), 0, 1)
    data[..., 2] = (weight * 255).round()
    Image.fromarray(data, 'RGBA').save(os.path.join(OUT, 'portrait-data.png'), optimize=True)

    # Stipple: dots where the photo is dark, denser and larger in shadow.
    s = 384
    big = np.asarray(sq.resize((s, s), Image.LANCZOS)).astype(np.float32) / 255
    a = big[..., 3] * bottom_fade(s)
    t = big[..., :3] @ np.array([0.2126, 0.7152, 0.0722], dtype=np.float32)
    # Contrast lifted so the light skin still carries the features, plus
    # the edges (eyes, brows, mouth, jaw) so the face reads in dots.
    edges = ndimage.gaussian_gradient_magnitude(t, 1.2)
    dark_map = np.clip((0.86 - t) / 0.62, 0, 1) ** 0.9 + np.clip(edges * 6, 0, 0.6)
    rng = np.random.default_rng(7)
    mask = Image.new('L', (s, s), 0)
    draw = ImageDraw.Draw(mask)
    step = 2
    for y in range(0, s, step):
        for x in range(0, s, step):
            jx, jy = x + rng.uniform(0, step), y + rng.uniform(0, step)
            ix, iy = min(int(jx), s - 1), min(int(jy), s - 1)
            dark = min(1, dark_map[iy, ix]) * a[iy, ix]
            if rng.random() < dark * 0.9:
                r = 0.45 + dark * 0.55
                draw.ellipse((jx - r, jy - r, jx + r, jy + r), fill=int(255 * min(1, a[iy, ix] * 1.2)))
    white = Image.new('L', (s, s), 255)
    Image.merge('RGBA', (white, white, white, mask)).save(os.path.join(OUT, 'portrait-stipple.png'), optimize=True)
    print({f: os.path.getsize(os.path.join(OUT, f)) // 1024 for f in os.listdir(OUT)}, 'KB')


if __name__ == '__main__':
    main()
