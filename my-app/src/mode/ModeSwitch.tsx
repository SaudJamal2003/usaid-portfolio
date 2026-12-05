import { Moon, Pencil, Sun, type LucideIcon } from 'lucide-react'
import { useClientState } from '../lib/hydration'
import { useMode } from './context'
import { sketchTried, type SiteMode } from './mode'

/* The three-way switch, in the dock in every mode: sun (light), moon
   (dark), pencil (sketch), the current one pressed. Sun and moon sit
   together as a pair; the pencil stands apart behind a hairline, in the
   accent, because it is a different kind of switch: a whole other site,
   not a colour scheme.

   Until sketch mode has been tried once, the pencil wiggles every 8 s (the
   dock's note points at it). Both stop for good once it is used (mode.ts,
   SKETCH_TRIED_KEY). No wiggle with reduced motion (index.css). */

const OPTIONS: { mode: SiteMode; label: string; Icon: LucideIcon }[] = [
  { mode: 'light', label: 'Light mode', Icon: Sun },
  { mode: 'dark', label: 'Dark mode', Icon: Moon },
]

/** 40px on phones, 44px from 640. */
const BUTTON =
  'relative grid size-10 place-items-center rounded-full text-ink-2 transition-[background-color,color] duration-[var(--duration-hover)] hover:text-ink aria-pressed:bg-raised aria-pressed:text-ink sm:size-11'

export function ModeSwitch() {
  const { mode, setMode, loading } = useMode()
  // The server can't know; the wiggle starts after hydration.
  const [untried] = useClientState(false, () => !sketchTried())
  const nudging = untried && mode !== 'sketch'

  return (
    <div role="group" aria-label="Site mode" className="relative flex items-center">
      {OPTIONS.map(({ mode: option, label, Icon }) => (
        <button
          key={option}
          type="button"
          aria-pressed={mode === option}
          aria-label={label}
          title={label}
          data-mode-option={option}
          className={BUTTON}
          onClick={() => void setMode(option)}
        >
          <Icon size={18} strokeWidth={2} aria-hidden="true" />
        </button>
      ))}
      <span aria-hidden="true" className="mx-0.5 h-5 w-px bg-hairline-strong" />
      <button
        type="button"
        aria-pressed={mode === 'sketch'}
        aria-label="Sketch mode"
        title="Sketch mode"
        aria-busy={loading || undefined}
        data-mode-option="sketch"
        className={`mode-pencil ${BUTTON} !text-accent-text hover:bg-accent-tint aria-pressed:!bg-ink aria-pressed:!text-bg`}
        {...(nudging && { 'data-wiggle': '' })}
        onClick={() => void setMode('sketch')}
      >
        <Pencil size={17} strokeWidth={2.25} aria-hidden="true" />
      </button>
    </div>
  )
}
