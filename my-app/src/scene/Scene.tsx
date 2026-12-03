import { useMemo, useRef } from 'react'
import skySvg from './layers/sky.svg?raw'
import cloudsSvg from './layers/clouds.svg?raw'
import seaSvg from './layers/sea.svg?raw'
import skylineSvg from './layers/skyline-clifton.svg?raw'
import hazeFarSvg from './layers/haze-far.svg?raw'
import roofFarSvg from './layers/rooftops-far.svg?raw'
import hazeNearSvg from './layers/haze-near.svg?raw'
import roofNearSvg from './layers/rooftops-near.svg?raw'
import waterTankSvg from './layers/props-water-tank.svg?raw'
import stairDoorSvg from './layers/props-stair-door.svg?raw'
import dishTvSvg from './layers/props-dish-tv.svg?raw'
import chaiSvg from './layers/props-chai.svg?raw'
import washingLineSvg from './layers/props-washing-line.svg?raw'
import crowsWireSvg from './layers/props-crows-wire.svg?raw'
import kiteSvg from './layers/props-kite.svg?raw'
import rickshawSvg from './layers/props-rickshaw.svg?raw'
import { useTheme } from '../theme/context'
import { BODY_TRACK, BODY_TRACK_COMPACT, fitTrack, paletteVars } from '../theme/timeOfDay'
import { useCompact, useSceneFit } from './layout'
import { EidGreeting, RoofLight, SeaGlint, SunMoon } from './SunMoon'
import { Particles } from './Particles'
import { WeatherCanvas } from './weather/WeatherCanvas'
import { WeatherVeils } from './weather/WeatherVeils'
import { SceneEggs } from '../eggs/scene/SceneEggs'

/* The rooftop scene: Karachi at whatever hour the visitor is in.

   Each layer is its own SVG in ./layers, all on one 1600 x 560 frame and
   inlined at build time, so Usaid can replace any of them with a Figma
   export of the same name and frame. Layers paint in currentColor; the
   engine sets that colour per layer from the time-of-day palette.

   Three depth planes, paler and softer toward the back:
   - far: sky, sun or moon (the one light source, with its glow), soft
     clouds, the sea with the light's path across it, and the Clifton
     skyline, pre-blurred in their own files;
   - middle: the neighbourhood's rooftops;
   - near: the three roofs, the chai roof in the middle as the focal point,
     and the props, darkest and sharpest, with the light washing along
     the roof line.
   Haze in the horizon colour sits between the planes, and a static grain
   lies over the whole band. A few particles (dust by day, fireflies at
   night) drift over the roofs. Weather particles fall between far and middle,
   the weather veils over everything. */

function Layer({ svg, color, id }: { svg: string; color: string; id: string }) {
  return (
    <div
      aria-hidden="true"
      data-layer={id}
      // Art only: clicks pass through to the sun and the egg hotspots.
      className="scene-layer pointer-events-none absolute inset-0"
      style={{ color }}
      dangerouslySetInnerHTML={{ __html: svg }}
    />
  )
}

const PROPS = [waterTankSvg, stairDoorSvg, dishTvSvg, chaiSvg, washingLineSvg, crowsWireSvg, kiteSvg, rickshawSvg]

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
        <Layer id="sky" svg={skySvg} color="var(--scene-sky-top)" />
        <SunMoon track={track} />
        <Layer id="clouds" svg={cloudsSvg} color="var(--scene-sky-horizon)" />
        <Layer id="sea" svg={seaSvg} color="var(--scene-sea)" />
        <SeaGlint track={track} />
        <Layer id="skyline-clifton" svg={skylineSvg} color="var(--scene-skyline)" />
        <Layer id="haze-far" svg={hazeFarSvg} color="var(--scene-sky-horizon)" />
        <WeatherCanvas />
        <Layer id="rooftops-far" svg={roofFarSvg} color="var(--scene-roof-far)" />
        <Layer id="haze-near" svg={hazeNearSvg} color="var(--scene-sky-horizon)" />
        <Layer id="rooftops-near" svg={roofNearSvg} color="var(--scene-roof-near)" />
        <RoofLight track={track} />
        {PROPS.map((svg, i) => (
          <Layer key={i} id={`props-${i}`} svg={svg} color="var(--scene-props)" />
        ))}
        <Particles />
        <WeatherVeils />
        <div aria-hidden="true" className="scene-grain pointer-events-none absolute inset-0" />
        <EidGreeting track={track} />
        <SceneEggs />
      </div>
    </div>
  )
}
