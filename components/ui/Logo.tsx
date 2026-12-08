import { cx } from '@/lib/cx'

/** Logo/Mark: open book with a rose bloom (redrawn from the Figma mark as a light inline SVG). */
export function LogoMark({ size = 32, className }: { size?: number; className?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden="true" focusable="false" className={className}>
      <path d="M7 24c8-1.6 16-.6 23.6 3.2V54C23 50.6 15 49.8 7 51z" fill="#0F7A4A" />
      <path d="M57 24c-8-1.6-16-.6-23.6 3.2V54C41 50.6 49 49.8 57 51z" fill="#0F7A4A" />
      <g>
        <path d="M32 7.5c3.2-2.6 7.6-1 8.2 2.8 3.2 1.2 3.4 5.6.6 7.6.4 3.6-3 6.2-6.4 5-1.3 1.1-3.5 1.1-4.8 0-3.4 1.2-6.8-1.4-6.4-5-2.8-2-2.6-6.4.6-7.6.6-3.8 5-5.4 8.2-2.8z" fill="#E8A0B4" />
        <path d="M29.2 15.2c0-2.3 2-3.9 4.1-3.4 1.9.5 2.7 2.8 1.5 4.3-1 1.3-3 1.2-3.7-.2" fill="none" stroke="#fff" strokeWidth="1.6" strokeLinecap="round" opacity=".9" />
      </g>
    </svg>
  )
}

export function Wordmark({ className }: { className?: string }) {
  return (
    <span className={cx('inline-flex items-center gap-2', className)}>
      <LogoMark size={32} />
      <span className="text-h3 whitespace-nowrap">
        <span className="text-primary">Rahmah’s</span> <span className="text-ink">Prep Room</span>
      </span>
    </span>
  )
}
