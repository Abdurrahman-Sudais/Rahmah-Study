import { describe, expect, it } from 'vitest'
import { parseSource } from '@/lib/source'
import { signTestToken, verifyTestToken } from '@/lib/test-token'
import { safeNext } from '@/lib/safe-next'

describe('parseSource', () => {
  it.each([
    ['JAMB 2019', 'JAMB', 2019],
    ['WAEC 1992', 'WAEC', 1992],
    ['NECO 2002', 'NECO', 2002],
    ['UTME 2021', 'JAMB', 2021],
    ['waec-2015', 'WAEC', 2015],
  ])('%s → %s %i', (src, exam, year) => expect(parseSource(src)).toEqual({ exam, year }))
  it('returns nulls for unknown formats', () => {
    expect(parseSource('Past question')).toEqual({ exam: null, year: null })
    expect(parseSource('JAMB')).toEqual({ exam: 'JAMB', year: null })
  })
})

describe('test token', () => {
  const secret = 'a-very-long-test-secret-123'
  const payload = { uid: 'u1', subject: 'mix' as const, ids: ['bio-001', 'phy-002'], limitS: 1800, startedAt: 1_700_000_000_000 }
  it('round-trips', () => {
    expect(verifyTestToken(signTestToken(payload, secret), secret)).toMatchObject(payload)
  })
  it('rejects a token whose question list was changed', () => {
    const [body, mac] = signTestToken(payload, secret).split('.')
    const forged = Buffer.from(JSON.stringify({ ...JSON.parse(Buffer.from(body, 'base64url').toString()), ids: ['bio-001'] })).toString('base64url')
    expect(verifyTestToken(`${forged}.${mac}`, secret)).toBeNull()
  })
  it('rejects the wrong secret and junk', () => {
    expect(verifyTestToken(signTestToken(payload, secret), 'another-long-secret-456')).toBeNull()
    expect(verifyTestToken('nope', secret)).toBeNull()
    expect(verifyTestToken(undefined, secret)).toBeNull()
  })
})

describe('safeNext', () => {
  it('only allows same-site paths', () => {
    expect(safeNext('/progress')).toBe('/progress')
    expect(safeNext('//evil.com')).toBe('/')
    expect(safeNext('https://evil.com')).toBe('/')
    expect(safeNext(null)).toBe('/')
  })
})
