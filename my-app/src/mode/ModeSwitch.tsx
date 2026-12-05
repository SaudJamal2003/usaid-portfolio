import { Moon, Pencil, Sun } from 'lucide-react'
import { DockButton } from '../components/shared/DockButton'
import { useClientState } from '../lib/hydration'
import { useMode } from './context'
import { sketchTried } from './mode'

/* The dock's two switches, the same in every mode.

   - Sun and moon: light or dark, for every mode (sketch: its day or night
     scene). A group of two pressed buttons; N swaps them.
   - The pencil: sketch on or off. It stands apart behind a hairline, in the
     accent, because it is a different kind of switch: a whole other look,
     not a colour scheme.

   Until sketch mode has been tried once, the pencil wiggles every 8 s (the
   dock's note points at it). Both stop for good once it is used (mode.ts,
   SKETCH_TRIED_KEY). No wiggle with reduced motion (index.css). */

export function ToneSwitch() {
  const { tone, setTone } = useMode()
  return (
    <div role="group" aria-label="Light or dark" className="flex items-center">
      <DockButton label="Light" shortcut="N" aria-pressed={tone === 'light'} onClick={() => void setTone('light')}>
        <Sun size={18} strokeWidth={2} aria-hidden="true" />
      </DockButton>
      <DockButton label="Dark" shortcut="N" aria-pressed={tone === 'dark'} onClick={() => void setTone('dark')}>
        <Moon size={18} strokeWidth={2} aria-hidden="true" />
      </DockButton>
    </div>
  )
}

export function SketchSwitch() {
  const { mode, setSketch, loading } = useMode()
  const on = mode === 'sketch'
  // The server can't know; the wiggle starts after hydration.
  const [untried] = useClientState(false, () => !sketchTried())
  return (
    <DockButton
      label="Sketch mode"
      aria-pressed={on}
      aria-busy={loading || undefined}
      data-mode-option="sketch"
      className="mode-pencil !text-accent-text hover:bg-accent-tint aria-pressed:!bg-ink aria-pressed:!text-bg"
      {...(untried && !on && { 'data-wiggle': '' })}
      onClick={() => void setSketch(!on)}
    >
      <Pencil size={17} strokeWidth={2.25} aria-hidden="true" />
    </DockButton>
  )
}
