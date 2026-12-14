/**
 * Embed mode (`?embed`), for iframes on the portfolio site.
 *
 * - Fit: if the iframe is shorter than the prototype (e.g. a fixed-height
 *   Framer embed), scale the whole prototype down so it fits without scrolling.
 * - Compact: in narrow iframes, show just the phone (side panel hidden).
 * - Auto-height: report the natural height to the parent page, so hosts that
 *   run the snippet in EMBEDS.md can size the iframe exactly instead.
 */
const MIN_SCALE = 0.55 // below this, text gets too small; scroll instead.
const COMPACT_BELOW = 760
const SPLIT_COMPACT_BELOW = 520
const SPLIT_WIDTH = 800 // natural width of the split layout (phone + gap + panel + padding)

export function setupEmbed({ compact = false }: { compact?: boolean } = {}) {
  if (!new URLSearchParams(window.location.search).has('embed')) return
  const html = document.documentElement
  const root = document.getElementById('root')!
  root.style.transformOrigin = 'top center'
  let reported = 0

  const update = () => {
    // Split view (phone + simulator side by side) keeps both panels down to a smaller width and scales to fit.
    const split = html.classList.contains('split-mode')
    const isCompact = compact && window.innerWidth < (split ? SPLIT_COMPACT_BELOW : COMPACT_BELOW)
    html.classList.toggle('embed-compact', isCompact)
    const fixedW = split && !isCompact
    root.style.width = fixedW ? `${SPLIT_WIDTH}px` : ''
    // offsetHeight ignores transforms, so this is the unscaled height.
    const natural = root.offsetHeight
    const s = Math.min(1, window.innerHeight / natural, fixedW ? window.innerWidth / SPLIT_WIDTH : 1)
    const fit = s < 0.999 && s >= MIN_SCALE
    root.style.transformOrigin = fixedW ? 'top left' : 'top center'
    root.style.transform = fit ? `scale(${s})` : ''
    root.style.marginLeft = fixedW ? `${Math.max(0, (window.innerWidth - SPLIT_WIDTH * (fit ? s : 1)) / 2)}px` : ''
    html.style.overflow = fit ? 'hidden' : ''
    if (window.parent !== window && natural !== reported) {
      reported = natural
      window.parent.postMessage({ type: 'prototype-height', height: natural }, '*')
    }
  }

  new ResizeObserver(update).observe(root)
  window.addEventListener('resize', update)
  window.addEventListener('load', update)
  update()
}
