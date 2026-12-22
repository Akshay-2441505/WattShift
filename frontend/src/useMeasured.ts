import { useEffect, useState } from 'react'
import { getMeasured } from './api'
import { load, save } from './lib/saved'
import type { Measured } from './types'

/** Polls the measured runs. A failed poll keeps the last good answer and reports the error. */
export function useMeasured(intervalMs = 10000): { data: Measured; error: boolean } {
  const [state, setState] = useState<{ data: Measured; error: boolean }>(() => ({ data: load('measured'), error: false }))
  useEffect(() => {
    let alive = true
    const tick = () =>
      document.hidden ? undefined : getMeasured().then(
        (data) => {
          save('measured', data)
          if (alive) setState({ data, error: false })
        },
        () => alive && setState((s) => ({ ...s, error: true })),
      )
    tick()
    const id = setInterval(tick, intervalMs)
    return () => {
      alive = false
      clearInterval(id)
    }
  }, [intervalMs])
  return state
}
