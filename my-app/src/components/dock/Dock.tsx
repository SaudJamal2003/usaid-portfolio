import { EggTracker } from '../../eggs/EggTracker'

/* Sketch mode's own item in the header: the egg tracker (in the bar from
   768px, in the phone sheet below that). */
export function SketchHeaderExtras({ inline = false }: { inline?: boolean }) {
  return <EggTracker inline={inline} />
}
