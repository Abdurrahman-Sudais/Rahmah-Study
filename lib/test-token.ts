import { createHmac, randomBytes, timingSafeEqual } from 'node:crypto'
import type { TestSubject } from './types'

/** Everything the server needs to score a test later, signed so the browser can't alter it. */
export interface TestTokenPayload {
  v: 1
  uid: string
  subject: TestSubject
  ids: string[]
  limitS: number
  startedAt: number // ms epoch
  nonce: string
}

const b64 = (buf: Buffer | string) => Buffer.from(buf).toString('base64url')

function sig(body: string, secret: string) {
  return createHmac('sha256', secret).update(body).digest('base64url')
}

export function signTestToken(p: Omit<TestTokenPayload, 'v' | 'nonce'>, secret: string): string {
  if (!secret || secret.length < 16) throw new Error('TEST_TOKEN_SECRET must be at least 16 characters')
  const body = b64(JSON.stringify({ v: 1, nonce: randomBytes(9).toString('base64url'), ...p }))
  return `${body}.${sig(body, secret)}`
}

export function verifyTestToken(token: unknown, secret: string): TestTokenPayload | null {
  if (typeof token !== 'string') return null
  const [body, mac, extra] = token.split('.')
  if (!body || !mac || extra !== undefined) return null
  const expected = Buffer.from(sig(body, secret))
  const given = Buffer.from(mac)
  if (expected.length !== given.length || !timingSafeEqual(expected, given)) return null
  try {
    const p = JSON.parse(Buffer.from(body, 'base64url').toString('utf8')) as TestTokenPayload
    if (p.v !== 1 || !Array.isArray(p.ids) || typeof p.uid !== 'string') return null
    return p
  } catch {
    return null
  }
}
