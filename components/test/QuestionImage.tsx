'use client'
import { useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import images from '@/data/question-images.json'
import { Icon } from '@/components/ui/Icon'

type Pic = { src: string; w: number; h: number }
const PICS = images as Record<string, Pic>

/**
 * The diagram, graph or table that goes with a past question, if it has one. Images live in /public/qimg.
 * It fills the card's width so small scans are readable, and a tap opens it full screen, where a tap (or a pinch)
 * zooms in. The full-screen view is put at the end of the page, outside the question, so swiping around a zoomed
 * picture never flips to the next question.
 */
export function QuestionImage({ id, className = '' }: { id: string; className?: string }) {
  const pic = PICS[id]
  const ref = useRef<HTMLDialogElement>(null)
  const [open, setOpen] = useState(false)
  const [zoomed, setZoomed] = useState(false)
  if (!pic) return null
  const show = () => {
    setOpen(true)
    setZoomed(false)
    requestAnimationFrame(() => ref.current?.showModal())
  }
  const close = () => ref.current?.close()
  return (
    <>
      <button
        type="button"
        onClick={show}
        className={`my-3 block w-full overflow-hidden rounded-md border border-border bg-white p-2 ${className}`}
        aria-label="Diagram for this question. Tap to open it full screen."
      >
        {/* eslint-disable-next-line @next/next/no-img-element -- small static diagrams; sizes are known, so no layout shift */}
        <img src={pic.src} width={pic.w} height={pic.h} alt="" loading="lazy" decoding="async" className="mx-auto block h-auto max-h-80 w-full object-contain" />
        <span className="mt-1 flex items-center justify-center gap-1 text-caption text-muted">
          <Icon name="zoom-in" size={14} /> Tap to zoom
        </span>
      </button>
      {open &&
        createPortal(
          <dialog
            ref={ref}
            data-zoom
            onClose={() => setOpen(false)}
            onClick={(e) => e.target === e.currentTarget && close()}
            aria-label="Diagram, full screen"
            className="m-0 h-dvh max-h-none w-screen max-w-none bg-black/90 p-0 text-white backdrop:bg-black/80"
          >
            <div className="flex h-full flex-col">
              <div className="flex items-center justify-between gap-3 px-4 pb-2 pt-[max(12px,env(safe-area-inset-top))]">
                <span className="text-small text-white/80">{zoomed ? 'Tap to fit the screen' : 'Tap the picture or pinch to zoom'}</span>
                <button type="button" onClick={close} className="grid h-11 w-11 place-items-center rounded-full bg-white/15" aria-label="Close diagram" autoFocus>
                  <Icon name="x" size={22} />
                </button>
              </div>
              <div className={`min-h-0 flex-1 overflow-auto ${zoomed ? '' : 'grid place-items-center'}`} style={{ touchAction: 'pan-x pan-y pinch-zoom' }}>
                {/* eslint-disable-next-line @next/next/no-img-element -- same static diagram, shown larger */}
                <img
                  src={pic.src}
                  width={pic.w}
                  height={pic.h}
                  alt="Diagram for this question"
                  onClick={() => setZoomed((z) => !z)}
                  className={zoomed ? 'block h-auto max-w-none bg-white p-2' : 'block h-auto max-h-full w-full max-w-full bg-white object-contain p-2'}
                  style={zoomed ? { width: `${Math.max(250, Math.round((pic.w / 900) * 400))}%` } : undefined}
                />
              </div>
              <div className="pb-[max(12px,env(safe-area-inset-bottom))]" />
            </div>
          </dialog>,
          document.body,
        )}
    </>
  )
}

export function hasImage(id: string): boolean {
  return id in PICS
}
