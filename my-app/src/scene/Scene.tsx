import { useMemo, useRef } from 'react'
import skySvg from './layers/sky.svg?raw'
import cloudsSvg from './layers/clouds.svg?raw'
import seaSvg from './layers/sea.svg?raw'
import headlandSvg from './layers/headland.svg?raw'
import hazeFarSvg from './layers/haze-far.svg?raw'
import roofFarSvg from './layers/rooftops-far.svg?raw'
import roofNearSvg from './layers/rooftops-near.svg?raw'
import waterTankSvg from './layers/props-water-tank.svg?raw'
import dishTvSvg from './layers/props-dish-tv.svg?raw'
import chaiSvg from './layers/props-chai.svg?raw'
import crowsWireSvg from './layers/props-crows-wire.svg?raw'
import pmtSvg from './layers/props-pmt.svg?raw'
import kiteSvg from './layers/props-kite.svg?raw'
import { useTheme } from '../theme/context'
import { BODY_TRACK, BODY_TRACK_COMPACT, fitTrack } from '../theme/timeOfDay'
import { useCompact, useSceneFit } from './layout'
import { EidGreeting, SeaGlint, SunMoon } from './SunMoon'
import { WeatherCanvas } from './weather/WeatherCanvas'
import { WeatherVeils } from './weather/WeatherVeils'
import { SceneEggs } from '../eggs/scene/SceneEggs'

/* The scene: Karachi by the sea, seen from a rooftop: the day in the light
   theme, the night in the dark one. Calm on purpose: one cluster on the
   left, the sea across the middle, one headland on the right, one light.

   Each layer is its own SVG in ./layers, all on one 1600 x 560 frame and
   inlined at build time, so Usaid can replace any of them with painted art
   (or a WebP of the same frame) under the same name. Colours are CSS
   variables per theme (index.css, --k-*), so one file serves both.

   Three depth planes, haze between far and near:
   - far: sky, the sun with its rays or the moon, four clouds, the sea with
     the light's sparkle, the headland;
   - near left: the cluster (two back blocks and a mosque dome, the front
     rooftop with its water tank and chai stall, a parked rickshaw);
   - near right: the PMT on its pole, three wires, two crows.
   A static grain lies over the band; weather sits on top. */

function Layer({ svg, color, id }: { svg: string; color?: string; id: string }) {
  return (
    <div
      aria-hidden="true"
      data-layer={id}
      // Art only: clicks pass through to the sun and the egg hotspots.
      className="scene-layer pointer-events-none absolute inset-0"
      style={color ? { color } : undefined}
      dangerouslySetInnerHTML={{ __html: svg }}
    />
  )
}

/* props-rickshaw.svg stays in layers/ for a painted swap, but the calm
   composition has no street for it, so it is not drawn. */
const CLUSTER_PROPS = [
  { id: 'props-water-tank', svg: waterTankSvg },
  { id: 'props-dish-tv', svg: dishTvSvg },
  { id: 'props-chai', svg: chaiSvg },
]

export function Scene({ className = '' }: { className?: string }) {
  // Pre-rendered pages (scripts/prerender.mjs) get the empty band: the art
  // and its colours depend on the visitor's clock and arrive with the app.
  if (import.meta.env.SSR) return <SceneBand className={className} />
  return <LiveScene className={className} />
}

const sceneClass = (className: string) =>
  `scene overflow-hidden ${/\b(absolute|fixed|sticky)\b/.test(className) ? '' : 'relative'} ${className}`

function SceneBand({ className }: { className: string }) {
  return <div className={sceneClass(className)} role="presentation" />
}

function LiveScene({ className }: { className: string }) {
  const { weather, night } = useTheme()
  const frameRef = useRef<HTMLDivElement>(null)
  const compact = useCompact()
  const { scale, top } = useSceneFit(frameRef)
  // The sun's track for this layout, its peak kept inside the band.
  const track = useMemo(
    () => fitTrack(compact ? BODY_TRACK_COMPACT : BODY_TRACK, scale, top, 0),
    [compact, scale, top],
  )

  return (
    <div
      // Positioned by the caller (the hero pins it behind its content);
      // relative only when no position is given.
      className={sceneClass(className)}
      data-weather={weather}
      data-night={night}
      // The scene is decoration plus a few controls (the sun, later the
      // eggs); those carry their own labels.
      role="presentation"
    >
      {/* The frame: full width, except on ultrawide screens, where it stops
          at 1600 x 512 (so at most 48 units of sky are cropped) and its sides
          fade into the sky colour behind it (index.css, .scene-frame). */}
      <div ref={frameRef} className="scene-frame">
        <Layer id="sky" svg={skySvg} />
        <SunMoon track={track} />
        <Layer id="clouds" svg={cloudsSvg} />
        <Layer id="sea" svg={seaSvg} />
        <SeaGlint track={track} />
        <Layer id="headland" svg={headlandSvg} />
        <Layer id="haze-far" svg={hazeFarSvg} />
        <WeatherCanvas />
        <Layer id="props-kite" svg={kiteSvg} />
        <Layer id="rooftops-far" svg={roofFarSvg} />
        <Layer id="rooftops-near" svg={roofNearSvg} />
        {CLUSTER_PROPS.map((layer) => (
          <Layer key={layer.id} {...layer} />
        ))}
        <Layer id="props-crows-wire" svg={crowsWireSvg} />
        <Layer id="props-pmt" svg={pmtSvg} />
        <WeatherVeils />
        <div aria-hidden="true" className="scene-grain pointer-events-none absolute inset-0" />
        <EidGreeting track={track} />
        <SceneEggs />
      </div>
    </div>
  )
}
