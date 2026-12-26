import { cx } from '@/lib/cx'
import { initialOf } from '@/lib/names'

/** Only pictures from our own Supabase storage are shown, whatever is saved in the profile. */
export function safeAvatar(url: string | null | undefined): string | null {
  const base = process.env.NEXT_PUBLIC_SUPABASE_URL
  return url && base && url.startsWith(`${base}/storage/v1/object/public/avatars/`) ? url : null
}

/** Round profile picture, or the first letter of the name when there's no picture. */
export function Avatar({ name, url, size, className }: { name: string; url?: string | null; size: number; className?: string }) {
  const src = safeAvatar(url)
  return (
    <span
      aria-hidden="true"
      style={{ width: size, height: size, fontSize: Math.round(size * 0.42) }}
      className={cx('grid shrink-0 place-items-center overflow-hidden rounded-full border-[1.5px] border-rose bg-rose-tint font-semibold text-ink', className)}
    >
      {src ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={src} alt="" width={size} height={size} className="size-full object-cover" />
      ) : (
        initialOf(name)
      )}
    </span>
  )
}
