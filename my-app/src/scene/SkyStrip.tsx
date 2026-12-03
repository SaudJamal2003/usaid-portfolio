/* Case study pages get the dock and a thin strip of the same sky, never the
   full scene: the work stays in front. The colours follow the theme. */
export function SkyStrip() {
  return (
    <div
      aria-hidden="true"
      className="h-3 w-full"
      style={{ background: 'linear-gradient(to right, var(--k-sky-top), var(--k-sky-horizon))' }}
    />
  )
}
