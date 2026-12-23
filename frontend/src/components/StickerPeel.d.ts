import type { ComponentType } from 'react'
declare const StickerPeel: ComponentType<{
  imageSrc: string
  width?: number
  rotate?: number
  finish?: 'gloss' | 'matte' | 'holo'
  initialPosition?: 'center' | { x: number; y: number }
  peelBackHoverPct?: number
  peelBackActivePct?: number
  onContextLost?: () => void
}>
export default StickerPeel
