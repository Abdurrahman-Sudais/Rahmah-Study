import { cx } from '@/lib/cx'
import type { Subject } from '@/lib/types'

// One drawn icon per subject, in the app's 24px, 2px-stroke style. A soft fill (currentColor at low opacity)
// gives each a two-tone look on any background, light or dark.
const ICONS: Record<Subject, React.ReactNode> = {
  mathematics: (
    <>
      <rect x="3" y="3" width="18" height="18" rx="4" fill="currentColor" opacity=".14" stroke="none" />
      <path d="M7 8.5h4M9 6.5v4M13.5 8.5h4M7.2 14.2l3.6 3.6M10.8 14.2l-3.6 3.6M13.5 15h4M13.5 17.5h4" />
    </>
  ),
  biology: (
    <>
      <path d="M5 19c0-8 5-14 15-14 0 10-6 15-14 15" fill="currentColor" fillOpacity=".14" />
      <path d="M5 19c3-4 6-7 10-9" />
    </>
  ),
  physics: (
    <>
      <circle cx="12" cy="12" r="2" fill="currentColor" />
      <ellipse cx="12" cy="12" rx="9.5" ry="4" />
      <ellipse cx="12" cy="12" rx="9.5" ry="4" transform="rotate(60 12 12)" />
      <ellipse cx="12" cy="12" rx="9.5" ry="4" transform="rotate(120 12 12)" />
    </>
  ),
  chemistry: (
    <>
      <path d="M7.5 14h9l3 5.2a1.2 1.2 0 0 1-1 1.8h-13a1.2 1.2 0 0 1-1-1.8z" fill="currentColor" opacity=".18" stroke="none" />
      <path d="M9.5 3h5M10.5 3v6.2L4.5 19.2a1.2 1.2 0 0 0 1 1.8h13a1.2 1.2 0 0 0 1-1.8L13.5 9.2V3" />
      <circle cx="10" cy="17" r=".6" fill="currentColor" />
      <circle cx="13.5" cy="16" r=".6" fill="currentColor" />
    </>
  ),
  english: (
    <>
      <path d="M4 5.5A1.5 1.5 0 0 1 5.5 4H18a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H5.5A1.5 1.5 0 0 1 4 18.5z" fill="currentColor" fillOpacity=".14" />
      <path d="M8 16l2.6-7 2.6 7M8.9 13.6h3.4M15.5 11.5v4.5M15.5 12.2a1.6 1.6 0 1 1 0 3.1" />
    </>
  ),
  computer_studies: (
    <>
      <rect x="3" y="4" width="18" height="12" rx="2" fill="currentColor" fillOpacity=".14" />
      <path d="M8 20h8M12 16v4M9 8.5l-2 1.5 2 1.5M15 8.5l2 1.5-2 1.5M12.8 7.5l-1.6 5" />
    </>
  ),
}

export function SubjectIcon({ subject, size = 22, className }: { subject: Subject; size?: number; className?: string }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.8}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
      className={cx('shrink-0', className)}
    >
      {ICONS[subject]}
    </svg>
  )
}

/** The rounded tile the icon sits in, used on subject cards and lists. */
export function SubjectBadge({ subject, className }: { subject: Subject; className?: string }) {
  return (
    <span
      className={cx(
        'grid size-10 shrink-0 place-items-center rounded-[12px] bg-gradient-to-br from-mint to-subtle text-primary ring-1 ring-inset ring-primary/10',
        className,
      )}
      aria-hidden="true"
    >
      <SubjectIcon subject={subject} />
    </span>
  )
}
