import { EggTracker } from '../../eggs/EggTracker'

/* Sketch mode's own part of the dock (shared/SiteDock.tsx), after its
   divider: the egg tracker. Everything else in the dock (the tone, the
   pencil, the weather, Inspect, Critique, the shortcuts) is the same in
   every mode; the eggs are sketch's alone. */

export function SketchDockExtras() {
  return <EggTracker />
}
