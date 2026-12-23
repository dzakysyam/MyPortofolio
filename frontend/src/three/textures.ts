import { CanvasTexture, SRGBColorSpace, RepeatWrapping } from 'three'
import type { Profile } from '../api/types'
import { brands } from '../lib/brandPaths'
function draw(
  w: number,
  h: number,
  paint: (ctx: CanvasRenderingContext2D) => void,
) {
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  paint(c.getContext('2d')!)
  const tex = new CanvasTexture(c)
  tex.colorSpace = SRGBColorSpace
  tex.anisotropy = 4
  return tex
}
// lambang <> sebagai pengganti logo huruf
function mark(c: CanvasRenderingContext2D, x: number, y: number, r: number, color: string) {
  c.save()
  c.translate(x, y)
  c.strokeStyle = color
  c.lineWidth = r * 0.34
  c.beginPath()
  c.moveTo(-r * 0.28, -r * 0.68)
  c.lineTo(-r * 0.96, 0)
  c.lineTo(-r * 0.28, r * 0.68)
  c.moveTo(r * 0.28, -r * 0.68)
  c.lineTo(r * 0.96, 0)
  c.lineTo(r * 0.28, r * 0.68)
  c.stroke()
  c.restore()
}
function brand(c: CanvasRenderingContext2D, name: string, x: number, y: number, size: number) {
  const b = brands[name]
  if (!b) return
  const [, , w, h] = b.box.split(' ').map(Number)
  c.save()
  c.translate(x, y)
  c.scale(size / Math.max(w, h), size / Math.max(w, h))
  c.fill(new Path2D(b.d))
  c.restore()
}
// area ketuk ikon pada sisi depan kartu, dalam piksel kanvas
export const badgeLinks = [
  { kind: 'github', name: 'GitHub', x: 520, y: 896 },
  { kind: 'linkedin', name: 'LinkedIn', x: 614, y: 896 },
]
export const ICON = 66
export function badge(p: Profile, img: HTMLImageElement, back = false) {
  return draw(720, 1000, (c) => {
    c.fillStyle = '#faf8f2'
    c.fillRect(0, 0, 720, 1000)
    c.fillStyle = '#171717'
    c.fillRect(0, 0, 720, 136)
    c.fillStyle = '#fff'
    mark(c, 66, 74, 34, '#fff')
    c.font = 'bold 54px "Instrument Sans",sans-serif'
    c.fillText(p.shortName, 115, 93)
    c.font = '26px "Geist Mono",monospace'
    c.textAlign = 'right'
    c.fillText(back ? 'TECH / DATA' : 'ID  •  001', 680, 85)
    c.textAlign = 'left'
    if (!back) {
      c.save()
      c.beginPath()
      c.roundRect(27, 161, 666, 555, 18)
      c.clip()
      const scale = Math.max(666 / img.width, 555 / img.height)
      c.drawImage(
        img,
        360 - (img.width * scale) / 2,
        161 - Math.max(0, img.height * scale - 555) * 0.135,
        img.width * scale,
        img.height * scale,
      )
      c.restore()
      c.fillStyle = '#111'
      c.font = 'bold 67px "Instrument Sans",sans-serif'
      c.fillText(p.fullName, 32, 797, 656)
      c.font = '32px "Instrument Sans",sans-serif'
      c.fillText(p.roles[0] || p.shortName, 35, 850)
    } else {
      mark(c, 360, 385, 170, '#db2921')
      c.fillStyle = '#151515'
      c.font = 'bold 48px "Instrument Sans",sans-serif'
      p.stats.slice(0, 4).forEach((s, i) => {
        c.fillText(s.value, 34, 619 + 70 * i)
        c.font = '28px "Instrument Sans",sans-serif'
        c.fillText(s.label, 222, 612 + 70 * i, 464)
        c.font = 'bold 48px "Instrument Sans",sans-serif'
      })
    }
    c.fillStyle = '#1a1a1a'
    for (let i = 0; i < (back ? 620 : 440); i += 9) {
      c.fillRect(35 + i, 895, 1 + ((i * 13) % 7), 62)
    }
    if (!back) badgeLinks.forEach((l) => brand(c, l.name, l.x, l.y, ICON))
    const g = c.createLinearGradient(0, 0, 720, 900)
    g.addColorStop(0, '#ffffff27')
    g.addColorStop(0.42, '#ffffff00')
    g.addColorStop(0.55, '#ffffff14')
    g.addColorStop(0.56, '#ffffff00')
    c.fillStyle = g
    c.fillRect(0, 0, 720, 1000)
  })
}
export function strap() {
  const tex = draw(640, 96, (c) => {
    c.fillStyle = '#c92219'
    c.fillRect(0, 0, 640, 96)
    c.fillStyle = '#fff4e5'
    mark(c, 59, 48, 30, '#fff4e5')
    c.font = 'bold 43px "Geist Mono",monospace'
    c.fillText('SYAM   /   PORTFOLIO', 115, 64, 484)
    c.fillStyle = '#42050037'
    for (let i = 0; i < 640; i += 4) c.fillRect(i, 0, 1, 96)
    for (let i = 0; i < 96; i += 4) c.fillRect(0, i, 640, 1)
  })
  tex.wrapS = RepeatWrapping
  return tex
}
