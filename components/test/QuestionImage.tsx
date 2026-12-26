import images from '@/data/question-images.json'

type Pic = { src: string; w: number; h: number }
const PICS = images as Record<string, Pic>

/** The diagram, graph or table that goes with a past question, if it has one. Images live in /public/qimg. */
export function QuestionImage({ id, className = '' }: { id: string; className?: string }) {
  const pic = PICS[id]
  if (!pic) return null
  return (
    <figure className={`my-3 overflow-hidden rounded-md border border-border bg-white p-2 ${className}`}>
      {/* eslint-disable-next-line @next/next/no-img-element -- small static diagrams; sizes are known, so no layout shift */}
      <img
        src={pic.src}
        width={pic.w}
        height={pic.h}
        alt="Diagram for this question"
        loading="lazy"
        decoding="async"
        className="mx-auto h-auto max-h-80 w-auto max-w-full object-contain"
      />
    </figure>
  )
}

export function hasImage(id: string): boolean {
  return id in PICS
}
