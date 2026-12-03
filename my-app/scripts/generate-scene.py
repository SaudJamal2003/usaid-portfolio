# Usage, from my-app: python scripts/generate-scene.py src/scene/layers
# Generates the Karachi street scene layers (src/scene/layers/*.svg).
# Every colour is a CSS variable (--k-*) set per scene in index.css, so one
# file serves day and night. Deterministic: same output every run.
import math, random, os, sys

OUT = sys.argv[1]
W, H = 1600, 560
HORIZON = 360

def svg(name, body, comment, defs=''):
    head = f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W} {H}" preserveAspectRatio="xMidYMax slice" id="layer-{name}">\n'
    c = '  <!-- ' + comment.strip().replace('\n', '\n       ') + ' -->\n'
    d = f'  <defs>\n{defs}  </defs>\n' if defs else ''
    with open(os.path.join(OUT, f'{name}.svg'), 'w', encoding='utf-8', newline='\n') as f:
        f.write(head + c + d + body + '</svg>\n')

def v(name):
    return f'var(--k-{name})'

def mix(a, b, pct):
    return f'color-mix(in oklab, {a} {pct}%, {b})'

def vgrad(gid, top, bottom, extra=''):
    return (f'    <linearGradient id="{gid}" x1="0" y1="0" x2="0" y2="1"{extra}>\n'
            f'      <stop offset="0" style="stop-color: {top}"/>\n'
            f'      <stop offset="1" style="stop-color: {bottom}"/>\n'
            f'    </linearGradient>\n')

def blur(fid, sd, pad=20):
    return (f'    <filter id="{fid}" x="-{pad}%" y="-{pad}%" width="{100+2*pad}%" height="{100+2*pad}%">\n'
            f'      <feGaussianBlur stdDeviation="{sd}"/>\n    </filter>\n')

def f(n):
    return f'{n:.1f}'.rstrip('0').rstrip('.')

# ------------------------------------------------------------------ sky
sky_defs = (
    '    <linearGradient id="k-sky" x1="0" y1="0" x2="0" y2="380" gradientUnits="userSpaceOnUse">\n'
    f'      <stop offset="0" style="stop-color: {v("sky-top")}"/>\n'
    f'      <stop offset="0.55" style="stop-color: {v("sky-mid")}"/>\n'
    f'      <stop offset="1" style="stop-color: {v("sky-horizon")}"/>\n'
    '    </linearGradient>\n'
    '    <radialGradient id="k-sky-bloom" cx="0.5" cy="1" r="0.6">\n'
    f'      <stop offset="0" style="stop-color: {v("sky-bloom")}; stop-opacity: 0.85"/>\n'
    f'      <stop offset="1" style="stop-color: {v("sky-bloom")}; stop-opacity: 0"/>\n'
    '    </radialGradient>\n')
svg('sky', '  <rect width="1600" height="560" fill="url(#k-sky)"/>\n'
           '  <rect x="-200" y="160" width="2000" height="240" fill="url(#k-sky-bloom)"/>\n',
    'Far: the sky, deep at the top, pale and bright toward the sea, with a\n'
    'soft bloom along the horizon. Colours per scene: index.css, --k-sky-*.', sky_defs)

# ------------------------------------------------------------------ clouds
random.seed(3)
def cumulus(cx, base, width, height, puffs):
    out = []
    # shadowed base
    out.append(f'    <ellipse cx="{cx}" cy="{base}" rx="{width/2}" ry="{height*0.22}" fill="url(#k-cloud-base)"/>')
    for i in range(puffs):
        t = (i + 0.5) / puffs
        x = cx - width/2 + width * t + random.uniform(-8, 8)
        # tallest in the middle
        hump = math.sin(math.pi * t)
        r = height * (0.32 + 0.5 * hump) * random.uniform(0.85, 1.1)
        y = base - r * 0.55 - height * 0.2 * hump
        out.append(f'    <circle cx="{f(x)}" cy="{f(y)}" r="{f(r)}" fill="url(#k-cloud-puff)"/>')
    return '\n'.join(out) + '\n'

cloud_defs = (
    '    <radialGradient id="k-cloud-puff" cx="0.42" cy="0.3" r="0.75">\n'
    f'      <stop offset="0" style="stop-color: {v("cloud-lit")}"/>\n'
    f'      <stop offset="0.6" style="stop-color: {v("cloud-core")}"/>\n'
    f'      <stop offset="1" style="stop-color: {v("cloud-shade")}"/>\n'
    '    </radialGradient>\n'
    + vgrad('k-cloud-base', v('cloud-core'), v('cloud-shade'))
    + blur('k-cloud-soft', 2.2, 10) + blur('k-cloud-far', 5, 20))
clouds = ''
clouds += '  <g filter="url(#k-cloud-soft)">\n'
clouds += cumulus(250, 318, 300, 92, 7)
clouds += cumulus(600, 300, 170, 56, 5)
clouds += cumulus(1420, 330, 260, 80, 6)
clouds += '  </g>\n'
clouds += '  <g filter="url(#k-cloud-far)" opacity="0.8">\n'
clouds += cumulus(930, 346, 220, 40, 6)
clouds += cumulus(70, 180, 160, 44, 5)
clouds += cumulus(1180, 150, 200, 40, 5)
clouds += cumulus(520, 130, 150, 34, 4)
clouds += '  </g>\n'
svg('clouds', clouds,
    'Far: cumulus, each a cluster of rounds over a flat, shaded base. The\n'
    'rounds are lit from above (a radial highlight up and to the left) and\n'
    'shade toward the base; the softening is baked in here, static.', cloud_defs)

# ------------------------------------------------------------------ sea
random.seed(5)
sea_defs = (
    f'    <linearGradient id="k-sea" x1="0" y1="{HORIZON}" x2="0" y2="430" gradientUnits="userSpaceOnUse">\n'
    f'      <stop offset="0" style="stop-color: {v("sea-far")}"/>\n'
    f'      <stop offset="0.3" style="stop-color: {v("sea")}"/>\n'
    f'      <stop offset="1" style="stop-color: {v("sea-near")}"/>\n'
    '    </linearGradient>\n' + blur('k-sea-soft', 0.8, 5))
ripples = []
for i in range(70):
    y = HORIZON + 6 + (random.random() ** 1.6) * 90
    x = random.uniform(-20, 1600)
    w = 20 + (y - HORIZON) * random.uniform(0.6, 1.6)
    ripples.append(f'    <rect x="{f(x)}" y="{f(y)}" width="{f(w)}" height="1.2" rx="0.6"/>')
sea = (f'  <rect x="-20" y="{HORIZON}" width="1640" height="{H-HORIZON}" fill="url(#k-sea)"/>\n'
       f'  <g filter="url(#k-sea-soft)" style="fill: {v("sea-ripple")}">\n' + '\n'.join(ripples) + '\n  </g>\n'
       f'  <rect x="-20" y="{HORIZON-1}" width="1640" height="2" style="fill: {v("sky-horizon")}" opacity="0.9"/>\n')
svg('sea', sea,
    'Far: the Arabian Sea on the horizon, pale where it meets the sky and\n'
    'deeper toward the city, with faint ripples. The sparkle under the sun\n'
    'or moon is drawn by SeaGlint (SunMoon.tsx), since it follows the light.', sea_defs)

# ------------------------------------------------------------------ far skyline
random.seed(11)
far_defs = (vgrad('k-far-face', v('far-lit'), v('far')) + blur('k-far-soft', 1.4, 10))
towers = []
lit = []
x = -10
while x < 640:
    w = random.randint(26, 52)
    h = random.randint(22, 78) if x < 420 else random.randint(14, 40)
    top = HORIZON - h
    towers.append(f'    <rect x="{x}" y="{top}" width="{w}" height="{h+2}"/>')
    for wy in range(top + 6, HORIZON - 4, 7):
        for wx in range(x + 4, x + w - 4, 6):
            if random.random() < 0.18:
                lit.append(f'    <rect x="{wx}" y="{wy}" width="2.4" height="3"/>')
    x += w + random.randint(2, 14)
# a landmark tower with a crown
towers.append(f'    <rect x="300" y="{HORIZON-112}" width="34" height="114"/>')
towers.append(f'    <rect x="306" y="{HORIZON-126}" width="22" height="16"/>')
towers.append(f'    <rect x="315" y="{HORIZON-150}" width="4" height="26"/>')
# a low far shore to the right
x = 1380
while x < 1620:
    w = random.randint(20, 40); h = random.randint(8, 26)
    towers.append(f'    <rect x="{x}" y="{HORIZON-h}" width="{w}" height="{h+2}"/>')
    x += w + random.randint(4, 16)
far = (f'  <g filter="url(#k-far-soft)" fill="url(#k-far-face)">\n' + '\n'.join(towers) + '\n  </g>\n'
       f'  <g id="tower-windows" filter="url(#k-far-soft)" style="fill: {v("window")}; opacity: var(--k-lights)">\n'
       + '\n'.join(lit) + '\n  </g>\n')
svg('skyline-clifton', far,
    'Far: Clifton\'s towers along the shore to the left, a low far shore to\n'
    'the right, pale with distance and softened (baked in). Lit windows at\n'
    'night only (--k-lights).', far_defs)

# ------------------------------------------------------------------ haze
def haze(name, y0, y1, peak, comment):
    d = (f'    <linearGradient id="k-{name}" x1="0" y1="{y0}" x2="0" y2="{y1}" gradientUnits="userSpaceOnUse">\n'
         f'      <stop offset="0" style="stop-color: {v("haze")}; stop-opacity: 0"/>\n'
         f'      <stop offset="0.7" style="stop-color: {v("haze")}; stop-opacity: {peak}"/>\n'
         f'      <stop offset="1" style="stop-color: {v("haze")}; stop-opacity: {peak*0.6}"/>\n'
         '    </linearGradient>\n')
    svg(name, f'  <rect x="-20" y="{y0}" width="1640" height="{y1-y0}" fill="url(#k-{name})"/>\n', comment, d)
haze('haze-far', 290, 392, 0.55, 'Atmosphere between the far plane and the rooftops: the haze colour,\nthickest at the shoreline, so the far plane recedes.')
haze('haze-near', 396, 450, 0.3, 'A thinner veil between the rooftops and the street.')

# ------------------------------------------------------------------ buildings
WALLS = ['w1', 'w2', 'w3', 'w4', 'w5', 'w6']
def wall_defs(prefix):
    out = ''
    for w in WALLS:
        out += vgrad(f'{prefix}-{w}', mix(v(w), v('lit'), 82), mix(v(w), v('shade'), 88))
    out += vgrad(f'{prefix}-side', mix(v('shade'), 'transparent', 30), mix(v('shade'), 'transparent', 45))
    return out

def tank(x, y, kind='tank', s=1.0):
    w, h = 20 * s, 16 * s
    return (f'    <g>\n'
            f'      <rect x="{f(x)}" y="{f(y)}" width="{f(w)}" height="{f(h)}" rx="{f(2*s)}" fill="url(#k-tank-{kind})"/>\n'
            f'      <ellipse cx="{f(x+w/2)}" cy="{f(y)}" rx="{f(w/2)}" ry="{f(3*s)}" style="fill: {mix(v(kind), v("lit"), 70)}"/>\n'
            f'    </g>\n')

def tank_defs():
    out = ''
    for kind in ('tank', 'tank-blue'):
        out += (f'    <linearGradient id="k-tank-{kind}" x1="0" y1="0" x2="1" y2="0">\n'
                f'      <stop offset="0" style="stop-color: {mix(v(kind), v("shade"), 70)}"/>\n'
                f'      <stop offset="0.65" style="stop-color: {mix(v(kind), v("lit"), 78)}"/>\n'
                f'      <stop offset="1" style="stop-color: {v(kind)}"/>\n'
                '    </linearGradient>\n')
    return out

def block(prefix, x, top, w, base, wall, windows, lit, rng, win_rows=True):
    out = []
    out.append(f'    <rect x="{x}" y="{top}" width="{w}" height="{base-top}" fill="url(#{prefix}-{wall})"/>')
    # shaded left side, light from the right
    out.append(f'    <rect x="{x}" y="{top}" width="{max(4, w*0.12):.0f}" height="{base-top}" fill="url(#{prefix}-side)"/>')
    # roof slab: a lit lip and a shadow under it
    out.append(f'    <rect x="{x-2}" y="{top-3}" width="{w+4}" height="4" rx="1" style="fill: {mix(v(wall), v("lit"), 55)}"/>')
    out.append(f'    <rect x="{x}" y="{top+1}" width="{w}" height="3" style="fill: {v("shade")}" opacity="0.22"/>')
    if win_rows:
        for wy in range(top + 10, base - 10, 16):
            for wx in range(x + 8, x + w - 10, 14):
                if rng.random() < 0.55:
                    windows.append(f'    <rect x="{wx}" y="{wy}" width="6" height="8" rx="1"/>')
                    if rng.random() < 0.45:
                        lit.append(f'    <rect x="{wx}" y="{wy}" width="6" height="8" rx="1"/>')
    return '\n'.join(out) + '\n'

# ------------------------------------------------------------------ mid rooftops
rng = random.Random(21)
mid_defs = wall_defs('k-mid') + tank_defs()
mid = '  <g>\n'
windows, lit = [], []
tanks = ''
x = -20
while x < 1620:
    w = rng.randint(60, 130)
    # lower under the sun's stretch of sea, so the water shows there
    low = 980 < x < 1260
    top = rng.randint(402, 410) if low else rng.randint(380, 402)
    wall = rng.choice(WALLS)
    mid += block('k-mid', x, top, w, 444, wall, windows, lit, rng)
    if rng.random() < 0.7:
        tx = x + rng.randint(6, max(8, w - 30))
        tanks += tank(tx, top - 15, rng.choice(['tank', 'tank', 'tank-blue']), 0.9)
    x += w + rng.randint(-6, 4)
mid += '  </g>\n'
# a mosque: green dome and a minaret, over the left roofs
mosque = (f'  <g>\n'
          f'    <rect x="214" y="370" width="92" height="40" fill="url(#k-mid-w3)"/>\n'
          f'    <path d="M226 372a34 34 0 0 1 68 0z" fill="url(#k-dome)"/>\n'
          f'    <rect x="258" y="326" width="4" height="12" style="fill: {v("dome")}"/>\n'
          f'    <rect x="318" y="302" width="12" height="108" fill="url(#k-mid-w3)"/>\n'
          f'    <rect x="315" y="332" width="18" height="5" rx="1" style="fill: {mix(v("w3"), v("lit"), 60)}"/>\n'
          f'    <path d="M316 302h16l-8-20z" fill="url(#k-dome)"/>\n'
          f'  </g>\n')
mid_defs += ('    <radialGradient id="k-dome" cx="0.65" cy="0.3" r="0.8">\n'
             f'      <stop offset="0" style="stop-color: {mix(v("dome"), v("lit"), 55)}"/>\n'
             f'      <stop offset="1" style="stop-color: {mix(v("dome"), v("shade"), 75)}"/>\n'
             '    </radialGradient>\n')
mid += mosque
mid += f'  <g style="fill: {v("glass")}">\n' + '\n'.join(windows) + '\n  </g>\n'
mid += f'  <g id="windows" style="fill: {v("window")}; opacity: var(--k-lights)">\n' + '\n'.join(lit) + '\n  </g>\n'
mid += '  <g id="mid-tanks">\n' + tanks + '  </g>\n'
svg('rooftops-far', mid,
    'Middle plane: the neighbourhood\'s rooftops in warm plaster colours, each\n'
    'lit from the right with a shaded left side and a lit roof lip; black\n'
    'and blue water tanks; a green-domed mosque and its minaret. Lower under\n'
    'the sun, so the sea shows there. Windows light up at night (--k-lights).', mid_defs)

# ------------------------------------------------------------------ street
rng = random.Random(33)
ROAD_TOP, ROAD_BOT = 456, 482
st_defs = wall_defs('k-st') + tank_defs()
st_defs += vgrad('k-road', v('road-far'), v('road'))
st_defs += vgrad('k-shutter', mix(v('shutter'), v('lit'), 80), mix(v('shutter'), v('shade'), 80))
st_defs += ('    <radialGradient id="k-shop-glow" cx="0.5" cy="0" r="1">\n'
            f'      <stop offset="0" style="stop-color: {v("window")}; stop-opacity: 0.9"/>\n'
            f'      <stop offset="1" style="stop-color: {v("window")}; stop-opacity: 0"/>\n'
            '    </radialGradient>\n')
SIGNS = ['sign1', 'sign2', 'sign3', 'sign4']
FACADES = []
facades = '  <g>\n'
shops = ''
windows, lit = [], []
x = -20
i = 0
while x < 1620:
    w = rng.randint(90, 150)
    top = rng.randint(418, 422) if not (540 <= x <= 720) else 420
    if i % 3 == 1: top -= rng.randint(20, 30)     # a second storey now and then
    FACADES.append((x, w, top))
    wall = WALLS[(i * 2 + 1) % len(WALLS)]
    facades += block('k-st', x, top, w, ROAD_TOP, wall, windows, lit, rng, win_rows=False)
    # an upper window row
    for wx in (range(x + 12, x + w - 16, 22) if top < 410 else []):
        windows.append(f'    <rect x="{wx}" y="{top+10}" width="10" height="9" rx="1"/>')
        if rng.random() < 0.5:
            lit.append(f'    <rect x="{wx}" y="{top+10}" width="10" height="9" rx="1"/>')
    # the shop at street level: signboard, open or shuttered front
    if not (560 <= x <= 700):
        sx, sw = x + 8, w - 16
        sign = SIGNS[i % len(SIGNS)]
        shops += f'    <rect x="{sx}" y="{ROAD_TOP-34}" width="{sw}" height="9" rx="1.5" style="fill: {v(sign)}"/>\n'
        # lettering: a few light strokes, no real words
        lx = sx + 6
        while lx < sx + sw - 14:
            lw = rng.randint(6, 16)
            shops += f'    <rect x="{lx}" y="{ROAD_TOP-31}" width="{lw}" height="2.4" rx="1" style="fill: {v("sign-ink")}" opacity="0.85"/>\n'
            lx += lw + rng.randint(3, 6)
        if rng.random() < 0.5:
            shops += f'    <rect x="{sx+4}" y="{ROAD_TOP-24}" width="{sw-8}" height="24" fill="url(#k-shutter)"/>\n'
            for ly in range(ROAD_TOP - 21, ROAD_TOP - 1, 3):
                shops += f'    <rect x="{sx+4}" y="{ly}" width="{sw-8}" height="0.8" style="fill: {v("shade")}" opacity="0.25"/>\n'
        else:
            shops += f'    <rect x="{sx+4}" y="{ROAD_TOP-24}" width="{sw-8}" height="24" style="fill: {v("shop-in")}"/>\n'
            shops += f'    <rect class="shop-glow" x="{sx+4}" y="{ROAD_TOP-24}" width="{sw-8}" height="24" fill="url(#k-shop-glow)" style="opacity: var(--k-lights)"/>\n'
            # goods on shelves
            for gx in range(sx + 8, sx + sw - 8, 7):
                gh = rng.randint(3, 7)
                shops += f'    <rect x="{gx}" y="{ROAD_TOP-6-gh}" width="5" height="{gh}" rx="0.8" style="fill: {v(rng.choice(SIGNS))}" opacity="0.75"/>\n'
            # an awning
            shops += f'    <path d="M{sx} {ROAD_TOP-25}h{sw}l4 7h-{sw+8}z" style="fill: {v(rng.choice(SIGNS))}"/>\n'
    if rng.random() < 0.5:
        facades += tank(x + rng.randint(8, w - 30), top - 15, rng.choice(['tank', 'tank-blue']), 1.0)
    x += w + rng.randint(0, 6)
    i += 1
facades += '  </g>\n'
road = (f'  <rect x="-20" y="{ROAD_TOP}" width="1640" height="{H-ROAD_TOP}" fill="url(#k-road)"/>\n'
        f'  <rect x="-20" y="{ROAD_TOP}" width="1640" height="2" style="fill: {v("shade")}" opacity="0.25"/>\n')
# lane marks
for lx in range(-10, 1620, 70):
    road += f'  <rect x="{lx}" y="{ROAD_TOP+14}" width="30" height="1.6" rx="0.8" style="fill: {v("road-mark")}" opacity="0.6"/>\n'
street = (road + facades + '  <g>\n' + shops + '  </g>\n'
          + f'  <g style="fill: {v("glass")}">\n' + '\n'.join(windows) + '\n  </g>\n'
          + f'  <g id="street-windows" style="fill: {v("window")}; opacity: var(--k-lights)">\n' + '\n'.join(lit) + '\n  </g>\n')
svg('street', street,
    'Middle plane, front: the far side of a narrow street. A row of\n'
    'buildings with shops at street level (signboards, shutters, lit fronts\n'
    'with goods and awnings), water tanks on the roofs, and the road. A gap\n'
    'at x 560 to 720 is left for the chai stall (props-chai.svg).', st_defs)

def roof_at(px):
    for fx, fw, ft in FACADES:
        if fx <= px <= fx + fw:
            return ft
    return 420

# ------------------------------------------------------------------ near rooftops
rng = random.Random(44)
near_defs = vgrad('k-near', v('near-lit'), v('near'))
near = ''
x = -20
while x < 1620:
    w = rng.randint(180, 320)
    top = rng.randint(486, 500)
    near += f'  <rect x="{x}" y="{top}" width="{w}" height="{H-top}" fill="url(#k-near)"/>\n'
    near += f'  <rect x="{x-2}" y="{top-3}" width="{w+4}" height="4" rx="1" style="fill: {v("near-lit")}"/>\n'
    x += w + rng.randint(-4, 10)
svg('rooftops-near', near,
    'Near plane: the parapets of the roofs we stand on, at the very bottom,\n'
    'darkest and closest. The band fades them into the page.', near_defs)

# ------------------------------------------------------------------ props: PMT, wires, crows
def quad(p0, c, p1, t):
    return ((1-t)**2*p0[0] + 2*(1-t)*t*c[0] + t*t*p1[0], (1-t)**2*p0[1] + 2*(1-t)*t*c[1] + t*t*p1[1])

POLE_X = 904
ARM_Y = 300
L0, LC, L1 = (-20, 288), (430, 352), (868, ARM_Y)
R0, RC, R1 = (940, ARM_Y), (1280, 346), (1620, 292)
pmt_defs = ('    <linearGradient id="k-pole" x1="0" y1="0" x2="1" y2="0">\n'
            f'      <stop offset="0" style="stop-color: {mix(v("pole"), v("shade"), 70)}"/>\n'
            f'      <stop offset="0.6" style="stop-color: {mix(v("pole"), v("lit"), 75)}"/>\n'
            f'      <stop offset="1" style="stop-color: {v("pole")}"/>\n'
            '    </linearGradient>\n'
            '    <linearGradient id="k-pmt-body" x1="0" y1="0" x2="1" y2="0">\n'
            f'      <stop offset="0" style="stop-color: {mix(v("pmt"), v("shade"), 70)}"/>\n'
            f'      <stop offset="0.55" style="stop-color: {mix(v("pmt"), v("lit"), 70)}"/>\n'
            f'      <stop offset="1" style="stop-color: {v("pmt")}"/>\n'
            '    </linearGradient>\n'
            '    <radialGradient id="k-pmt-glow">\n'
            f'      <stop offset="0" style="stop-color: {v("window")}; stop-opacity: 0.75"/>\n'
            f'      <stop offset="0.35" style="stop-color: {v("window")}; stop-opacity: 0.25"/>\n'
            f'      <stop offset="1" style="stop-color: {v("window")}; stop-opacity: 0"/>\n'
            '    </radialGradient>\n')
pmt = (f'  <g id="pmt">\n'
       f'    <circle id="pmt-glow" cx="{POLE_X}" cy="330" r="70" fill="url(#k-pmt-glow)" style="opacity: var(--k-lights)"/>\n'
       f'    <rect x="{POLE_X-4}" y="{ARM_Y-14}" width="8" height="{ROAD_BOT-ARM_Y+14}" fill="url(#k-pole)"/>\n'
       f'    <rect x="{POLE_X-40}" y="{ARM_Y-3}" width="80" height="5" rx="1" fill="url(#k-pole)"/>\n'
       + ''.join(f'    <rect x="{POLE_X+dx-2}" y="{ARM_Y-10}" width="4" height="8" rx="1.5" style="fill: {v("insulator")}"/>\n' for dx in (-34, -12, 12, 34))
       + f'    <rect x="{POLE_X-26}" y="342" width="52" height="5" rx="1" fill="url(#k-pole)"/>\n'
       f'    <rect x="{POLE_X-22}" y="314" width="44" height="30" rx="5" fill="url(#k-pmt-body)"/>\n'
       + ''.join(f'    <rect x="{POLE_X-20+k*6}" y="318" width="2.5" height="22" rx="1" style="fill: {v("shade")}" opacity="0.28"/>\n' for k in range(7))
       + f'    <rect x="{POLE_X-14}" y="308" width="5" height="7" rx="1.5" style="fill: {v("insulator")}"/>\n'
       f'    <rect x="{POLE_X+9}" y="308" width="5" height="7" rx="1.5" style="fill: {v("insulator")}"/>\n'
       f'    <rect id="pmt-lamp" x="{POLE_X+6}" y="350" width="10" height="5" rx="2" style="fill: {v("window")}; opacity: var(--k-lights)"/>\n'
       f'  </g>\n')
wires = (f'  <g fill="none" style="stroke: {v("wire")}" stroke-width="1.6" stroke-linecap="round">\n'
         f'    <path d="M{L0[0]} {L0[1]}Q{LC[0]} {LC[1]} {L1[0]} {L1[1]}"/>\n'
         f'    <path d="M{L0[0]} {L0[1]+10}Q{LC[0]} {LC[1]+14} {L1[0]+20} {L1[1]}"/>\n'
         f'    <path d="M{R0[0]} {R0[1]}Q{RC[0]} {RC[1]} {R1[0]} {R1[1]}"/>\n'
         f'    <path d="M{R0[0]-20} {R0[1]}Q{RC[0]} {RC[1]+14} {R1[0]} {R1[1]+10}"/>\n'
         # service drops to the shops
         f'    <path d="M{POLE_X} 345Q760 390 640 418" stroke-width="1.1"/>\n'
         f'    <path d="M{POLE_X} 345Q1010 394 1120 412" stroke-width="1.1"/>\n'
         '  </g>\n')
CROW = 'M0 0c6-8 16-9 22-3l6-1-5 4c0 6-8 10-16 9l-9 6 2-7z'
crows = '  <g id="crows" style="fill: ' + v('crow') + '">\n'
for t, flip in ((0.60, False), (0.66, False), (0.73, True)):
    cx, cy = quad(L0, LC, L1, t)
    tr = f'translate({f(cx)} {f(cy-12)})' + (' scale(-1 1)' if flip else '')
    crows += f'    <path transform="{tr}" d="{CROW}"/>\n'
crows += '  </g>\n'
svg('props-crows-wire', wires + crows,
    'Electric wires sagging between the PMT pole and the edges of the frame,\n'
    'service drops to the shops, and three crows on the left span.', '')
svg('props-pmt', pmt,
    'Near plane: a pole-mounted transformer (PMT) on its pole, crossarm and\n'
    'insulators. At night its lamp and a warm glow are on (--k-lights); the\n'
    'load-shedding egg turns them off.', pmt_defs)

# ------------------------------------------------------------------ kites
def kite(cx, cy, s, colour, idattr='', cls=''):
    a = f' id="{idattr}"' if idattr else ''
    c = f' class="{cls}"' if cls else ''
    return (f'  <g{a}{c}>\n'
            f'    <path d="M{cx} {cy-26*s}l{22*s} {30*s}-{22*s} {32*s}-{22*s}-{32*s}z" style="fill: {colour}"/>\n'
            f'    <path d="M{cx} {cy-26*s}l{22*s} {30*s}-{22*s} {32*s}z" style="fill: {v("shade")}" opacity="0.18"/>\n'
            f'    <path d="M{cx} {cy+6*s}l-{5*s} {9*s} {5*s} {5*s} {5*s}-{5*s}z" style="fill: {colour}"/>\n'
            f'  </g>\n')
kites = ('  <g id="kite-frame">\n'
         f'  <path id="kite-string" d="M760 306c-6 40-30 50-26 70s-22 26-22 40" fill="none" style="stroke: {v("wire")}" stroke-width="1.4" stroke-linecap="round" opacity="0.7"/>\n'
         + kite(760, 272, 1.0, 'var(--accent)', 'kite') + '  </g>\n'
         '  <g class="kite-extra">\n'
         f'  <path d="M470 286c4 50 30 70 40 120" fill="none" style="stroke: {v("wire")}" stroke-width="1" opacity="0.5"/>\n'
         + kite(470, 264, 0.6, v('sign1'))
         + f'  <path d="M1500 312c-8 40-30 60-48 100" fill="none" style="stroke: {v("wire")}" stroke-width="1" opacity="0.5"/>\n'
         + kite(1500, 292, 0.55, v('sign3')) + '  </g>\n')
svg('props-kite', kites,
    'Kites over the roofs: the main one in the accent colour (the kite egg),\n'
    'and two smaller ones by day only (.kite-extra).', '')

# ------------------------------------------------------------------ chai stall
chai_defs = (vgrad('k-awning', mix(v('sign1'), v('lit'), 85), mix(v('sign1'), v('shade'), 85))
             + vgrad('k-counter', mix(v('wood'), v('lit'), 85), mix(v('wood'), v('shade'), 80))
             + '    <radialGradient id="k-bulb-glow">\n'
             f'      <stop offset="0" style="stop-color: {v("window")}; stop-opacity: 0.9"/>\n'
             f'      <stop offset="1" style="stop-color: {v("window")}; stop-opacity: 0"/>\n'
             '    </radialGradient>\n')
stripes = ''.join(f'    <path d="M{574+k*16} 418h8l-2 12h-8z" style="fill: {v("awning-light")}"/>\n' for k in range(8))
chai = (f'  <g id="chai-stall">\n'
        f'    <rect x="566" y="404" width="130" height="52" style="fill: {v("shop-in")}"/>\n'
        f'    <circle cx="630" cy="436" r="44" fill="url(#k-bulb-glow)" style="opacity: var(--k-lights)"/>\n'
        f'    <path d="M560 416h142l-6 16H566z" fill="url(#k-awning)"/>\n' + stripes +
        f'    <rect x="566" y="430" width="3" height="26" style="fill: {v("wood")}"/>\n'
        f'    <rect x="693" y="430" width="3" height="26" style="fill: {v("wood")}"/>\n'
        f'    <rect x="582" y="440" width="98" height="16" rx="2" fill="url(#k-counter)"/>\n'
        f'    <rect x="626" y="432" width="2" height="6" style="fill: {v("wire")}"/>\n'
        f'    <circle id="chai-bulb" cx="627" cy="440" r="3.5" style="fill: {v("window")}"/>\n'
        f'    <rect x="560" y="458" width="40" height="5" rx="2" style="fill: {v("wood")}"/>\n'
        f'    <rect x="564" y="462" width="3" height="8" style="fill: {v("wood")}"/>\n'
        f'    <rect x="593" y="462" width="3" height="8" style="fill: {v("wood")}"/>\n'
        f'  </g>\n'
        f'  <g id="chai-kettle" style="fill: {v("kettle")}">\n'
        f'    <path d="M600 440c0-9 4-13 10-13s10 4 10 13z"/>\n'
        f'    <rect x="608" y="424" width="4" height="4" rx="1"/>\n'
        f'    <path d="M620 433l8-5 1 2-7 6z"/>\n'
        f'    <path d="M603 434c2-4 5-5 7-5" fill="none" style="stroke: {v("lit")}" stroke-width="1.4" opacity="0.6"/>\n'
        f'  </g>\n'
        f'  <g id="chai-cup">\n'
        f'    <path d="M646 433h12l-1.5 7h-9z" style="fill: {v("cup")}"/>\n'
        f'    <path d="M658 434.5c3 0 3 4 0 4" fill="none" style="stroke: {v("cup")}" stroke-width="1.3"/>\n'
        f'    <rect x="645" y="439.5" width="14" height="1.6" rx="0.8" style="fill: {v("cup")}"/>\n'
        f'    <path d="M664 435h9l-1 5h-7z" style="fill: {v("cup")}" opacity="0.85"/>\n'
        f'  </g>\n')
svg('props-chai', chai,
    'The chai stall in the gap of the shop row: a striped awning, a lit\n'
    'bulb, a wooden counter with the kettle and cups (the chai egg), a bench.', chai_defs)

# ------------------------------------------------------------------ rickshaw
rk_defs = (vgrad('k-rk-body', mix(v('rickshaw'), v('lit'), 75), mix(v('rickshaw'), v('shade'), 80))
           + vgrad('k-rk-top', mix(v('rickshaw-top'), v('lit'), 80), mix(v('rickshaw-top'), v('shade'), 85)))
rk = (f'  <g id="rickshaw-lane">\n'
      f'    <g id="rickshaw">\n'
      f'      <ellipse cx="1150" cy="481" rx="48" ry="3" style="fill: {v("shade")}" opacity="0.35"/>\n'
      f'      <path d="M1104 470v-18c0-12 8-22 20-24h44c10 0 16 6 18 14l8 28z" fill="url(#k-rk-body)"/>\n'
      f'      <path d="M1112 430c2-8 8-12 16-12h40c8 0 12 4 14 10z" fill="url(#k-rk-top)"/>\n'
      f'      <path d="M1120 436h26v16h-30z" style="fill: {v("glass")}" opacity="0.9"/>\n'
      f'      <path d="M1152 436h22l6 16h-28z" style="fill: {v("glass")}" opacity="0.75"/>\n'
      f'      <rect x="1106" y="458" width="86" height="3" rx="1" style="fill: {v("rickshaw-top")}"/>\n'
      f'      <rect x="1100" y="462" width="8" height="4" rx="1.5" style="fill: {v("window")}"/>\n'
      f'      <circle cx="1122" cy="474" r="7" style="fill: {v("tyre")}"/>\n'
      f'      <circle cx="1122" cy="474" r="2.5" style="fill: {v("insulator")}"/>\n'
      f'      <circle cx="1178" cy="474" r="7" style="fill: {v("tyre")}"/>\n'
      f'      <circle cx="1178" cy="474" r="2.5" style="fill: {v("insulator")}"/>\n'
      f'    </g>\n  </g>\n')
svg('props-rickshaw', rk,
    'A rickshaw on the street, green and yellow, lit from the right (the\n'
    'rickshaw egg drives it).', rk_defs)

# ------------------------------------------------------------------ rooftop props kept for the eggs
dt = roof_at(394) - 3
door = (f'  <g id="stair-door">\n'
        f'    <rect x="372" y="{dt-30}" width="44" height="30" style="fill: {mix(v("w5"), v("lit"), 85)}"/>\n'
        f'    <rect x="372" y="{dt-30}" width="6" height="30" style="fill: {v("shade")}" opacity="0.25"/>\n'
        f'    <rect x="369" y="{dt-33}" width="50" height="4" rx="1" style="fill: {mix(v("w5"), v("lit"), 55)}"/>\n'
        f'    <rect x="388" y="{dt-22}" width="14" height="22" rx="1" style="fill: {v("shop-in")}"/>\n'
        f'    <rect id="door-light" x="388" y="{dt-22}" width="14" height="22" rx="1" style="fill: {v("window")}; opacity: var(--k-lights)"/>\n'
        f'    <rect id="light-switch" x="406" y="{dt-16}" width="3" height="5" rx="0.6" style="fill: {v("insulator")}"/>\n'
        f'  </g>\n')
svg('props-stair-door', door, 'A stairwell hut on a roof, its door lit at night.', '')
dish = (f'  <g style="fill: {v("dish")}">\n'
        f'    <g id="dish"><ellipse cx="1012" cy="{roof_at(1012)-15}" rx="13" ry="6" transform="rotate(-28 1012 {roof_at(1012)-15})"/><rect x="1010" y="{roof_at(1012)-13}" width="3" height="10"/></g>\n'
        f'    <g id="tv"/>\n'
        f'  </g>\n')
svg('props-dish-tv', dish, 'A satellite dish on a roof (the dish egg turns it).', '')
bt = roof_at(472) - 2
bat = (f'  <path id="cricket-bat" d="M470 {bt}l5-20 3 1-4 20zM475 {bt-20}l2-6 1.5 0.5-2 6z" style="fill: {v("wood")}"/>\n')
svg('props-water-tank', bat, 'A cricket bat leaning on a parapet (the cricket egg). The water tanks\nnow live with the roofs they stand on (rooftops-far.svg, street.svg).', '')
line = (f'  <path d="M1250 398q40 10 80 0" fill="none" style="stroke: {v("wire")}" stroke-width="1"/>\n'
        + ''.join(f'  <rect x="{1258+k*16}" y="{402-abs(k-2)}" width="9" height="{12 - (k%2)*3}" rx="1" style="fill: {v(c)}"/>\n'
                  for k, c in enumerate(['sign2', 'w3', 'sign4', 'w5']))
        + f'  <g id="fairy-lights">\n'
        + ''.join(f'    <circle class="{"accent" if k%2 else "warm"}" cx="{40+k*40}" cy="{424+ (6 if k%2 else 0)}" r="2.5"/>\n' for k in range(40))
        + '  </g>\n')
svg('props-washing-line', line, 'Washing on a line between two roofs; the weather\'s fairy lights.', '')

# string lights across the street, on at night only
lights = '  <g id="string-lights" style="opacity: var(--k-lights)">\n'
lights += f'    <path d="M240 414Q400 436 560 418" fill="none" style="stroke: {v("wire")}" stroke-width="0.9"/>\n'
lights += f'    <path d="M1200 412Q1360 434 1520 416" fill="none" style="stroke: {v("wire")}" stroke-width="0.9"/>\n'
for (a, c, b) in (((240, 414), (400, 436), (560, 418)), ((1200, 412), (1360, 434), (1520, 416))):
    for k in range(1, 12):
        px, py = quad(a, c, b, k / 12)
        col = ['window', 'sign1', 'sign3', 'sign2'][k % 4]
        lights += f'    <circle cx="{f(px)}" cy="{f(py+3)}" r="5" style="fill: {v(col)}" opacity="0.25"/>\n'
        lights += f'    <circle cx="{f(px)}" cy="{f(py+3)}" r="1.9" style="fill: {v(col)}"/>\n'
lights += '  </g>\n'
svg('props-string-lights', lights, 'String lights across the street, lit at night only (--k-lights).', '')
print('ok')
