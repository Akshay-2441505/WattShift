import { describe, expect, it } from 'vitest'
import { freshen, shipped } from './saved'
import type { Block, Snapshot } from '../types'

const block = (ts: string): Block => ({ ts, iex_price: 1, tod_zone: 'solar', tod_multiplier: 1, billed_rs_kwh: 1, effective_rate: 1, carbon_index: 1 })
const at = (iso: string) => new Date(iso).getTime()
const snap: Snapshot = {
  ...shipped.snapshot,
  tariff: { ...shipped.snapshot.tariff, season_now: 'oct_mar', verified: true, valid_until: '2027-03-31' },
  forecast: { ...shipped.snapshot.forecast, blocks: [block('2026-12-22T09:30:00Z'), block('2026-12-22T09:45:00Z'), block('2026-12-22T10:00:00Z')] },
}

describe('saved data shown before the API answers', () => {
  it('tells the time it is now, not the time it was saved', () => {
    expect(freshen(snap, at('2027-02-01T05:00:00Z')).forecast.now).toBe('2027-02-01T05:00:00.000Z')
  })
  it('drops prices for hours that have passed and keeps the current block', () => {
    expect(freshen(snap, at('2026-12-22T09:50:00Z')).forecast.blocks.map((b) => b.ts)).toEqual(['2026-12-22T09:45:00Z', '2026-12-22T10:00:00Z'])
  })
  it('switches season and stops calling the tariff checked at midnight IST on 1 April', () => {
    const before = freshen(snap, at('2027-03-31T18:29:00Z')).tariff
    const after = freshen(snap, at('2027-03-31T18:31:00Z')).tariff
    expect([before.season_now, before.verified]).toEqual(['oct_mar', true])
    expect([after.season_now, after.verified]).toEqual(['apr_sep', false])
  })
})
