# Usage, from my-app: python scripts/generate-scene.py src/scene/layers
#
# Generates the calm Karachi scene's layers (src/scene/layers/*.svg).
# Every colour is a CSS variable (--k-*) set per theme in index.css, so one
# file serves day and night. Deterministic: same output every run.
#
# Composition (1600 x 560 frame; desktops see about y 185 to 560, phones
# about x 345 to 1255 at full height):
#   left   a cluster: two back blocks with a small mosque dome, the front
#          rooftop with one water tank and the chai stall, a parked rickshaw;
#   centre calm sea under the sun or moon, left empty for the portrait and
#          headline below the band;
#   right  one far headland, and the PMT on its pole in the foreground.
# Large smooth shapes, soft gradient shading, no outlines, no patterns.
import os, sys

OUT = sys.argv[1]
W, H = 1600, 560
HORIZON = 392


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


def vgrad(gid, top, bottom, x2='0', y2='1'):
    return (f'    <linearGradient id="{gid}" x1="0" y1="0" x2="{x2}" y2="{y2}">\n'
            f'      <stop offset="0" style="stop-color: {top}"/>\n'
            f'      <stop offset="1" style="stop-color: {bottom}"/>\n'
            f'    </linearGradient>\n')


def blur(fid, sd, pad=20):
    return (f'    <filter id="{fid}" x="-{pad}%" y="-{pad}%" width="{100+2*pad}%" height="{100+2*pad}%">\n'
            f'      <feGaussianBlur stdDeviation="{sd}"/>\n    </filter>\n')


# ------------------------------------------------------------------ sky
svg('sky',
    '  <rect width="1600" height="560" fill="url(#k-sky)"/>\n'
    '  <rect x="-200" y="200" width="2000" height="260" fill="url(#k-sky-bloom)"/>\n',
    'Far: the sky, a soft gradient from its top colour down to a pale,\n'
    'bright horizon. Colours per theme: index.css, --k-sky-*.',
    f'    <linearGradient id="k-sky" x1="0" y1="0" x2="0" y2="{HORIZON}" gradientUnits="userSpaceOnUse">\n'
    f'      <stop offset="0" style="stop-color: {v("sky-top")}"/>\n'
    f'      <stop offset="0.6" style="stop-color: {v("sky-mid")}"/>\n'
    f'      <stop offset="1" style="stop-color: {v("sky-horizon")}"/>\n'
    '    </linearGradient>\n'
    '    <radialGradient id="k-sky-bloom" cx="0.5" cy="1" r="0.6">\n'
    f'      <stop offset="0" style="stop-color: {v("sky-bloom")}; stop-opacity: 0.7"/>\n'
    f'      <stop offset="1" style="stop-color: {v("sky-bloom")}; stop-opacity: 0"/>\n'
    '    </radialGradient>\n')


# ------------------------------------------------------------------ clouds
def cloud(cx, base, w, h):
    """A cumulus as one smooth silhouette: a few large rounds on a flat
    base, filled with one vertical gradient (lit top, shaded base)."""
    r1, r2, r3 = h * 0.55, h * 0.8, h * 0.6
    return (f'    <g>\n'
            f'      <ellipse cx="{cx}" cy="{base}" rx="{w/2:.0f}" ry="{h*0.22:.0f}"/>\n'
            f'      <circle cx="{cx - w*0.24:.0f}" cy="{base - r1*0.55:.0f}" r="{r1:.0f}"/>\n'
            f'      <circle cx="{cx + w*0.02:.0f}" cy="{base - r2*0.6:.0f}" r="{r2:.0f}"/>\n'
            f'      <circle cx="{cx + w*0.26:.0f}" cy="{base - r3*0.5:.0f}" r="{r3:.0f}"/>\n'
            f'    </g>\n')


svg('clouds',
    '  <g filter="url(#k-cloud-soft)" fill="url(#k-cloud)">\n'
    + cloud(250, 300, 300, 74)
    + cloud(1430, 318, 240, 60)
    + '  </g>\n'
    '  <g filter="url(#k-cloud-far)" fill="url(#k-cloud)" opacity="0.75">\n'
    + cloud(700, 246, 150, 36)
    + cloud(1500, 214, 130, 30)
    + '  </g>\n',
    'Far: four white cumulus, each one smooth silhouette lit from above and\n'
    'shaded toward its base. Softened in the file (static).',
    '    <linearGradient id="k-cloud" x1="0" y1="0" x2="0" y2="1">\n'
    f'      <stop offset="0" style="stop-color: {v("cloud-lit")}"/>\n'
    f'      <stop offset="0.6" style="stop-color: {v("cloud-core")}"/>\n'
    f'      <stop offset="1" style="stop-color: {v("cloud-shade")}"/>\n'
    '    </linearGradient>\n'
    + blur('k-cloud-soft', 3, 10) + blur('k-cloud-far', 6, 20))

# ------------------------------------------------------------------ sea
svg('sea',
    f'  <rect x="-20" y="{HORIZON}" width="1640" height="{H-HORIZON}" fill="url(#k-sea)"/>\n'
    f'  <rect x="-20" y="{HORIZON-1}" width="1640" height="2" style="fill: {v("sky-horizon")}"/>\n',
    'Middle: the calm sea across the frame, pale at the horizon and deeper\n'
    'toward the shore. The light\'s sparkle is SeaGlint (SunMoon.tsx).',
    f'    <linearGradient id="k-sea" x1="0" y1="{HORIZON}" x2="0" y2="520" gradientUnits="userSpaceOnUse">\n'
    f'      <stop offset="0" style="stop-color: {v("sea-far")}"/>\n'
    f'      <stop offset="0.35" style="stop-color: {v("sea")}"/>\n'
    f'      <stop offset="1" style="stop-color: {v("sea-near")}"/>\n'
    '    </linearGradient>\n')

# ------------------------------------------------------------------ headland
svg('headland',
    f'  <path d="M1150 {HORIZON+2}C1230 {HORIZON-14} 1290 {HORIZON-40} 1370 {HORIZON-54}'
    f'C1440 {HORIZON-66} 1500 {HORIZON-58} 1560 {HORIZON-44}C1600 {HORIZON-36} 1630 {HORIZON-30} 1640 {HORIZON-28}'
    f'V{HORIZON+2}z" fill="url(#k-headland)" filter="url(#k-headland-soft)"/>\n',
    'Far: one headland on the right, across the water, pale with distance\n'
    'and softened in the file.',
    vgrad('k-headland', v('headland-lit'), v('headland')) + blur('k-headland-soft', 1.2, 5))

# ------------------------------------------------------------------ haze
svg('haze-far',
    f'  <rect x="-20" y="{HORIZON-80}" width="1640" height="140" fill="url(#k-haze)"/>\n',
    'Haze along the horizon, between the far plane and the cluster.',
    f'    <linearGradient id="k-haze" x1="0" y1="{HORIZON-80}" x2="0" y2="{HORIZON+60}" gradientUnits="userSpaceOnUse">\n'
    f'      <stop offset="0" style="stop-color: {v("haze")}; stop-opacity: 0"/>\n'
    f'      <stop offset="0.6" style="stop-color: {v("haze")}; stop-opacity: 0.55"/>\n'
    f'      <stop offset="1" style="stop-color: {v("haze")}; stop-opacity: 0"/>\n'
    '    </linearGradient>\n')


# ------------------------------------------------------------------ the cluster
def block_defs(prefix, wall):
    # Lit from the right (the sun's side): a face gradient and a darker
    # left side.
    return (vgrad(f'{prefix}-face', mix(v(wall), v('lit'), 80), mix(v(wall), v('shade'), 88))
            + vgrad(f'{prefix}-side', mix(v(wall), v('shade'), 78), mix(v(wall), v('shade'), 70)))


def block(prefix, x, top, w, wall, side=18):
    return (f'    <rect x="{x}" y="{top}" width="{w}" height="{H-top}" fill="url(#{prefix}-face)"/>\n'
            f'    <rect x="{x}" y="{top}" width="{side}" height="{H-top}" fill="url(#{prefix}-side)"/>\n'
            f'    <rect x="{x-3}" y="{top-4}" width="{w+6}" height="6" rx="2" style="fill: {mix(v(wall), v("lit"), 55)}"/>\n')


# Back blocks and the mosque dome.
back_defs = block_defs('k-a', 'w1') + block_defs('k-c', 'w2')
back_defs += ('    <radialGradient id="k-dome" cx="0.68" cy="0.3" r="0.85">\n'
              f'      <stop offset="0" style="stop-color: {mix(v("dome"), v("lit"), 60)}"/>\n'
              f'      <stop offset="1" style="stop-color: {mix(v("dome"), v("shade"), 80)}"/>\n'
              '    </radialGradient>\n')
back = (block('k-c', -20, 352, 190, 'w2')
        + block('k-a', 150, 322, 200, 'w1')
        + f'    <path d="M222 324a36 36 0 0 1 72 0z" fill="url(#k-dome)"/>\n'
        f'    <rect x="256" y="276" width="4" height="12" rx="1" style="fill: {v("dome")}"/>\n'
        f'    <circle cx="258" cy="274" r="3" style="fill: {v("dome")}"/>\n')
# Windows: dark glass by day; about six lit at night (--k-lights).
WINS = [(20, 376), (76, 376), (20, 420), (190, 346), (250, 346), (310, 346), (190, 390), (310, 390)]
LIT = {(20, 376), (76, 376), (20, 420), (190, 346), (310, 346), (190, 390)}
wins = ''.join(f'    <rect x="{x}" y="{y}" width="16" height="20" rx="2"/>\n' for x, y in WINS)
lit = ''.join(f'    <rect x="{x}" y="{y}" width="16" height="20" rx="2"/>\n' for x, y in WINS if (x, y) in LIT)
back += (f'    <g style="fill: {v("glass")}">\n' + wins + '    </g>\n'
         f'    <g id="windows" style="fill: {v("window")}; opacity: var(--k-lights)">\n' + lit + '    </g>\n')
svg('rooftops-far', '  <g>\n' + back + '  </g>\n',
    'The cluster, back: two blocks in close warm neutrals, lit from the\n'
    'right, and a small mosque dome. Six windows light up at night.', back_defs)

# Front rooftop: one wide block, its parapet, the weather's fairy lights.
ROOF = 404
front_defs = block_defs('k-b', 'w2')
front = block('k-b', 60, ROOF, 460, 'w2', side=24)
front += f'  <rect x="57" y="{ROOF-4}" width="466" height="6" rx="2" style="fill: {mix(v("w2"), v("lit"), 50)}"/>\n'
front += '  <g id="fairy-lights">\n' + ''.join(
    f'    <circle class="{"accent" if k % 2 else "warm"}" cx="{80 + k*30}" cy="{ROOF + 10 + (4 if k % 2 else 0)}" r="2.5"/>\n' for k in range(15)) + '  </g>\n'
svg('rooftops-near', front,
    'The cluster, front: the rooftop we look across, with its lit parapet.\n'
    'Its foot fades into the page with the band.', front_defs)

# The water tank (one, in the cluster's warm family) and the cricket bat.
tank_defs = ('    <linearGradient id="k-tank-body" x1="0" y1="0" x2="1" y2="0">\n'
             f'      <stop offset="0" style="stop-color: {mix(v("tank"), v("shade"), 75)}"/>\n'
             f'      <stop offset="0.65" style="stop-color: {mix(v("tank"), v("lit"), 75)}"/>\n'
             f'      <stop offset="1" style="stop-color: {v("tank")}"/>\n'
             '    </linearGradient>\n')
tank = (f'  <g id="water-tank">\n'
        f'    <rect x="330" y="{ROOF-38}" width="46" height="36" rx="5" fill="url(#k-tank-body)"/>\n'
        f'    <ellipse cx="353" cy="{ROOF-38}" rx="23" ry="6" style="fill: {mix(v("tank"), v("lit"), 65)}"/>\n'
        f'  </g>\n'
        f'  <path id="cricket-bat" d="M386 {ROOF-2}l6-26 4 1-5 26zM392 {ROOF-28}l2-7 2 .6-2 7z" style="fill: {v("wood")}"/>\n')
svg('props-water-tank', tank, 'One water tank on the front rooftop, and a cricket bat leaning by it\n(the cricket egg).', tank_defs)

# The dish on the back block (the dish egg turns it).
svg('props-dish-tv',
    f'  <g style="fill: {v("dish")}">\n'
    f'    <g id="dish"><ellipse cx="176" cy="306" rx="14" ry="7" transform="rotate(-28 176 306)"/><rect x="174" y="308" width="3" height="12"/></g>\n'
    f'    <g id="tv"/>\n'
    f'  </g>\n',
    'A satellite dish on the back block (the dish egg turns it).')

# ------------------------------------------------------------------ chai stall
chai_defs = (vgrad('k-awning', mix('var(--accent)', v('lit'), 80), mix('var(--accent)', v('shade'), 82))
             + vgrad('k-counter', mix(v('wood'), v('lit'), 85), mix(v('wood'), v('shade'), 82))
             + '    <radialGradient id="k-bulb-glow">\n'
             f'      <stop offset="0" style="stop-color: {v("window")}; stop-opacity: 0.8"/>\n'
             f'      <stop offset="1" style="stop-color: {v("window")}; stop-opacity: 0"/>\n'
             '    </radialGradient>\n')
chai = (f'  <g id="chai-stall">\n'
        f'    <circle cx="460" cy="{ROOF-16}" r="40" fill="url(#k-bulb-glow)" style="opacity: var(--k-lights)"/>\n'
        f'    <path d="M402 {ROOF-48}h116l-8 12H410z" fill="url(#k-awning)"/>\n'
        f'    <rect x="410" y="{ROOF-36}" width="4" height="34" style="fill: {v("wood")}"/>\n'
        f'    <rect x="506" y="{ROOF-36}" width="4" height="34" style="fill: {v("wood")}"/>\n'
        f'    <rect x="422" y="{ROOF-20}" width="78" height="18" rx="3" fill="url(#k-counter)"/>\n'
        f'    <circle id="chai-bulb" cx="460" cy="{ROOF-30}" r="3.5" style="fill: {v("window")}"/>\n'
        f'  </g>\n'
        f'  <g id="chai-kettle" style="fill: {v("kettle")}">\n'
        f'    <path d="M430 {ROOF-20}c0-10 4-14 11-14s11 4 11 14z"/>\n'
        f'    <rect x="438" y="{ROOF-38}" width="6" height="4" rx="1.5"/>\n'
        f'    <path d="M452 {ROOF-28}l9-6 1.5 2.5-8 7z"/>\n'
        f'  </g>\n'
        f'  <g id="chai-cup" style="fill: {v("cup")}">\n'
        f'    <path d="M470 {ROOF-29}h13l-1.8 8h-9.4z"/>\n'
        f'    <rect x="469" y="{ROOF-21.5}" width="15" height="2" rx="1"/>\n'
        f'  </g>\n')
svg('props-chai', chai,
    'The chai stall on the front rooftop: an awning in the accent, a bulb\n'
    'lit at night, a counter with the kettle and a cup (the chai egg).', chai_defs)

# ------------------------------------------------------------------ rickshaw
rk_defs = (vgrad('k-rk-body', mix(v('rickshaw'), v('lit'), 78), mix(v('rickshaw'), v('shade'), 82))
           + vgrad('k-rk-top', mix(v('rickshaw-top'), v('lit'), 85), v('rickshaw-top')))
svg('props-rickshaw',
    f'  <g id="rickshaw-lane">\n'
    f'    <g id="rickshaw">\n'
    f'      <path d="M184 482v-16c0-12 8-20 20-20h40c10 0 15 6 17 13l7 23z" fill="url(#k-rk-body)"/>\n'
    f'      <path d="M192 448c2-8 8-12 16-12h36c8 0 12 4 14 10z" fill="url(#k-rk-top)"/>\n'
    f'      <path d="M200 452h22v14h-26z" style="fill: {v("glass")}"/>\n'
    f'      <circle cx="200" cy="484" r="7" style="fill: {v("tyre")}"/>\n'
    f'      <circle cx="252" cy="484" r="7" style="fill: {v("tyre")}"/>\n'
    f'    </g>\n  </g>\n',
    'A rickshaw parked at the foot of the cluster, in front of its wall (the\n'
    'rickshaw egg drives it).', rk_defs)

# ------------------------------------------------------------------ PMT, wires, crows
def quad(p0, c, p1, t):
    return ((1-t)**2*p0[0] + 2*(1-t)*t*c[0] + t*t*p1[0], (1-t)**2*p0[1] + 2*(1-t)*t*c[1] + t*t*p1[1])


POLE_X, ARM_Y = 1330, 292
pmt_defs = ('    <linearGradient id="k-pole" x1="0" y1="0" x2="1" y2="0">\n'
            f'      <stop offset="0" style="stop-color: {mix(v("pole"), v("shade"), 75)}"/>\n'
            f'      <stop offset="0.6" style="stop-color: {mix(v("pole"), v("lit"), 78)}"/>\n'
            f'      <stop offset="1" style="stop-color: {v("pole")}"/>\n'
            '    </linearGradient>\n'
            '    <linearGradient id="k-pmt-body" x1="0" y1="0" x2="1" y2="0">\n'
            f'      <stop offset="0" style="stop-color: {mix(v("pmt"), v("shade"), 75)}"/>\n'
            f'      <stop offset="0.6" style="stop-color: {mix(v("pmt"), v("lit"), 72)}"/>\n'
            f'      <stop offset="1" style="stop-color: {v("pmt")}"/>\n'
            '    </linearGradient>\n'
            '    <radialGradient id="k-pmt-glow">\n'
            f'      <stop offset="0" style="stop-color: {v("window")}; stop-opacity: 0.55"/>\n'
            f'      <stop offset="1" style="stop-color: {v("window")}; stop-opacity: 0"/>\n'
            '    </radialGradient>\n')
svg('props-pmt',
    f'  <g id="pmt">\n'
    f'    <circle id="pmt-glow" cx="{POLE_X}" cy="340" r="80" fill="url(#k-pmt-glow)" style="opacity: var(--k-lights)"/>\n'
    f'    <rect x="{POLE_X-5}" y="{ARM_Y-10}" width="10" height="{H-ARM_Y+10}" fill="url(#k-pole)"/>\n'
    f'    <rect x="{POLE_X-44}" y="{ARM_Y-3}" width="88" height="6" rx="2" fill="url(#k-pole)"/>\n'
    f'    <rect x="{POLE_X-30}" y="{ARM_Y+24}" width="60" height="44" rx="8" fill="url(#k-pmt-body)"/>\n'
    f'    <rect id="pmt-lamp" x="{POLE_X+12}" y="{ARM_Y+74}" width="14" height="6" rx="3" style="fill: {v("window")}; opacity: var(--k-lights)"/>\n'
    f'  </g>\n',
    'Near plane, right: the pole-mounted transformer (PMT), one clear object.\n'
    'At night its lamp is on and it glows softly (--k-lights); the\n'
    'load-shedding egg switches it off.', pmt_defs)

R0, RC, R1 = (POLE_X + 44, ARM_Y), (1500, 336), (1640, 316)
L0, LC, L1 = (POLE_X - 44, ARM_Y), (1170, 330), (1040, 300)
CROW = 'M0 0c7-9 18-10 25-3l7-1-6 4c0 7-9 11-18 10l-10 7 2-8z'
crows = ''
for t, flip in ((0.22, False), (0.58, True)):
    cx, cy = quad(R0, RC, R1, t)
    crows += f'    <path transform="translate({cx:.1f} {cy-14:.1f}){" scale(-1 1)" if flip else ""}" d="{CROW}"/>\n'
svg('props-crows-wire',
    '  <g id="wires">\n'
    f'  <g fill="none" style="stroke: {v("wire")}" stroke-width="1.6" stroke-linecap="round">\n'
    f'    <path d="M{R0[0]} {R0[1]}Q{RC[0]} {RC[1]} {R1[0]} {R1[1]}"/>\n'
    f'    <path d="M{R0[0]-20} {R0[1]+2}Q{RC[0]} {RC[1]+16} {R1[0]} {R1[1]+14}"/>\n'
    f'    <path d="M{L0[0]} {L0[1]}Q{LC[0]} {LC[1]} {L1[0]} {L1[1]}"/>\n'
    f'  </g>\n'
    f'  <g id="crows" style="fill: {v("crow")}">\n' + crows + '  </g>\n  </g>\n',
    'Three wires from the PMT\'s crossarm, two out to the right and one\n'
    'short span to the left, and two crows on the right-hand wire.')

# ------------------------------------------------------------------ kites
def kite(cx, cy, s, colour, idattr='', cls=''):
    a = f' id="{idattr}"' if idattr else ''
    c = f' class="{cls}"' if cls else ''
    return (f'  <g{a}{c}>\n'
            f'    <path d="M{cx} {cy-26*s}l{22*s} {30*s}-{22*s} {32*s}-{22*s}-{32*s}z" style="fill: {colour}"/>\n'
            f'    <path d="M{cx} {cy-26*s}l{22*s} {30*s}-{22*s} {32*s}z" style="fill: {v("shade")}" opacity="0.14"/>\n'
            f'  </g>\n')


svg('props-kite',
    '  <g id="kite-frame">\n'
    f'  <path id="kite-string" d="M560 284c-4 40-30 56-40 76s-24 28-34 40" fill="none" style="stroke: {v("wire")}" stroke-width="1.3" stroke-linecap="round" opacity="0.6"/>\n'
    + kite(560, 250, 1.0, 'var(--accent)', 'kite') + '  </g>\n'
    '  <g class="kite-extra">\n'
    f'  <path d="M760 230c-6 40-40 90-90 160" fill="none" style="stroke: {v("wire")}" stroke-width="1" opacity="0.45"/>\n'
    + kite(760, 212, 0.6, v('kite-2')) + '  </g>\n',
    'Kites: the main one in the accent (the kite egg) and, by day only, one\n'
    'smaller one (.kite-extra).')
print('ok')
