'use client'
import { useEffect, useState } from 'react'
import { TestRunner } from '@/components/test/TestRunner'
import { saveTest, type StoredTest } from '@/lib/test-storage'

export function PreviewTest({ fixture, calculator }: { fixture: StoredTest; calculator?: boolean }) {
  // Seed localStorage before the runner mounts, exactly as /api/test/start + SetupForm would.
  const [ready] = useState(() => {
    if (typeof window !== 'undefined') saveTest(fixture)
    return true
  })
  // For a screenshot of the calculator: open it once the runner has drawn, and type a sum.
  useEffect(() => {
    if (!calculator) return
    const t = setTimeout(() => {
      document.querySelector<HTMLButtonElement>('button[aria-label="Calculator"]')?.click()
      for (const k of ['(', '1', '2', '+', '8', ')', '×', '1', '.', '5', '=']) document.querySelector<HTMLButtonElement>(`dialog[data-calc] button[aria-label="${{ '×': 'Times', '+': 'Plus', '.': 'Point', '=': 'Equals' }[k] ?? k}"]`)?.click()
    }, 800)
    return () => clearTimeout(t)
  }, [calculator])
  return ready ? <TestRunner name="Rahmah" /> : null
}
