// Kartu lanyard: tali simulasi Verlet dan three.js tanpa physics engine
// Loop animasi berhenti sendiri saat kartu diam atau di luar layar
import { useEffect, useRef } from 'react'
import * as T from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { badge, badgeLinks, ICON, strap } from './textures'
import type { Profile } from '../api/types'

type Props = {
  p: Profile
  visible: boolean
  flip: boolean
  turn: (v: boolean) => void
  loaded: (v: boolean) => void
}

const SEG = 6 // jumlah ruas tali
const LEN = 2.3 // panjang tali
const DROP = 2.45 // jarak pengait ke pusat kartu
const TOP = 4.55
const STEP = 1 / 60

export default function Lanyard({ p, visible, flip, turn, loaded }: Props) {
  const host = useRef<HTMLDivElement>(null)
  const live = useRef({ flip, visible, turn, wake: () => {} })
  live.current.flip = flip
  live.current.visible = visible
  live.current.turn = turn
  useEffect(() => live.current.wake(), [flip, visible])

  useEffect(() => {
    const el = host.current!
    const renderer = new T.WebGLRenderer({ alpha: true, antialias: true })
    renderer.setPixelRatio(Math.min(devicePixelRatio, 1.6))
    renderer.outputColorSpace = T.SRGBColorSpace
    el.appendChild(renderer.domElement)
    const scene = new T.Scene()
    const camera = new T.PerspectiveCamera(32, 1, 0.1, 60)
    camera.position.set(0, 0, 12)
    scene.add(new T.AmbientLight(0xffffff, 1.5))
    const sun = new T.DirectionalLight(0xffffff, 2.4)
    sun.position.set(3, 4, 6)
    scene.add(sun)

    // partikel 0 = gantungan, SEG = pengait, SEG + 1 = pusat kartu
    const n = SEG + 2
    const pos: T.Vector3[] = []
    const old: T.Vector3[] = []
    for (let i = 0; i < n; i++) {
      // posisi awal miring agar kartu berayun sekali saat muncul
      const along = i <= SEG ? (i / SEG) * LEN : LEN + DROP
      const v = new T.Vector3(along * 0.3, TOP - along * 0.95, 0)
      pos.push(v)
      old.push(v.clone())
    }
    const rest = (i: number) => (i < SEG ? LEN / SEG : DROP)

    const card = new T.Group() // titik asal berada di pengait
    const face = new T.Group()
    face.position.y = -DROP
    card.add(face)
    scene.add(card)
    const textures: T.Texture[] = []
    const body = new T.Mesh(
      new RoundedBoxGeometry(2.91, 4.04, 0.1, 3, 0.05),
      new T.MeshStandardMaterial({ color: '#dad6c9' }),
    )
    face.add(body)
    const metal = new T.MeshStandardMaterial({
      color: '#cfc9bd',
      metalness: 0.45,
      roughness: 0.4,
    })
    const ring = new T.Mesh(new T.TorusGeometry(0.17, 0.045, 10, 28), metal)
    ring.position.set(0, 2.14, 0.04)
    const clip = new T.Mesh(
      new RoundedBoxGeometry(0.46, 0.34, 0.2, 2, 0.05),
      new T.MeshStandardMaterial({ color: '#44413d', metalness: 0.3 }),
    )
    clip.position.set(0, 2.38, 0)
    face.add(ring, clip)

    const band = new T.BufferGeometry()
    const N = 32
    const uv: number[] = []
    const index: number[] = []
    for (let i = 0; i <= N; i++) {
      uv.push((i / N) * 1.4, 0, (i / N) * 1.4, 1)
      const k = i * 2
      if (i < N) index.push(k, k + 1, k + 2, k + 1, k + 3, k + 2)
    }
    band.setIndex(index)
    band.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
    band.setAttribute(
      'position',
      new T.BufferAttribute(new Float32Array((N + 1) * 6), 3),
    )
    const curve = new T.CatmullRomCurve3(pos.slice(0, SEG + 1))
    const ribbon = strap()
    textures.push(ribbon)
    const bandMesh = new T.Mesh(
      band,
      new T.MeshBasicMaterial({
        map: ribbon,
        side: T.DoubleSide,
        toneMapped: false,
      }),
    )
    bandMesh.frustumCulled = false
    scene.add(bandMesh)

    let dead = false
    let front: T.Mesh | null = null
    const image = new Image()
    image.onload = async () => {
      await document.fonts.ready
      if (dead) return
      ;[false, true].forEach((back) => {
        const map = badge(p, image, back)
        textures.push(map)
        const plane = new T.Mesh(
          new T.PlaneGeometry(2.88, 4),
          new T.MeshBasicMaterial({ map, toneMapped: false }),
        )
        plane.position.z = back ? -0.056 : 0.056
        if (back) plane.rotation.y = Math.PI
        face.add(plane)
        if (!back) front = plane
      })
      loaded(true)
      wake()
    }
    image.src = p.photo

    let raf = 0,
      last = 0,
      acc = 0,
      calm = 0,
      spin = live.current.flip ? Math.PI : 0,
      tilt = 0,
      drag: { id: number; dx: number; dy: number; x: number; y: number } | null =
        null
    const target = new T.Vector3()
    const tmp = new T.Vector3()

    function physics() {
      for (let i = 1; i < n; i++) {
        const v = pos[i]
        tmp.copy(v)
        v.x += (v.x - old[i].x) * 0.975
        v.y += (v.y - old[i].y) * 0.975 - 24 * STEP * STEP
        old[i].copy(tmp)
      }
      for (let k = 0; k < 10; k++) {
        if (drag) pos[SEG].copy(target)
        for (let i = 0; i < n - 1; i++) {
          const a = pos[i],
            b = pos[i + 1]
          tmp.subVectors(b, a)
          const d = tmp.length() || 1
          const off = (d - rest(i)) / d
          const wa = i === 0 || (drag && i === SEG) ? 0 : 1
          const wb = drag && i + 1 === SEG ? 0 : 1
          // kartu lebih berat daripada ruas tali
          const ma = wa * (i === SEG ? 0.25 : 1)
          const mb = wb * (i === SEG ? 1 : 1)
          const sum = ma + mb || 1
          a.addScaledVector(tmp, (off * ma) / sum)
          b.addScaledVector(tmp, (-off * mb) / sum)
        }
      }
    }

    function draw(dt: number) {
      const hook = pos[SEG],
        low = pos[SEG + 1]
      const angle = Math.atan2(low.x - hook.x, hook.y - low.y)
      const speed = (low.x - old[SEG + 1].x) * 9
      card.position.copy(hook)
      card.rotation.z = angle
      const want = live.current.flip ? Math.PI : 0
      spin += (want - spin) * Math.min(1, dt * 9)
      tilt += (T.MathUtils.clamp(speed, -0.6, 0.6) - tilt) * Math.min(1, dt * 8)
      face.rotation.y = spin + tilt
      const attr = band.getAttribute('position') as T.BufferAttribute
      for (let i = 0; i <= N; i++) {
        curve.getPoint(i / N, tmp)
        attr.setXYZ(2 * i, tmp.x - 0.18, tmp.y, tmp.z - 0.02)
        attr.setXYZ(2 * i + 1, tmp.x + 0.18, tmp.y, tmp.z - 0.02)
      }
      attr.needsUpdate = true
      renderer.render(scene, camera)
      return (
        Math.abs(want - spin) < 0.002 &&
        Math.abs(tilt) < 0.004 &&
        pos.every((v, i) => v.distanceToSquared(old[i]) < 2e-6)
      )
    }

    function frame(now: number) {
      raf = 0
      const dt = Math.min(0.05, (now - last) / 1000 || STEP)
      last = now
      acc += dt
      while (acc >= STEP) {
        physics()
        acc -= STEP
      }
      calm = draw(dt) && !drag ? calm + 1 : 0
      if (calm < 20 && live.current.visible && !document.hidden) queue()
    }
    function queue() {
      if (!raf) raf = requestAnimationFrame(frame)
    }
    function wake() {
      calm = 0
      if (!raf) last = performance.now()
      if (live.current.visible) queue()
    }
    live.current.wake = wake

    const ray = new T.Raycaster()
    const plane = new T.Plane(new T.Vector3(0, 0, 1), 0)
    const point = new T.Vector3()
    function aim(e: PointerEvent) {
      const box = renderer.domElement.getBoundingClientRect()
      ray.setFromCamera(
        new T.Vector2(
          ((e.clientX - box.left) / box.width) * 2 - 1,
          -((e.clientY - box.top) / box.height) * 2 + 1,
        ),
        camera,
      )
      ray.ray.intersectPlane(plane, point)
    }
    function openLink(e: PointerEvent) {
      if (!front || live.current.flip) return false
      aim(e)
      const uv = ray.intersectObject(front)[0]?.uv
      if (!uv) return false
      const x = uv.x * 720,
        y = (1 - uv.y) * 1000
      const hit = badgeLinks.find(
        (l) => x > l.x - 12 && x < l.x + ICON + 12 && y > l.y - 16 && y < l.y + ICON + 16,
      )
      const link = hit && p.links.find((l) => l.kind === hit.kind)
      if (link) window.open(link.url, '_blank', 'noopener,noreferrer')
      return Boolean(link)
    }
    function down(e: PointerEvent) {
      aim(e)
      if (!ray.intersectObject(body).length) return
      renderer.domElement.setPointerCapture(e.pointerId)
      drag = {
        id: e.pointerId,
        dx: point.x - pos[SEG].x,
        dy: point.y - pos[SEG].y,
        x: e.clientX,
        y: e.clientY,
      }
      target.copy(pos[SEG])
      wake()
    }
    function move(e: PointerEvent) {
      if (!drag) {
        aim(e)
        renderer.domElement.style.cursor = ray.intersectObject(body).length
          ? 'grab'
          : 'auto'
        return
      }
      aim(e)
      target.set(point.x - drag.dx, point.y - drag.dy, 0)
      target.x = T.MathUtils.clamp(target.x, -1.6, 1.6)
      target.y = T.MathUtils.clamp(target.y, TOP - LEN - 0.2, TOP - 0.6)
      // pengait tidak boleh melewati panjang tali
      tmp.subVectors(target, pos[0])
      if (tmp.length() > LEN) target.copy(pos[0]).add(tmp.setLength(LEN))
      wake()
    }
    function up(e: PointerEvent) {
      if (!drag || drag.id !== e.pointerId) return
      const tap = Math.hypot(e.clientX - drag.x, e.clientY - drag.y) < 6
      drag = null
      if (tap && e.type === 'pointerup' && !openLink(e)) live.current.turn(!live.current.flip)
      wake()
    }
    const canvas = renderer.domElement
    const lost = (e: Event) => {
      e.preventDefault()
      loaded(false)
    }
    canvas.addEventListener('webglcontextlost', lost)
    canvas.addEventListener('pointerdown', down)
    canvas.addEventListener('pointermove', move)
    canvas.addEventListener('pointerup', up)
    canvas.addEventListener('pointercancel', up)

    const size = new ResizeObserver(() => {
      const { width, height } = el.getBoundingClientRect()
      if (!width || !height) return
      renderer.setSize(width, height)
      camera.aspect = width / height
      // kartu tetap utuh pada layar sempit dan saat diayunkan ke samping
      camera.position.z = Math.max(12, 11.5 / camera.aspect)
      camera.updateProjectionMatrix()
      wake()
    })
    size.observe(el)
    document.addEventListener('visibilitychange', wake)

    return () => {
      dead = true
      cancelAnimationFrame(raf)
      live.current.wake = () => {}
      size.disconnect()
      document.removeEventListener('visibilitychange', wake)
      canvas.removeEventListener('webglcontextlost', lost)
      scene.traverse((o) => {
        if (o instanceof T.Mesh) {
          o.geometry.dispose()
          ;(o.material as T.Material).dispose()
        }
      })
      textures.forEach((t) => t.dispose())
      renderer.dispose()
      canvas.remove()
      loaded(false)
    }
  }, [p, loaded])

  return <div className="lanyard" ref={host} />
}
