import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react'
import { CloudFog, CloudRain, CloudSun, Highlighter, Keyboard, Ruler, SlidersHorizontal, type LucideIcon } from 'lucide-react'
import { WEATHERS, WEATHER_LABEL, type Weather } from '../../theme/weather'
import { useTools, type Tool } from '../../tools/context'
import { ChromeButton, CHROME_ITEM } from './ChromeButton'

/* The header's tools, the same in every mode: the weather (with its name
   showing), Inspect, Critique, and the keyboard shortcuts with their off
   switch. From 1024px they sit in the bar; between 768 and 1024 they fold
   into one Tools menu; on phones they are in the header's sheet
   (ToolsPanel, in both). */

const WEATHER_ICON: Record<Weather, LucideIcon> = {
  clear: CloudSun,
  monsoon: CloudRain,
  haze: CloudFog,
}

const KEYS = [
  { key: 'N', what: 'Light or dark' },
  { key: 'W', what: 'Weather' },
  { key: 'I', what: 'Inspect' },
  { key: 'C', what: 'Critique' },
]

/** A small menu under a header control. Escape or a press outside closes it. */
function Popover({ open, onClose, label, align = 'center', children }: { open: boolean; onClose: () => void; label: string; align?: 'center' | 'end'; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (!open) return
    ref.current?.querySelector<HTMLElement>('button, a')?.focus()
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return
      onClose()
      ref.current?.parentElement?.querySelector<HTMLElement>(':scope > button')?.focus()
    }
    const onDown = (e: PointerEvent) => {
      if (!ref.current?.parentElement?.contains(e.target as Node)) onClose()
    }
    document.addEventListener('keydown', onKey)
    document.addEventListener('pointerdown', onDown)
    return () => {
      document.removeEventListener('keydown', onKey)
      document.removeEventListener('pointerdown', onDown)
    }
  }, [open, onClose])
  if (!open) return null
  const place = align === 'end' ? 'right-0' : 'left-1/2 -translate-x-1/2'
  return (
    <div
      ref={ref}
      role="group"
      aria-label={label}
      className={`absolute top-[calc(100%+12px)] ${place} z-[var(--z-tracker)] flex min-w-[220px] flex-col gap-1 rounded-[20px] border border-[var(--chrome-line)] bg-surface p-2 text-ink shadow-[var(--chrome-shadow)]`}
    >
      {children}
    </div>
  )
}

export function WeatherMenu() {
  const { weather, setWeather } = useTools()
  const [open, setOpen] = useState(false)
  const close = useCallback(() => setOpen(false), [])
  const Icon = WEATHER_ICON[weather]
  return (
    <div className="relative">
      <ChromeButton label={`Weather: ${WEATHER_LABEL[weather]}`} shortcut="W" aria-expanded={open} data-dock="weather" onClick={() => setOpen((o) => !o)}>
        <Icon size={18} strokeWidth={1.75} aria-hidden="true" />
        <span aria-hidden="true">{WEATHER_LABEL[weather]}</span>
      </ChromeButton>
      <Popover open={open} onClose={close} label="Weather">
        {WEATHERS.map((option) => {
          const OptionIcon = WEATHER_ICON[option]
          return (
            <button
              key={option}
              type="button"
              aria-pressed={weather === option}
              className={`${CHROME_ITEM} justify-start`}
              onClick={() => {
                setWeather(option)
                setOpen(false)
              }}
            >
              <OptionIcon size={18} strokeWidth={1.75} aria-hidden="true" />
              {WEATHER_LABEL[option]}
            </button>
          )
        })}
      </Popover>
    </div>
  )
}

function ToolButton({ tool: mine, label, shortcut, Icon }: { tool: Exclude<Tool, null>; label: string; shortcut: string; Icon: LucideIcon }) {
  const { tool, setTool } = useTools()
  const on = tool === mine
  return (
    <ChromeButton label={label} shortcut={shortcut} aria-pressed={on} onClick={() => setTool(on ? null : mine)}>
      <Icon size={18} strokeWidth={1.75} aria-hidden="true" />
    </ChromeButton>
  )
}

export const InspectButton = () => <ToolButton tool="inspect" label="Inspect" shortcut="I" Icon={Ruler} />
export const CritiqueButton = () => <ToolButton tool="critique" label="Critique" shortcut="C" Icon={Highlighter} />

/** The single-key shortcuts' off switch and what they are. */
function ShortcutsSwitch({ id }: { id: string }) {
  const { shortcuts, setShortcuts } = useTools()
  return (
    <>
      <div className="flex items-center justify-between gap-4 px-2 pt-1">
        <p id={id} className="text-[15px] font-medium leading-6">
          Single-key shortcuts
        </p>
        <button
          type="button"
          role="switch"
          aria-checked={shortcuts}
          aria-labelledby={id}
          onClick={() => setShortcuts(!shortcuts)}
          className="inline-flex h-11 min-w-14 items-center justify-center rounded-full border border-hairline-strong px-3 text-[15px] font-medium transition-colors duration-[var(--duration-hover)] hover:bg-raised"
        >
          {shortcuts ? 'On' : 'Off'}
        </button>
      </div>
      <dl className={`flex flex-col gap-1 px-2 pb-1 text-[15px] leading-6 ${shortcuts ? 'text-ink-2' : 'text-ink-3'}`}>
        {KEYS.map((k) => (
          <div key={k.key} className="flex items-baseline gap-3">
            <dt>
              <kbd className="inline-grid h-6 min-w-6 place-items-center rounded-[6px] border border-hairline-strong px-1.5 font-sans text-[13px] font-semibold text-ink">{k.key}</kbd>
            </dt>
            <dd>{k.what}</dd>
          </div>
        ))}
      </dl>
    </>
  )
}

export function ShortcutsMenu() {
  const [open, setOpen] = useState(false)
  const close = useCallback(() => setOpen(false), [])
  return (
    <div className="relative">
      <ChromeButton label="Keyboard shortcuts" aria-expanded={open} onClick={() => setOpen((o) => !o)}>
        <Keyboard size={18} strokeWidth={1.75} aria-hidden="true" />
      </ChromeButton>
      <Popover open={open} onClose={close} label="Keyboard shortcuts" align="end">
        <ShortcutsSwitch id="bar-shortcuts" />
      </Popover>
    </div>
  )
}

const PANEL_ITEM =
  'inline-flex h-12 min-w-0 flex-1 items-center justify-center gap-2 rounded-[14px] border border-hairline px-3 text-[15px] font-medium text-ink-2 [&>svg]:shrink-0 ' +
  'transition-colors duration-[var(--duration-hover)] hover:text-ink aria-pressed:border-hairline-strong aria-pressed:bg-raised aria-pressed:text-ink'

function PanelGroup({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div role="group" aria-label={label} className="flex flex-col gap-2">
      <p aria-hidden="true" className="text-[14px] font-medium leading-5 text-ink-2">
        {label}
      </p>
      <div className="flex gap-2">{children}</div>
    </div>
  )
}

/** Every tool with its name in words, for the Tools menu and the phone
    sheet. Picking Inspect or Critique calls `onPick` (they take over the
    page, so the menu gets out of the way). */
export function ToolsPanel({ onPick, shortcuts = true }: { onPick: () => void; shortcuts?: boolean }) {
  const { weather, setWeather, tool, setTool } = useTools()
  const pick = (next: Exclude<Tool, null>) => {
    setTool(tool === next ? null : next)
    onPick()
  }
  return (
    <div className="flex flex-col gap-4">
      <PanelGroup label="Weather">
        {WEATHERS.map((option) => {
          const Icon = WEATHER_ICON[option]
          return (
            <button key={option} type="button" aria-pressed={weather === option} onClick={() => setWeather(option)} className={PANEL_ITEM}>
              <Icon size={18} strokeWidth={1.75} aria-hidden="true" />
              {WEATHER_LABEL[option]}
            </button>
          )
        })}
      </PanelGroup>
      <PanelGroup label="Tools">
        <button type="button" aria-pressed={tool === 'inspect'} aria-keyshortcuts="I" onClick={() => pick('inspect')} className={PANEL_ITEM}>
          <Ruler size={18} strokeWidth={1.75} aria-hidden="true" />
          Inspect
        </button>
        <button type="button" aria-pressed={tool === 'critique'} aria-keyshortcuts="C" onClick={() => pick('critique')} className={PANEL_ITEM}>
          <Highlighter size={18} strokeWidth={1.75} aria-hidden="true" />
          Critique
        </button>
      </PanelGroup>
      {shortcuts && (
        <div className="-mx-2 border-t border-hairline pt-2">
          <ShortcutsSwitch id="panel-shortcuts" />
        </div>
      )}
    </div>
  )
}

/** 768 to 1024px: the tools folded into one menu. W opens it. */
export function ToolsMenu() {
  const [open, setOpen] = useState(false)
  const close = useCallback(() => setOpen(false), [])
  return (
    <div className="relative">
      <ChromeButton label="Tools" shortcut="W" aria-expanded={open} data-dock="weather" onClick={() => setOpen((o) => !o)}>
        <SlidersHorizontal size={18} strokeWidth={1.75} aria-hidden="true" />
        <span aria-hidden="true">Tools</span>
      </ChromeButton>
      <Popover open={open} onClose={close} label="Tools" align="end">
        <div className="w-[340px] p-2">
          <ToolsPanel onPick={close} />
        </div>
      </Popover>
    </div>
  )
}
