'use client'
import { useRef, useState, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { Icon } from '@/components/ui/Icon'

/**
 * A diagram that fills its card and opens full screen on a tap, where a tap (or a pinch) zooms in. The full-screen
 * view is put at the end of the page, outside the question or notes, so swiping around a zoomed picture never flips
 * to the next question. The phone's back button closes it during a test (TestRunner looks for data-zoom).
 */
export function ZoomImage({
  src,
  w,
  h,
  alt,
  caption,
  className = '',
}: {
  src: string
  w?: number
  h?: number
  alt: string
  caption?: ReactNode
  className?: string
}) {
  const ref = useRef<HTMLDialogElement>(null)
  const [open, setOpen] = useState(false)
  const [zoomed, setZoomed] = useState(false)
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
        aria-label={`${alt}. Tap to open it full screen.`}
      >
        {/* eslint-disable-next-line @next/next/no-img-element -- small static diagrams */}
        <img src={src} width={w} height={h} alt="" loading="lazy" decoding="async" className="mx-auto block h-auto max-h-96 w-full object-contain" />
        <span className="mt-1 flex items-center justify-center gap-1 text-caption text-[#5b6b62]">
          <Icon name="zoom-in" size={14} /> Tap to zoom
        </span>
      </button>
      {caption && <p className="-mt-1 text-center text-small text-muted">{caption}</p>}
      {open &&
        createPortal(
          <dialog
            ref={ref}
            data-zoom
            onClose={() => setOpen(false)}
            onClick={(e) => e.target === e.currentTarget && close()}
            aria-label={`${alt}, full screen`}
            className="m-0 h-dvh max-h-none w-screen max-w-none bg-black/90 p-0 text-white backdrop:bg-black/80"
          >
            <div className="flex h-full flex-col">
              <div className="flex items-center justify-between gap-3 px-4 pb-2 pt-[max(12px,env(safe-area-inset-top))]">
                <span className="text-small text-white/80">{zoomed ? 'Tap to fit the screen' : 'Tap the picture or pinch to zoom'}</span>
                <button type="button" onClick={close} className="grid h-11 w-11 place-items-center rounded-full bg-white/15" aria-label="Close" autoFocus>
                  <Icon name="x" size={22} />
                </button>
              </div>
              <div className={`min-h-0 flex-1 overflow-auto ${zoomed ? '' : 'grid place-items-center'}`} style={{ touchAction: 'pan-x pan-y pinch-zoom' }}>
                {/* eslint-disable-next-line @next/next/no-img-element -- same static diagram, shown larger */}
                <img
                  src={src}
                  width={w}
                  height={h}
                  alt={alt}
                  onClick={() => setZoomed((z) => !z)}
                  className={zoomed ? 'block h-auto max-w-none bg-white p-2' : 'block h-auto max-h-full w-full max-w-full bg-white object-contain p-2'}
                  style={zoomed ? { width: `${Math.max(250, Math.round(((w ?? 900) / 900) * 400))}%` } : undefined}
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
