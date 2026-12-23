import type { ComponentType } from 'react'
declare const HoloCard: ComponentType<{
  image: string
  alt?: string
  preset?: 'bursts' | 'stars' | 'shards' | 'cosmos' | 'rainbow' | 'swirl' | 'glitter' | 'gold'
  intensity?: number
  edgeSparkle?: number
  frame?: number
  glare?: number
  width?: number
  tiltMax?: number
  hoverScale?: number
  radius?: number
  idle?: boolean
  shadow?: boolean
}>
export default HoloCard
