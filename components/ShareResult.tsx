'use client'
import { useState } from 'react'
import { Button } from '@/components/ui/Button'
import { Icon } from '@/components/ui/Icon'
import { pct, SHARE_HOST, shareFileName, shareText, type ShareCardData } from '@/lib/share-card'

const W = 1080
const H = 1350

/** "Share result": makes a picture of the score and opens the phone's share sheet (WhatsApp and the rest). */
export function ShareResult({ data }: { data: ShareCardData }) {
  const [fallback, setFallback] = useState<{ url: string; text: string; file: string } | null>(null)
  const [busy, setBusy] = useState(false)

  async function share() {
    setBusy(true)
    try {
      const appName = document.querySelector<HTMLMetaElement>('meta[name="apple-mobile-web-app-title"]')?.content || 'Prep Room'
      const link = `https://${SHARE_HOST}`
      const text = shareText(data, appName, link)
      const blob = await drawCard(data, appName, SHARE_HOST)
      const file = new File([blob], shareFileName(data, appName), { type: 'image/png' })
      if (navigator.canShare?.({ files: [file] })) {
        try {
          await navigator.share({ files: [file], text })
          return
        } catch (e) {
          if ((e as Error).name === 'AbortError') return // she closed the share sheet
        }
      }
      // No picture sharing here (most laptops): save the picture, and offer WhatsApp with the message.
      setFallback({ url: URL.createObjectURL(blob), text, file: file.name })
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="flex flex-col gap-2">
      <Button variant="secondary" size="lg" className="w-full" onClick={share} disabled={busy}>
        <Icon name="share" size={20} /> {busy ? 'Making picture…' : 'Share result'}
      </Button>
      {fallback && (
        <div className="flex flex-wrap items-center gap-2 text-small">
          <a href={fallback.url} download={fallback.file} className="font-semibold text-primary underline-offset-4 hover:underline">
            Save the picture
          </a>
          <span className="text-muted" aria-hidden="true">
            ·
          </span>
          <a href={`https://wa.me/?text=${encodeURIComponent(fallback.text)}`} target="_blank" rel="noreferrer" className="font-semibold text-primary underline-offset-4 hover:underline">
            Send on WhatsApp
          </a>
        </div>
      )}
    </div>
  )
}

/** Draws the card on a canvas in the app's colours (light theme, whatever the phone is set to). */
export async function drawCard(d: ShareCardData, appName: string, host: string): Promise<Blob> {
  await document.fonts?.ready
  const css = getComputedStyle(document.documentElement)
  const light = !document.documentElement.classList.contains('dark')
  // In dark mode the variables hold the night colours; the card always uses the day ones.
  const color = (v: string, fallback: string) => (light && css.getPropertyValue(v).trim()) || fallback
  const primary = color('--color-primary', '#0f7a4a')
  const mint = color('--color-mint', '#e6f4ec')
  const ink = color('--color-ink', '#14231b')
  const font = getComputedStyle(document.body).fontFamily || 'system-ui, sans-serif'

  const c = document.createElement('canvas')
  c.width = W
  c.height = H
  const g = c.getContext('2d')!
  const text = (s: string, x: number, y: number, size: number, weight: number, fill: string, align: CanvasTextAlign = 'left') => {
    g.font = `${weight} ${size}px ${font}`
    g.fillStyle = fill
    g.textAlign = align
    g.fillText(s, x, y)
  }
  const fit = (s: string, max: number, size: number, weight: number) => {
    g.font = `${weight} ${size}px ${font}`
    if (g.measureText(s).width <= max) return s
    while (s.length > 1 && g.measureText(`${s}…`).width > max) s = s.slice(0, -1)
    return `${s}…`
  }

  // Green ground with a white card on it.
  g.fillStyle = primary
  g.fillRect(0, 0, W, H)
  g.fillStyle = '#ffffff'
  g.beginPath()
  g.roundRect(60, 170, W - 120, H - 300, 40)
  g.fill()

  text(appName, 90, 115, 52, 700, '#ffffff')
  text(d.date, W - 90, 115, 34, 500, 'rgba(255,255,255,0.85)', 'right')

  const p = pct(d)
  const parts = (d.parts ?? []).slice(0, 4)
  // Without subject lines, move everything down so the card stays balanced.
  const dy = (4 - parts.length) * 28
  const cx = W / 2
  // Her name at the top of the card, then the score ring.
  text(fit(d.name, W - 240, 48, 700), cx, 255 + dy, 48, 700, ink, 'center')
  const cy = 500 + dy
  const r = 190
  // Score ring
  g.lineWidth = 44
  g.lineCap = 'round'
  g.strokeStyle = mint
  g.beginPath()
  g.arc(cx, cy, r, 0, Math.PI * 2)
  g.stroke()
  if (p > 0) {
    g.strokeStyle = primary
    g.beginPath()
    g.arc(cx, cy, r, -Math.PI / 2, -Math.PI / 2 + (Math.PI * 2 * p) / 100)
    g.stroke()
  }
  if (d.utme != null) {
    text(String(d.utme), cx, cy + 35, 140, 800, ink, 'center')
    text('out of 400', cx, cy + 92, 38, 600, primary, 'center')
  } else {
    text(`${p}%`, cx, cy + 45, 128, 800, ink, 'center')
  }

  text(fit(d.label, W - 240, 64, 700), cx, 800 + dy, 64, 700, ink, 'center')
  text(`${d.correct} of ${d.total} correct`, cx, 865 + dy, 42, 500, '#5b6b62', 'center')

  // Up to four subject lines for a mixed test or mock.
  parts.forEach((row, i) => {
    const y = 950 + i * 56
    text(fit(row.label, 520, 38, 500), 170, y, 38, 500, ink)
    text(row.value, W - 170, y, 38, 700, ink, 'right')
  })


  text(`Practise free at ${host}`, cx, H - 55, 38, 600, '#ffffff', 'center')

  return new Promise((resolve, reject) => c.toBlob((b) => (b ? resolve(b) : reject(new Error('Could not make the picture.'))), 'image/png'))
}
