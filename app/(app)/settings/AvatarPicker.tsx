'use client'
import { useRef, useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { Avatar } from '@/components/ui/Avatar'
import { Icon } from '@/components/ui/Icon'
import { useOffline } from '@/components/Offline'
import { removeAvatar, saveAvatar } from './actions'

const SIDE = 320

/** Crops the middle square of a photo and shrinks it to a small JPEG, about 30 KB. */
async function squareJpeg(file: File): Promise<Blob> {
  const img = await createImageBitmap(file, { imageOrientation: 'from-image' })
  const s = Math.min(img.width, img.height)
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = SIDE
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('no canvas')
  ctx.drawImage(img, (img.width - s) / 2, (img.height - s) / 2, s, s, 0, 0, SIDE, SIDE)
  img.close()
  return new Promise((ok, bad) => canvas.toBlob((b) => (b ? ok(b) : bad(new Error('no blob'))), 'image/jpeg', 0.85))
}

export function AvatarPicker({ name, url }: { name: string; url: string | null }) {
  const input = useRef<HTMLInputElement>(null)
  const router = useRouter()
  const offline = useOffline()
  const [preview, setPreview] = useState<string | null>(null)
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null)
  const [pending, start] = useTransition()
  const shown = preview ?? url

  function pick(file: File | undefined) {
    if (!file) return
    setMsg(null)
    start(async () => {
      try {
        const blob = await squareJpeg(file)
        setPreview(URL.createObjectURL(blob))
        const form = new FormData()
        form.set('photo', blob, 'photo.jpg')
        const r = await saveAvatar(form)
        setMsg({ ok: r.ok, text: r.message })
        if (!r.ok) setPreview(null)
        router.refresh()
      } catch {
        setPreview(null)
        setMsg({ ok: false, text: 'That photo couldn’t be used. Try another one.' })
      }
    })
  }

  function remove() {
    setMsg(null)
    start(async () => {
      const r = await removeAvatar()
      setPreview(null)
      setMsg({ ok: r.ok, text: r.message })
      router.refresh()
    })
  }

  return (
    <div className="flex flex-col items-center gap-2">
      <button
        type="button"
        onClick={() => input.current?.click()}
        disabled={pending || offline}
        aria-label={shown ? 'Change your photo' : 'Add a photo'}
        className="relative rounded-full disabled:opacity-60"
      >
        {preview ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={preview} alt="" className="size-24 rounded-full border-[1.5px] border-rose object-cover" />
        ) : (
          <Avatar name={name} url={url} size={96} />
        )}
        <span className="absolute -right-0.5 -bottom-0.5 grid size-9 place-items-center rounded-full border-2 border-surface bg-primary text-on-primary" aria-hidden="true">
          <Icon name="camera" size={18} />
        </span>
      </button>
      <input ref={input} type="file" accept="image/*" hidden onChange={(e) => (pick(e.target.files?.[0]), (e.target.value = ''))} />
      <p role="status" className={msg?.ok === false ? 'text-small text-wrong' : 'text-small text-muted'}>
        {pending ? 'Saving…' : msg?.text ?? (offline ? 'Connect to the internet to change your photo.' : '')}
      </p>
      {shown && !pending && !offline && (
        <button type="button" onClick={remove} className="min-h-8 text-small text-muted underline underline-offset-4">
          Remove photo
        </button>
      )}
    </div>
  )
}
