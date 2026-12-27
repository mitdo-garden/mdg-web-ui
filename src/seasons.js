/** The garden's season: a choice of style, remembered on this device only. */
import { useSyncExternalStore } from 'react'

export const SEASONS = ['spring', 'summer', 'autumn', 'winter']
const KEY = 'mitdo-garden-season'
const listeners = new Set()
let current = 'spring'
try {
  const saved = localStorage.getItem(KEY)
  if (SEASONS.includes(saved)) current = saved
} catch { /* spring it is */ }

// garden.css colours the flat landscape behind the walk from this.
const show = () => { document.documentElement.dataset.season = current }
show()

export function setSeason(season) {
  if (!SEASONS.includes(season) || season === current) return
  current = season
  show()
  try {
    localStorage.setItem(KEY, season)
  } catch { /* the season still holds for this visit */ }
  listeners.forEach((tell) => tell())
}

const subscribe = (tell) => { listeners.add(tell); return () => listeners.delete(tell) }
export const useSeason = () => useSyncExternalStore(subscribe, () => current)
