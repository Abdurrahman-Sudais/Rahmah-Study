'use client'
import { useEffect, useState } from 'react'
import { greeting } from '@/lib/messages'

/** Greets by the time on *her* device. The server's guess (Nigeria time) is shown until hydration. */
export function Greeting({ name, serverHour }: { name: string; serverHour: number }) {
  const [hour, setHour] = useState(serverHour)
  useEffect(() => {
    const tick = () => setHour(new Date().getHours())
    tick()
    const id = setInterval(tick, 60_000)
    return () => clearInterval(id)
  }, [])
  const g = greeting(hour, name)
  return (
    <>
      <h1 className="text-h1 text-ink">{g.title}</h1>
      <p className="text-body text-muted">{g.sub}</p>
    </>
  )
}
