import type { BacktestSample, Measured, Snapshot } from '../types'
import json from './shipped.json'
import { seasonAt } from './time'

/** Real API answers shipped with the site, so a page draws at once while the free server wakes up (about a minute). */
export const shipped = json as unknown as { snapshot: Snapshot; measured: Measured; sample: BacktestSample; health: { can_run_jobs: boolean } }

const BLOCK_MS = 15 * 60000
const IST_MS = 5.5 * 3600_000
const KEY = 'wattshift.saved.v1.' // bump when the shape of a saved answer changes

/** A saved snapshot as of `nowMs`: its own clock, passed hours and tariff validity would otherwise state something untrue. */
export function freshen(s: Snapshot, nowMs = Date.now()): Snapshot {
  const now = new Date(nowMs).toISOString()
  const today = new Date(nowMs + IST_MS).toISOString().slice(0, 10)
  return {
    ...s,
    forecast: { ...s.forecast, now, blocks: s.forecast.blocks.filter((b) => new Date(b.ts).getTime() + BLOCK_MS > nowMs) },
    tariff: { ...s.tariff, season_now: seasonAt(nowMs), verified: s.tariff.verified && today <= s.tariff.valid_until },
  }
}

/** The last answer this browser received, else the shipped one. */
export function load<K extends 'snapshot' | 'measured'>(key: K): (typeof shipped)[K] {
  try {
    return JSON.parse(localStorage.getItem(KEY + key) ?? 'null') ?? shipped[key]
  } catch {
    return shipped[key] // storage can be blocked (private windows)
  }
}

export function save<K extends 'snapshot' | 'measured'>(key: K, data: (typeof shipped)[K]): void {
  try {
    localStorage.setItem(KEY + key, JSON.stringify(data))
  } catch {
    /* storage blocked or full: the shipped copy still works */
  }
}
