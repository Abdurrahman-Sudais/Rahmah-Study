import type { Metadata, Viewport } from 'next'
import { Bricolage_Grotesque, Plus_Jakarta_Sans } from 'next/font/google'
import { cookies } from 'next/headers'
import { Suspense } from 'react'
import { NavProgress } from '@/components/NavProgress'
import { ServiceWorker } from '@/components/ServiceWorker'
import 'katex/dist/katex.min.css'
import './globals.css'
import './palettes.css'
import { isPalette, PALETTE_COOKIE } from '@/lib/palette'

const body = Plus_Jakarta_Sans({ subsets: ['latin'], variable: '--font-body', display: 'swap' })
const display = Bricolage_Grotesque({ subsets: ['latin'], variable: '--font-display', display: 'swap' })

export const metadata: Metadata = {
  title: { default: 'Rahmah’s Prep Room', template: '%s · Rahmah’s Prep Room' },
  description: 'Rahmah’s personal JAMB, WAEC and NECO practice room.',
  applicationName: 'Rahmah’s Prep Room',
  appleWebApp: { capable: true, title: 'Prep Room', statusBarStyle: 'default' },
  icons: { icon: '/icons/icon-192.png', apple: '/icons/apple-touch-icon.png' },
  robots: { index: false, follow: false },
}

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#0F7A4A' },
    { media: '(prefers-color-scheme: dark)', color: '#0E1512' },
  ],
}

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  // Theme lives in a cookie (mirrors profile.dark_mode) so the server renders the right theme: no flash.
  const jar = await cookies()
  const dark = jar.get('rpr-theme')?.value === 'dark'
  // A colour theme picked in Settings; without one the app keeps its own colours.
  const palette = jar.get(PALETTE_COOKIE)?.value
  return (
    <html lang="en-NG" className={`${body.variable} ${display.variable}${dark ? ' dark' : ''}`} data-palette={isPalette(palette) ? palette : undefined}>
      <body className="min-h-dvh">
        <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-50 focus:rounded-md focus:bg-surface focus:px-4 focus:py-2">
          Skip to content
        </a>
        {children}
        <ServiceWorker />
        <Suspense>
          <NavProgress />
        </Suspense>
      </body>
    </html>
  )
}
