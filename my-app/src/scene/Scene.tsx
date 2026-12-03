import { useMemo, useRef } from 'react'
import skySvg from './layers/sky.svg?raw'
import cloudsSvg from './layers/clouds.svg?raw'
import seaSvg from './layers/sea.svg?raw'
import skylineSvg from './layers/skyline-clifton.svg?raw'
import hazeFarSvg from './layers/haze-far.svg?raw'
import roofFarSvg from './layers/rooftops-far.svg?raw'
import hazeNearSvg from './layers/haze-near.svg?raw'
import streetSvg from './layers/street.svg?raw'
import roofNearSvg from './layers/rooftops-near.svg?raw'
import waterTankSvg from './layers/props-water-tank.svg?raw'
import stairDoorSvg from './layers/props-stair-door.svg?raw'
import dishTvSvg from './layers/props-dish-tv.svg?raw'
import chaiSvg from './layers/props-chai.svg?raw'
import washingLineSvg from './layers/props-washing-line.svg?raw'
import stringLightsSvg from './layers/props-string-lights.svg?raw'
import crowsWireSvg from './layers/props-crows-wire.svg?raw'
import pmtSvg from './layers/props-pmt.svg?raw'
import kiteSvg from './layers/props-kite.svg?raw'
import rickshawSvg from './layers/props-rickshaw.svg?raw'
import { useTheme } from '../theme/context'
import { BODY_TRACK, BODY_TRACK_COMPACT, fitTrack, paletteVars } from '../theme/timeOfDay'
import { useCompact, useSceneFit } from './layout'
import { EidGreeting, SeaGlint, SunMoon } from './SunMoon'
import { Particles } from './Particles'
import { WeatherCanvas } from './weather/WeatherCanvas'
import { WeatherVeils } from './weather/WeatherVeils'
import { SceneEggs } from '../eggs/scene/SceneEggs'

/* The scene: a Karachi street seen from above the rooftops, by day in the
   light theme and by night in the dark one.

   Each layer is its own SVG in ./layers, all on one 1600 x 560 frame and
   inlined at build time, so Usaid can replace any of them with painted art
   (or a WebP of the same frame) under the same name. Colours are CSS
   variables per scene (index.css, --k-*), so one file serves both.

   Three depth planes, paler and softer toward the back, haze between them:
   - far: sky, the sun with its rays or the moon, clouds, the sea with the
     light's sparkle on it, and Clifton's towers on the shore;
   - middle: the neighbourhood's rooftops and water tanks, then the shop
     row across the street, the chai stall and the rickshaw;
   - near: the PMT on its pole, the wires and crows, and the parapets of
     the roof we stand on, which the band fades into the page.
   A static grain lies over the whole band; a few particles (dust by day,
   fireflies at night) drift over the roofs; weather sits on top. */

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

const STREET_PROPS = [chaiSvg, stairDoorSvg, dishTvSvg, waterTankSvg, washingLineSvg, stringLightsSvg, rickshawSvg]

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
  const { palette, weather, night } = useTheme()
  const vars = useMemo(() => paletteVars(palette), [palette])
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
      style={vars}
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
        <Layer id="skyline-clifton" svg={skylineSvg} />
        <Layer id="haze-far" svg={hazeFarSvg} />
        <WeatherCanvas />
        <Layer id="props-kite" svg={kiteSvg} />
        <Layer id="rooftops-far" svg={roofFarSvg} />
        <Layer id="haze-near" svg={hazeNearSvg} />
        <Layer id="street" svg={streetSvg} />
        {STREET_PROPS.map((svg, i) => (
          <Layer key={i} id={`props-${i}`} svg={svg} />
        ))}
        <Layer id="props-crows-wire" svg={crowsWireSvg} />
        <Layer id="props-pmt" svg={pmtSvg} />
        <Layer id="rooftops-near" svg={roofNearSvg} />
        <Particles />
        <WeatherVeils />
        <div aria-hidden="true" className="scene-grain pointer-events-none absolute inset-0" />
        <EidGreeting track={track} />
        <SceneEggs />
      </div>
    </div>
  )
}
