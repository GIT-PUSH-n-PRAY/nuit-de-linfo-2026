import * as THREE from 'three'
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js'
import { easeOutQuart } from '../core/spin'
import type { WheelView } from '../core/spinController'
import { POCKETS } from '../core/years'
import { BALL_RADIUS, ballAt, BOWL_IN, pocketAtLocal, POCKET_R, surfaceY, toXZ } from './ballPath'
import { DISC_R, drawDisc } from './labels'
import { readTheme, type WheelTheme } from './theme'
import { at } from '../core/at'

const TAU = Math.PI * 2
const STEP = TAU / POCKETS
const U = 1 / 500 // SVG units → world units
const R_DISC = DISC_R * U // 0.892
const R_POCKET_IN = 318 * U
const R_CONE = 312 * U
const R_HUB = 96 * U
const MAX_BUFFER = 2048 // px, longest side of the drawing buffer

export type Wheel3D = WheelView & {
  setPointer(pointer: number): void
  setHighlight(index: number | null): void
  /** Re-read the CSS tokens (Konami theme) and redraw. */
  refreshTheme(): void
  dispose(): void
}

type Options = {
  host: HTMLElement
  pointer: number
  /** Called if the GPU drops the context: the page falls back to the 2D wheel. */
  onLost?: () => void
}

/**
 * The 3D roulette, vanilla three.js. It renders on demand only: one frame on
 * mount, resize, theme or highlight change, and a rAF loop strictly during a
 * spin. The canvas is decorative (aria-hidden); the page's text says it all.
 */
export async function createWheel3D({ host, pointer: initialPointer, onLost }: Options): Promise<Wheel3D> {
  // Years are engraved with the mono face: wait for it, or the canvas gets the fallback.
  await document.fonts?.load('500 21px "JetBrains Mono Variable"').catch(() => undefined)

  const canvas = document.createElement('canvas')
  canvas.setAttribute('aria-hidden', 'true')
  canvas.dataset.wheel3d = 'loading'
  canvas.style.cssText = 'display:block;width:100%;height:100%'
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' })
  renderer.toneMapping = THREE.NeutralToneMapping
  host.appendChild(canvas)

  const scene = new THREE.Scene()
  const pmrem = new THREE.PMREMGenerator(renderer)
  const envRT = pmrem.fromScene(new RoomEnvironment(), 0.04)
  scene.environment = envRT.texture
  scene.environmentIntensity = 0.55
  pmrem.dispose()

  const key = new THREE.DirectionalLight(0xfff1d6, 2.2)
  key.position.set(-2, 4, 2)
  scene.add(key, new THREE.AmbientLight(0xffffff, 0.25))

  // Camera tilted 32° off vertical: the wheel reads as an object on a table,
  // while the pointer still sits where the 2D layout expects it.
  const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 20)
  const tilt = THREE.MathUtils.degToRad(32)
  const dist = 4.55
  camera.position.set(0, dist * Math.cos(tilt), dist * Math.sin(tilt))
  camera.lookAt(0, 0, 0)

  let theme: WheelTheme = readTheme(host)
  const col = (c: string) => new THREE.Color(c)

  // ── Materials ──────────────────────────────────────────────
  const brass = new THREE.MeshStandardMaterial({ color: col(theme.brass), metalness: 0.85, roughness: 0.32 })
  const brassDim = new THREE.MeshStandardMaterial({ color: col(theme.brassDim), metalness: 0.8, roughness: 0.45 })
  const lacquer = new THREE.MeshStandardMaterial({ color: col(theme.ink3), metalness: 0.1, roughness: 0.38 })
  const lacquerDark = new THREE.MeshStandardMaterial({ color: col(theme.ink2), metalness: 0.1, roughness: 0.5 })
  const discCanvas = document.createElement('canvas')
  discCanvas.width = discCanvas.height = 2048
  drawDisc(discCanvas, theme)
  const discTex = new THREE.CanvasTexture(discCanvas)
  discTex.colorSpace = THREE.SRGBColorSpace
  discTex.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy())
  const discMat = new THREE.MeshStandardMaterial({ map: discTex, roughness: 0.75, metalness: 0.05 })

  /** Planar UVs from above, so the cone and the disc share one texture. */
  const planarUV = (geo: THREE.BufferGeometry) => {
    const p = geo.getAttribute('position')
    const uv = new Float32Array(p.count * 2)
    for (let i = 0; i < p.count; i++) {
      uv[i * 2] = p.getX(i) / (2 * R_DISC) + 0.5
      uv[i * 2 + 1] = -p.getZ(i) / (2 * R_DISC) + 0.5
    }
    geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2))
    return geo
  }
  const lathe = (pts: [number, number][], segs = 128) =>
    new THREE.LatheGeometry(
      pts.map(([r, y]) => new THREE.Vector2(r, y)),
      segs,
    )

  // ── Static bowl (does not turn) ───────────────────────────
  const bowl = new THREE.Group()
  const track = new THREE.Mesh(
    lathe([
      [BOWL_IN, surfaceY(BOWL_IN) - 0.03],
      [BOWL_IN, surfaceY(BOWL_IN)],
      [1.045, surfaceY(1.045)],
      [1.06, 0.16],
      [1.06, -0.12],
    ]),
    lacquer,
  )
  const lip = new THREE.Mesh(new THREE.TorusGeometry(1.08, 0.028, 16, 160), brass)
  lip.rotation.x = Math.PI / 2
  lip.position.y = 0.165
  const skirt = new THREE.Mesh(
    lathe([
      [1.1, 0.16],
      [1.12, 0.1],
      [1.12, -0.14],
    ]),
    lacquerDark,
  )
  bowl.add(track, lip, skirt)
  scene.add(bowl)

  // The pointer: a brass arrowhead on the bowl, aimed at the centre.
  const pointerHolder = new THREE.Group()
  const arrow = new THREE.Mesh(new THREE.ConeGeometry(0.035, 0.11, 4), brass)
  arrow.rotation.x = Math.PI / 2
  arrow.position.set(0, 0.2, -1.02)
  const stud = new THREE.Mesh(new THREE.SphereGeometry(0.026, 16, 12), brass)
  stud.position.set(0, 0.2, -1.09)
  pointerHolder.add(arrow, stud)
  scene.add(pointerHolder)

  // ── Rotor (turns) ─────────────────────────────────────────
  const rotor = new THREE.Group()
  const disc = new THREE.Mesh(planarUV(new THREE.CircleGeometry(R_DISC, 160).rotateX(-Math.PI / 2)), discMat)
  const outerWall = new THREE.Mesh(
    new THREE.CylinderGeometry(R_DISC + 0.012, R_DISC + 0.012, 0.07, 160, 1, true).translate(0, 0.02, 0),
    brassDim,
  )
  const rimTop = new THREE.Mesh(
    lathe([
      [R_DISC, 0.055],
      [BOWL_IN - 0.002, 0.05],
      [BOWL_IN - 0.002, -0.04],
    ]),
    brass,
  )
  const cone = new THREE.Mesh(
    planarUV(
      lathe([
        [R_POCKET_IN, 0.035],
        [R_CONE, 0.04],
        [R_HUB + 18 * U, 0.12],
      ]),
    ),
    discMat,
  )
  const innerWall = new THREE.Mesh(
    new THREE.CylinderGeometry(R_POCKET_IN, R_POCKET_IN, 0.04, 160, 1, true).translate(0, 0.016, 0),
    brass,
  )
  const hub = new THREE.Mesh(
    lathe(
      [
        [R_HUB + 18 * U, 0.12],
        [R_HUB, 0.13],
        [R_HUB, 0.16],
        [R_HUB * 0.62, 0.165],
        [R_HUB * 0.62, 0.19],
        [0.001, 0.2],
      ],
      96,
    ),
    lacquerDark,
  )
  const hubRing = new THREE.Mesh(new THREE.TorusGeometry(R_HUB, 0.008, 8, 96), brass)
  hubRing.rotation.x = Math.PI / 2
  hubRing.position.y = 0.16
  // Deco star turret: the same eight-point star as the SVG hub.
  const star = new THREE.Shape()
  const pts = [0, -58, 14, -14, 58, 0, 14, 14, 0, 58, -14, 14, -58, 0, -14, -14]
  for (let i = 0; i < pts.length; i += 2) {
    const x = at(pts, i) * U
    const y = at(pts, i + 1) * U
    if (i === 0) star.moveTo(x, y)
    else star.lineTo(x, y)
  }
  const starMesh = new THREE.Mesh(
    new THREE.ExtrudeGeometry(star, { depth: 0.03, bevelEnabled: true, bevelSize: 0.004, bevelThickness: 0.006, bevelSegments: 1 }),
    brass,
  )
  starMesh.rotation.x = -Math.PI / 2
  starMesh.position.y = 0.195
  const knob = new THREE.Mesh(new THREE.SphereGeometry(0.022, 16, 12), brass)
  knob.position.y = 0.24

  // 41 pocket separators in one draw call.
  const sepGeo = new THREE.BoxGeometry(0.011, 0.05, R_DISC - R_POCKET_IN)
  const seps = new THREE.InstancedMesh(sepGeo, brass, POCKETS)
  const m = new THREE.Matrix4()
  const q = new THREE.Quaternion()
  const yAxis = new THREE.Vector3(0, 1, 0)
  const mid = (R_DISC + R_POCKET_IN) / 2
  for (let i = 0; i < POCKETS; i++) {
    const a = (i + 0.5) * STEP
    const [x, z] = toXZ(a, mid)
    q.setFromAxisAngle(yAxis, -a)
    m.compose(new THREE.Vector3(x, 0.025, z), q, new THREE.Vector3(1, 1, 1))
    seps.setMatrixAt(i, m)
  }

  // Landed pocket highlight: a glowing brass sector, turned to the pocket.
  const hiHolder = new THREE.Group()
  const hiMat = new THREE.MeshBasicMaterial({ color: col(theme.brass2), transparent: true, opacity: 0.38, depthWrite: false })
  const hi = new THREE.Mesh(
    new THREE.RingGeometry(R_POCKET_IN, R_DISC, 3, 1, Math.PI / 2 - STEP / 2, STEP).rotateX(-Math.PI / 2),
    hiMat,
  )
  hi.position.y = 0.003
  hiHolder.add(hi)
  hiHolder.visible = false

  rotor.add(disc, outerWall, rimTop, cone, innerWall, hub, hubRing, starMesh, knob, seps, hiHolder)
  scene.add(rotor)

  // ── Ball + fake contact shadow (no shadow maps) ───────────
  const ballMat = new THREE.MeshStandardMaterial({ color: col(theme.ivory), roughness: 0.22, metalness: 0.05 })
  const ball = new THREE.Mesh(new THREE.SphereGeometry(BALL_RADIUS, 32, 16), ballMat)
  const shadowCanvas = document.createElement('canvas')
  shadowCanvas.width = shadowCanvas.height = 64
  const c = shadowCanvas.getContext('2d')
  if (c) {
    const g = c.createRadialGradient(32, 32, 0, 32, 32, 32)
    g.addColorStop(0, 'rgba(0,0,0,0.55)')
    g.addColorStop(1, 'rgba(0,0,0,0)')
    c.fillStyle = g
    c.fillRect(0, 0, 64, 64)
  }
  const shadowTex = new THREE.CanvasTexture(shadowCanvas)
  const shadow = new THREE.Mesh(
    new THREE.PlaneGeometry(BALL_RADIUS * 4, BALL_RADIUS * 4).rotateX(-Math.PI / 2),
    new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false }),
  )
  ball.visible = shadow.visible = false
  scene.add(ball, shadow)

  // ── State & rendering ─────────────────────────────────────
  let pointer = initialPointer
  let raf = 0
  let pending = 0
  let finish: (() => void) | null = null
  let disposed = false

  const setRotor = (r: number) => {
    rotor.rotation.y = -r
  }
  const placeBall = (angle: number, r: number, y: number) => {
    const [x, z] = toXZ(angle, r)
    ball.position.set(x, y, z)
    shadow.position.set(x, surfaceY(r) + 0.002, z)
    ball.visible = shadow.visible = true
  }
  const draw = () => {
    renderer.render(scene, camera)
  }
  const requestRender = () => {
    if (disposed || raf || pending) return
    pending = requestAnimationFrame(() => {
      pending = 0
      draw()
    })
  }
  /** Which pocket the ball actually sits in, read from the scene graph (test hook). */
  const pocketUnderBall = () => {
    scene.updateMatrixWorld()
    const local = rotor.worldToLocal(ball.position.clone())
    return pocketAtLocal(local.x, local.z)
  }

  const resize = () => {
    const w = host.clientWidth
    const h = host.clientHeight || w
    if (!w) return
    const dpr = Math.min(window.devicePixelRatio || 1, 2, MAX_BUFFER / Math.max(w, h))
    renderer.setPixelRatio(dpr)
    renderer.setSize(w, h, false)
    camera.aspect = w / h
    camera.updateProjectionMatrix()
    requestRender()
  }
  const ro = new ResizeObserver(resize)
  ro.observe(host)
  resize()

  const onHidden = () => {
    if (document.hidden) finish?.() // rAF stops in background tabs: land now
  }
  document.addEventListener('visibilitychange', onHidden)
  const onLostCtx = (e: Event) => {
    e.preventDefault()
    finish?.()
    onLost?.()
  }
  canvas.addEventListener('webglcontextlost', onLostCtx)

  pointerHolder.rotation.y = -pointer
  canvas.dataset.wheel3d = 'ready'

  const view: Wheel3D = {
    setRotation(r) {
      setRotor(r)
      requestRender()
    },

    spinTo(from, to, durationMs) {
      cancelAnimationFrame(raf)
      raf = 0
      hiHolder.visible = false
      canvas.dataset.wheel3d = 'spinning'
      return new Promise<void>((resolve) => {
        finish = () => {
          cancelAnimationFrame(raf)
          raf = 0
          setRotor(to)
          const end = ballAt(1, pointer)
          placeBall(end.angle, POCKET_R, end.y)
          finish = null
          canvas.dataset.pocket = String(pocketUnderBall())
          canvas.dataset.wheel3d = 'ready'
          draw()
          resolve()
        }
        if (durationMs <= 0) return finish()
        const start = performance.now()
        const frame = (now: number) => {
          const t = Math.min(1, (now - start) / durationMs)
          setRotor(from + (to - from) * easeOutQuart(t))
          const b = ballAt(t, pointer)
          placeBall(b.angle, b.r, b.y)
          draw()
          if (t < 1) raf = requestAnimationFrame(frame)
          else finish?.()
        }
        raf = requestAnimationFrame(frame)
      })
    },

    skip() {
      finish?.()
    },

    setPointer(p) {
      if (p === pointer) return
      pointer = p
      pointerHolder.rotation.y = -p
      if (ball.visible && !finish) {
        // Keep a landed ball under the pointer it landed at.
        ball.visible = shadow.visible = false
      }
      requestRender()
    },

    setHighlight(index) {
      hiHolder.visible = index !== null
      if (index !== null) hiHolder.rotation.y = -index * STEP
      requestRender()
    },

    refreshTheme() {
      theme = readTheme(host)
      brass.color.set(theme.brass)
      brassDim.color.set(theme.brassDim)
      lacquer.color.set(theme.ink3)
      lacquerDark.color.set(theme.ink2)
      hiMat.color.set(theme.brass2)
      ballMat.color.set(theme.ivory)
      drawDisc(discCanvas, theme)
      discTex.needsUpdate = true
      requestRender()
    },

    dispose() {
      disposed = true
      finish?.()
      cancelAnimationFrame(raf)
      cancelAnimationFrame(pending)
      ro.disconnect()
      document.removeEventListener('visibilitychange', onHidden)
      canvas.removeEventListener('webglcontextlost', onLostCtx)
      scene.traverse((o) => {
        const mesh = o as THREE.Mesh
        if (!mesh.isMesh) return
        mesh.geometry.dispose()
        const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material]
        for (const mat of mats) {
          for (const v of Object.values(mat)) if ((v as THREE.Texture)?.isTexture) (v as THREE.Texture).dispose()
          mat.dispose()
        }
      })
      seps.dispose()
      envRT.dispose()
      renderer.dispose()
      renderer.forceContextLoss()
      canvas.remove()
    },
  }
  return view
}
