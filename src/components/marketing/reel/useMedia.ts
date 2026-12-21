import { useSyncExternalStore } from 'react'

// One subscribe function per query, so React doesn't resubscribe on every render.
const subscribers = new Map<string, (onChange: () => void) => () => void>()

function subscribeTo(query: string) {
  let subscribe = subscribers.get(query)
  if (!subscribe) {
    subscribe = (onChange) => {
      const list = window.matchMedia(query)
      list.addEventListener('change', onChange)
      return () => list.removeEventListener('change', onChange)
    }
    subscribers.set(query, subscribe)
  }
  return subscribe
}

function useMedia(query: string, serverValue = false) {
  return useSyncExternalStore(
    subscribeTo(query),
    () => window.matchMedia(query).matches,
    () => serverValue,
  )
}

/** The visitor asked their device for less motion. */
export const useReducedMotion = () => useMedia('(prefers-reduced-motion: reduce)')

/** A mouse or trackpad: hover-driven effects only make sense here. */
export const useFinePointer = () => useMedia('(hover: hover) and (pointer: fine)')
