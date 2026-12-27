import { useSyncExternalStore } from 'react'

// Same width as the phone rules in styles.css and garden.css.
const query = window.matchMedia('(max-width: 860px), (max-height: 500px)')
const subscribe = (tell) => {
  query.addEventListener('change', tell)
  return () => query.removeEventListener('change', tell)
}

/** True on a phone-sized screen, for what CSS alone cannot change. */
export const usePhone = () => useSyncExternalStore(subscribe, () => query.matches)
