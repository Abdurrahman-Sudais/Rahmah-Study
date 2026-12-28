'use client'
import { useEffect, useState } from 'react'
import { drawCard } from '@/components/ShareResult'

/** /dev/share-card: the share pictures for a single-subject test and a mock, as they'd be sent. */
export function SharePreview() {
  const [urls, setUrls] = useState<string[]>([])
  useEffect(() => {
    Promise.all([
      drawCard({ name: 'Rahmah', label: 'Biology', correct: 41, total: 50, date: '28 December 2026' }, 'Prep Room', 'exam-prep-room.vercel.app'),
      drawCard(
        {
          name: 'Rahmah',
          label: 'JAMB mock',
          correct: 131,
          total: 180,
          utme: 268,
          parts: [
            { label: 'English', value: '75/100' },
            { label: 'Biology', value: '70/100' },
            { label: 'Chemistry', value: '65/100' },
            { label: 'Physics', value: '58/100' },
          ],
          date: '28 December 2026',
        },
        'Prep Room',
        'exam-prep-room.vercel.app',
      ),
    ]).then((bs) => setUrls(bs.map((b) => URL.createObjectURL(b))))
  }, [])
  return (
    <div className="flex flex-wrap gap-4 p-4" data-ready={urls.length ? 'yes' : undefined}>
      {urls.map((u) => (
        <img key={u} src={u} alt="" width={360} height={450} className="rounded-md border border-border" />
      ))}
    </div>
  )
}
