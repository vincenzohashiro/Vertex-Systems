import { assetPath } from '../lib/assetPath'

/**
 * The Vertex "V" mark.
 * - tone "auto" (default): dark-ink version on light backgrounds, light version in dark mode.
 * - tone "onDark": always the light version, for surfaces that are dark in both themes (footer, bands).
 */
export default function VertexMark({
  className = 'h-8 w-auto',
  tone = 'auto',
}: {
  className?: string
  tone?: 'auto' | 'onDark'
}) {
  if (tone === 'onDark') {
    return <img src={assetPath('/vertex-mark-dark.svg')} alt="" className={className} />
  }
  return (
    <>
      <img src={assetPath('/vertex-mark.svg')} alt="" className={`${className} dark:hidden`} />
      <img src={assetPath('/vertex-mark-dark.svg')} alt="" className={`${className} hidden dark:block`} />
    </>
  )
}
