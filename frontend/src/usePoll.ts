import { useCallback, useEffect, useRef, useState } from 'react'
import { fetchSnapshot } from './api'
import { freshen, load, save } from './lib/saved'
import type { Snapshot } from './types'

export interface PollState {
  data: Snapshot
  saved: boolean // `data` is a saved copy: the API has not answered since the page opened
  error: string | null // set while the latest poll is failing; `data` keeps the last good snapshot
  refreshing: boolean
  refresh: () => void // fetch now, e.g. right after submitting a job
}

/** Polls the API. A refetch never blanks the screen: the previous snapshot stays until the next one arrives. */
export function usePoll(intervalMs = 5000): PollState {
  const [state, setState] = useState<Omit<PollState, 'refresh'>>(() => ({ data: freshen(load('snapshot')), saved: true, error: null, refreshing: true }))
  const alive = useRef(true)
  const tickRef = useRef<() => Promise<void>>(async () => {})

  useEffect(() => {
    alive.current = true
    const tick = async () => {
      if (document.hidden) return // a tab nobody is looking at must not keep a sleeping database awake
      setState((s) => ({ ...s, refreshing: true }))
      try {
        const data = await fetchSnapshot()
        if (data.forecast.mode === 'live') save('snapshot', data) // a replayed clock is not worth keeping
        if (alive.current) setState({ data, saved: false, error: null, refreshing: false })
      } catch (e) {
        if (alive.current) setState((s) => ({ ...s, data: s.saved ? freshen(s.data) : s.data, error: e instanceof Error ? e.message : String(e), refreshing: false }))
      }
    }
    tickRef.current = tick
    tick()
    const id = setInterval(tick, intervalMs)
    return () => {
      alive.current = false
      clearInterval(id)
    }
  }, [intervalMs])

  const refresh = useCallback(() => void tickRef.current(), [])
  return { ...state, refresh }
}
