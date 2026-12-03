import animation from '../../assets/figma/animation-shukr-he.mp4'
import poster from '../../assets/figma/animation-shukr-he-poster.webp'
import { LoopVideo } from '../caseStudy/LoopVideo'

/* Full-bleed band: Figma stacks thirteen overlapping, clipped photographs behind
   the brushed "شکر ہے" wordmark, so it ships as one flattened export. */
export function ShukarHaiGallery() {
  return (
    <section className="mt-[200px]">
      <LoopVideo
        src={animation}
        poster={poster}
        label="Photographs of Shukar Hai meals being handed out, behind the Shukar Hai wordmark"
        className="h-auto w-full grayscale"
        width={1440}
        height={770}
      />
    </section>
  )
}
