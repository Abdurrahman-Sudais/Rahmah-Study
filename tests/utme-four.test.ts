import { describe, expect, it } from 'vitest'
import { utmeFour } from '@/lib/types'

describe('utmeFour', () => {
  it('uses English and the student’s own subjects', () => {
    expect(utmeFour(['government', 'literature', 'crs', 'english'])).toEqual(['english', 'government', 'literature', 'crs'])
    expect(utmeFour(['economics', 'commerce', 'accounting'])).toEqual(['english', 'economics', 'commerce', 'accounting'])
  })
  it('falls back to the science four when nothing is chosen', () => {
    expect(new Set(utmeFour([]))).toEqual(new Set(['biology', 'physics', 'chemistry', 'english']))
  })
})
