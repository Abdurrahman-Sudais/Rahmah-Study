import images from '@/data/question-images.json'
import { ZoomImage } from '@/components/ui/ZoomImage'

type Pic = { src: string; w: number; h: number }
const PICS = images as Record<string, Pic>

/** The diagram, graph or table that goes with a past question, if it has one. Images live in /public/qimg. */
export function QuestionImage({ id, className = '' }: { id: string; className?: string }) {
  const pic = PICS[id]
  if (!pic) return null
  return <ZoomImage src={pic.src} w={pic.w} h={pic.h} alt="Diagram for this question" className={className} />
}

export function hasImage(id: string): boolean {
  return id in PICS
}
