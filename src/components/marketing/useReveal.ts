import { useEffect, type RefObject } from 'react'

/**
 * Scroll entrances for the public site. Mark a container with data-reveal; the first time it
 * scrolls into view it gets data-seen, and the .rise / .rule-draw / .meter styles inside it
 * (index.css) play once. Elements added later, such as the next page, are picked up too.
 */
export function useReveal(root: RefObject<HTMLElement | null>) {
  useEffect(() => {
    const node = root.current
    if (!node) return

    const seen = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue
          entry.target.setAttribute('data-seen', '')
          seen.unobserve(entry.target)
        }
      },
      // Bottom: a fixed margin, not a ratio, because on a phone some containers are taller than
      // the screen. Top: everything above counts as seen, so jumping down leaves no gaps behind.
      { rootMargin: '100000px 0px -80px 0px' },
    )
    const scan = () => node.querySelectorAll('[data-reveal]:not([data-seen])').forEach((el) => seen.observe(el))

    scan()
    const added = new MutationObserver(scan)
    added.observe(node, { childList: true, subtree: true })
    return () => {
      seen.disconnect()
      added.disconnect()
    }
  }, [root])
}
