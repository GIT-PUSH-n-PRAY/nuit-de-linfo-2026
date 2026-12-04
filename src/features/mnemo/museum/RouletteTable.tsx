// MNÉMO's "Table du Temps", standing in the museum's rotunda (MNEMO_STATION).
// The furniture is CC0 Poly Haven (src/data/credits.json): a round oak table, a grandfather clock,
// two painted stools, an oil lamp and a pocket watch. The roulette on the table is procedural:
// an oak bowl, a brass rotor carrying the 41 years (engine/labels.ts, in the museum's colours),
// and the ivory ball, which lands on the pocket core/spin.ts decided before it was thrown.
import { Suspense, useEffect, useMemo, useRef, useState } from 'react'
import { useFrame, type ThreeEvent } from '@react-three/fiber'
import { Billboard, Text, useGLTF } from '@react-three/drei'
import * as THREE from 'three'
import { FONTS } from '../../../design/fonts'
import { ROTUNDA, type Finish } from '../../../design/themes'
import { DecorModel } from '../../../components/three/museum/Decor'
import { blocker, useFinish, useTrim } from '../../../components/three/museum/finishes'
import { useNavSelect, type InspectMode, type Nav } from '../../../components/three/museum/nav'
import { useReducedMotion } from '../../../hooks/useReducedMotion'
import { MNEMO_STATION, type Station } from '../../../three/museumPlan'
import { easeOutQuart } from '../core/spin'
import type { WheelView } from '../core/spinController'
import { POCKETS, YEARS } from '../core/years'
import { BALL_RADIUS, ballAt, BOWL_IN, POCKET_R, surfaceY, toXZ } from '../engine/ballPath'
import { DISC_R, drawDisc, LABEL_FONT } from '../engine/labels'
import type { WheelTheme } from '../engine/theme'
import { detachView, TABLE_POINTER, type TableLink } from './tableLink'

const TAU = Math.PI * 2
const STEP = TAU / POCKETS
const U = 1 / 500 // the 2D wheel's SVG units → wheel units (1 = the bowl's radius, roughly)
const R_DISC = DISC_R * U
const R_POCKET_IN = 318 * U
const R_CONE = 312 * U
const R_HUB = 96 * U
/** wheel units → metres: a 1.15 m roulette, as wide as the table allows, so its years read from the chair */
const WHEEL_SCALE = 0.52
/** the wheel's outer skirt, in wheel units (see `skirt` below) */
const WHEEL_R = 1.13
/** the table top, in metres: its diameter, and at most its height */
const TABLE_D = 1.4
const TABLE_H = 0.86
/** the painted stools' seat (they are fitted 0.5 m tall) */
const STOOL_H = 0.5

/** The museum's palette on the wheel: black marble and oxblood pockets, brass, travertine figures. */
const MUSEUM_WHEEL: WheelTheme = {
  ink: '#14110d',
  ink2: '#1c1813',
  ink3: '#2a2219',
  felt: '#24513d',
  felt2: '#2f6b4f',
  feltDeep: '#173728',
  brass: ROTUNDA.trim.color,
  brass2: '#dcc28c',
  brassDim: '#7d6643',
  ivory: ROTUNDA.wall.color,
  pocketA: '#17191e',
  pocketB: '#6e2626',
}

/** The cloth on the table: the museum's felt finish, dyed casino green. */
const CLOTH: Finish = { map: '/textures/themes/felt', color: '#2f6b4f', tile: 0.6, reliefOnly: true }

const lathe = (pts: [number, number][], segs = 96) =>
  new THREE.LatheGeometry(
    pts.map(([r, y]) => new THREE.Vector2(r, y)),
    segs,
  )

/** Planar UVs seen from above, so the cone and the disc share the one canvas. */
function planarUV(geo: THREE.BufferGeometry) {
  const p = geo.getAttribute('position')
  const uv = new Float32Array(p.count * 2)
  for (let i = 0; i < p.count; i++) {
    uv[i * 2] = p.getX(i) / (2 * R_DISC) + 0.5
    uv[i * 2 + 1] = -p.getZ(i) / (2 * R_DISC) + 0.5
  }
  geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2))
  return geo
}

/** Pointer handlers shared by every part of the table: hover names it, a click walks up to it, then opens it. */
function useEvents(id: string, onHover: (id: string | null) => void, onSelect: (id: string, mode: InspectMode) => void) {
  return useMemo(
    () => ({
      onPointerOver: (e: ThreeEvent<PointerEvent>) => {
        e.stopPropagation()
        onHover(id)
        document.body.style.cursor = 'pointer'
      },
      onPointerMove: (e: ThreeEvent<PointerEvent>) => e.stopPropagation(),
      onPointerOut: () => {
        onHover(null)
        document.body.style.cursor = ''
      },
      onClick: (e: ThreeEvent<MouseEvent>) => {
        e.stopPropagation()
        if (e.delta > 6) return
        onSelect(id, 'model')
      },
    }),
    [id, onHover, onSelect],
  )
}

/** The Poly Haven table, fitted to TABLE_D across; reports the height of its top. */
function OakTable({ onTop }: { onTop: (y: number, width: number) => void }) {
  const { scene } = useGLTF('/models/decor/table_ronde.glb')
  const fit = useMemo(() => {
    const object = scene.clone(true)
    const box = new THREE.Box3().setFromObject(object)
    const size = box.getSize(new THREE.Vector3())
    // as wide as TABLE_D, but no higher than a gaming table (the model is a tall pedestal table)
    const s = Math.min(TABLE_D / Math.max(size.x, size.z, 1e-6), TABLE_H / Math.max(size.y, 1e-6))
    const c = box.getCenter(new THREE.Vector3())
    return { object, s, offset: new THREE.Vector3(-c.x * s, -box.min.y * s, -c.z * s), top: size.y * s, width: Math.max(size.x, size.z) * s }
  }, [scene])
  useEffect(() => onTop(fit.top, fit.width), [fit.top, fit.width, onTop])
  return (
    <group position={fit.offset} scale={fit.s}>
      <primitive object={fit.object} />
    </group>
  )
}

interface WheelProps {
  link: TableLink
  active: boolean
}

/** The roulette itself, in wheel units (scaled by the parent). It is the SpinController's view. */
function Wheel({ link, active }: WheelProps) {
  const reduced = useReducedMotion()
  const brass = useTrim({ color: ROTUNDA.trim.color, metalness: 0.9, roughness: 0.3 })
  const walnut = useMemo(() => new THREE.MeshStandardMaterial({ color: '#3b2717', roughness: 0.42, metalness: 0.05 }), [])
  const walnutDark = useMemo(() => new THREE.MeshStandardMaterial({ color: '#24170e', roughness: 0.55 }), [])
  const disc = useMemo(() => {
    const canvas = document.createElement('canvas')
    canvas.width = canvas.height = 1024
    drawDisc(canvas, MUSEUM_WHEEL)
    const map = new THREE.CanvasTexture(canvas)
    map.colorSpace = THREE.SRGBColorSpace
    map.anisotropy = 8
    return { canvas, map, mat: new THREE.MeshStandardMaterial({ map, roughness: 0.7, metalness: 0.05 }) }
  }, [])
  // the years are engraved in IBM Plex Mono: redraw once the face is there
  useEffect(() => {
    let live = true
    void document.fonts?.load(LABEL_FONT).then(() => {
      if (!live) return
      drawDisc(disc.canvas, MUSEUM_WHEEL)
      disc.map.needsUpdate = true
    })
    return () => {
      live = false
    }
  }, [disc])

  const geo = useMemo(() => {
    const star = new THREE.Shape()
    const pts = [0, -58, 14, -14, 58, 0, 14, 14, 0, 58, -14, 14, -58, 0, -14, -14]
    for (let i = 0; i < pts.length; i += 2) {
      const x = (pts[i] ?? 0) * U
      const y = (pts[i + 1] ?? 0) * U
      if (i === 0) star.moveTo(x, y)
      else star.lineTo(x, y)
    }
    return {
      track: lathe([
        [BOWL_IN, surfaceY(BOWL_IN) - 0.03],
        [BOWL_IN, surfaceY(BOWL_IN)],
        [1.045, surfaceY(1.045)],
        [1.06, 0.16],
        [1.06, -0.12],
      ]),
      skirt: lathe([
        [1.1, 0.16],
        [1.13, 0.1],
        [1.13, -0.16],
        [0.95, -0.2],
      ]),
      lip: new THREE.TorusGeometry(1.08, 0.028, 12, 128).rotateX(Math.PI / 2),
      disc: planarUV(new THREE.CircleGeometry(R_DISC, 128).rotateX(-Math.PI / 2)),
      rim: lathe([
        [R_DISC, 0.055],
        [BOWL_IN - 0.002, 0.05],
        [BOWL_IN - 0.002, -0.04],
      ]),
      cone: planarUV(
        lathe([
          [R_POCKET_IN, 0.035],
          [R_CONE, 0.04],
          [R_HUB + 18 * U, 0.12],
        ]),
      ),
      hub: lathe(
        [
          [R_HUB + 18 * U, 0.12],
          [R_HUB, 0.13],
          [R_HUB, 0.16],
          [R_HUB * 0.62, 0.165],
          [R_HUB * 0.62, 0.19],
          [0.001, 0.2],
        ],
        64,
      ),
      star: new THREE.ExtrudeGeometry(star, { depth: 0.03, bevelEnabled: true, bevelSize: 0.004, bevelThickness: 0.006, bevelSegments: 1 }).rotateX(-Math.PI / 2),
      sep: new THREE.BoxGeometry(0.011, 0.05, R_DISC - R_POCKET_IN),
      hi: new THREE.RingGeometry(R_POCKET_IN, R_DISC, 3, 1, Math.PI / 2 - STEP / 2, STEP).rotateX(-Math.PI / 2),
      ball: new THREE.SphereGeometry(BALL_RADIUS, 24, 12),
      pointer: new THREE.ConeGeometry(0.035, 0.11, 4).rotateX(Math.PI / 2),
    }
  }, [])
  useEffect(
    () => () => {
      for (const g of Object.values(geo)) g.dispose()
      disc.map.dispose()
      disc.mat.dispose()
      walnut.dispose()
      walnutDark.dispose()
    },
    [geo, disc, walnut, walnutDark],
  )

  const rotor = useRef<THREE.Group>(null)
  const ball = useRef<THREE.Mesh>(null)
  const seps = useRef<THREE.InstancedMesh>(null)
  const hi = useRef<THREE.Group>(null)
  useEffect(() => {
    const m = seps.current
    if (!m) return
    const mat = new THREE.Matrix4()
    const q = new THREE.Quaternion()
    const y = new THREE.Vector3(0, 1, 0)
    const mid = (R_DISC + R_POCKET_IN) / 2
    for (let i = 0; i < POCKETS; i++) {
      const a = (i + 0.5) * STEP
      const [x, z] = toXZ(a, mid)
      q.setFromAxisAngle(y, -a)
      mat.compose(new THREE.Vector3(x, 0.025, z), q, new THREE.Vector3(1, 1, 1))
      m.setMatrixAt(i, mat)
    }
    m.instanceMatrix.needsUpdate = true
  }, [])

  // The spin in progress, advanced by useFrame. The view the SpinController drives.
  const spin = useRef<{ from: number; to: number; start: number; ms: number; done: () => void } | null>(null)
  const [landed, setLanded] = useState<number | null>(null)
  useEffect(() => {
    const { controller } = link
    const setRotor = (r: number) => rotor.current && (rotor.current.rotation.y = -r)
    const placeBall = (t: number) => {
      const b = ballAt(t, TABLE_POINTER)
      const [x, z] = toXZ(b.angle, t >= 1 ? POCKET_R : b.r)
      ball.current?.position.set(x, b.y, z)
      if (ball.current) ball.current.visible = true
    }
    const view: WheelView = {
      setRotation: setRotor,
      spinTo: (from, to, ms) =>
        new Promise<void>((resolve) => {
          setLanded(null)
          const done = () => {
            spin.current = null
            setRotor(to)
            placeBall(1)
            resolve()
          }
          if (ms <= 0) return done()
          spin.current = { from, to, start: performance.now(), ms, done }
        }),
      skip: () => spin.current?.done(),
    }
    controller.setView(view)
    const unsub = controller.subscribe(() => setLanded(controller.state === 'landed' ? controller.index : null))
    // rAF stops in a background tab: land now rather than hang the round
    const onHidden = () => document.hidden && spin.current?.done()
    document.addEventListener('visibilitychange', onHidden)
    return () => {
      unsub()
      document.removeEventListener('visibilitychange', onHidden)
      spin.current?.done()
      detachView(link)
    }
  }, [link])

  useFrame(() => {
    const s = spin.current
    if (s) {
      const t = Math.min(1, (performance.now() - s.start) / s.ms)
      if (rotor.current) rotor.current.rotation.y = -(s.from + (s.to - s.from) * easeOutQuart(t))
      const b = ballAt(t, TABLE_POINTER)
      const [x, z] = toXZ(b.angle, b.r)
      ball.current?.position.set(x, b.y, z)
      if (ball.current) ball.current.visible = true
      if (t >= 1) s.done()
    }
    if (hi.current) {
      hi.current.visible = landed !== null
      if (landed !== null) hi.current.rotation.y = -landed * STEP
    }
  })

  // a slow idle turn while nobody plays, like a wheel waiting for its croupier
  useFrame((_, dt) => {
    if (spin.current || active || reduced || !rotor.current || link.controller.state === 'landed') return
    rotor.current.rotation.y -= dt * 0.12
    link.rest(-rotor.current.rotation.y)
  })

  return (
    <group>
      {/* the bowl does not turn */}
      <mesh geometry={geo.track} material={walnut} />
      <mesh geometry={geo.skirt} material={walnutDark} />
      <mesh geometry={geo.lip} material={brass} position={[0, 0.165, 0]} />
      {/* the pointer, on the visitor's side */}
      <group rotation={[0, -TABLE_POINTER, 0]}>
        <mesh geometry={geo.pointer} material={brass} position={[0, 0.2, -1.02]} />
      </group>
      {/* the rotor turns */}
      <group ref={rotor}>
        <mesh geometry={geo.disc} material={disc.mat} />
        <mesh geometry={geo.rim} material={brass} />
        <mesh geometry={geo.cone} material={disc.mat} />
        <mesh geometry={geo.hub} material={walnutDark} />
        <mesh geometry={geo.star} material={brass} position={[0, 0.195, 0]} />
        <instancedMesh ref={seps} args={[geo.sep, brass, POCKETS]} />
        <group ref={hi} visible={false}>
          <mesh geometry={geo.hi} position={[0, 0.003, 0]}>
            <meshBasicMaterial color={MUSEUM_WHEEL.brass2} transparent opacity={0.7} depthWrite={false} toneMapped={false} />
          </mesh>
        </group>
      </group>
      <mesh ref={ball} geometry={geo.ball} visible={false}>
        <meshStandardMaterial color={ROTUNDA.wall.color} roughness={0.2} />
      </mesh>
      <ResultPlaque year={landed === null ? null : (YEARS[landed] ?? null)} show={active} brass={brass} />
    </group>
  )
}

/** every digit, so the font's atlas holds them all before the first result (no upload when it lands) */
const ALL_DIGITS = '0123456789'
/** the plaque's rise, in ms */
const RISE_MS = 450

/**
 * The year the ball landed on, in large brass figures on a plaque that rises behind the wheel and
 * faces the visitor: the ball itself sits on that year's pocket and hides it. Mounted hidden from
 * the start, holding every digit, so the museum's warm-up compiles it and the font's atlas has the
 * glyphs before the first spin; it rises only once its text is laid out, never on the previous year.
 */
function ResultPlaque({ year, show, brass }: { year: number | null; show: boolean; brass: THREE.Material }) {
  const reduced = useReducedMotion()
  const group = useRef<THREE.Group>(null)
  const geo = useMemo(
    () => ({
      frame: new THREE.PlaneGeometry(1.16, 0.64),
      plate: new THREE.PlaneGeometry(1.1, 0.58),
    }),
    [],
  )
  const ink = useMemo(() => new THREE.MeshBasicMaterial({ color: MUSEUM_WHEEL.ink, toneMapped: false }), [])
  useEffect(
    () => () => {
      geo.frame.dispose()
      geo.plate.dispose()
      ink.dispose()
    },
    [geo, ink],
  )
  // the year whose figures are laid out (troika lays text out off the main thread), and since when
  const risen = useRef<{ text: string; at: number } | null>(null)
  const onSync = useMemo(
    () => (mesh: { text?: unknown }) => {
      const text = String(mesh.text)
      if (text !== ALL_DIGITS && text !== risen.current?.text) risen.current = { text, at: performance.now() }
    },
    [],
  )
  const label = year === null ? null : String(year)

  useFrame(() => {
    const g = group.current
    if (!g) return
    const r = risen.current
    const on = show && r !== null && r.text === label
    g.visible = on
    if (!on) return
    const t = reduced ? 1 : Math.min(1, (performance.now() - r.at) / RISE_MS)
    const s = 0.0001 + easeOutQuart(t) * 0.9999
    g.scale.setScalar(s)
    g.position.y = 0.55 + 0.25 * easeOutQuart(t)
  })

  return (
    <group ref={group} position={[0, 0.55, 1.05]} scale={0.0001} visible={false}>
      <Billboard>
        <mesh geometry={geo.frame} material={brass} position={[0, 0, -0.012]} />
        <mesh geometry={geo.plate} material={ink} position={[0, 0, -0.006]} />
        <Text font={FONTS.mono} fontSize={0.056} position={[0, 0.19, 0]} color={MUSEUM_WHEEL.brass} anchorX="center" anchorY="middle" letterSpacing={0.08}>
          LA BILLE S’ARRÊTE SUR
        </Text>
        <Text font={FONTS.archives} fontSize={0.3} position={[0, -0.06, 0]} color={MUSEUM_WHEEL.brass2} anchorX="center" anchorY="middle" onSync={onSync}>
          {label ?? ALL_DIGITS}
        </Text>
      </Billboard>
    </group>
  )
}

function Cloth({ y, width }: { y: number; width: number }) {
  const felt = useFinish(CLOTH, { roughness: 0.95 })
  return (
    <mesh material={felt} position={[0, y + 0.004, 0]} rotation={[-Math.PI / 2, 0, 0]}>
      <circleGeometry args={[width / 2 - 0.06, 64]} />
    </mesh>
  )
}

export interface RouletteTableProps {
  station: Station
  link: TableLink
  /** the visitor is at the table or playing: the wheel stops idling, the edge lights up */
  active: boolean
  open: boolean
  onHover: (id: string | null) => void
  onSelect: (id: string, mode: InspectMode) => void
}

export function RouletteTable({ station, link, active, open, onHover, onSelect }: RouletteTableProps) {
  const [{ top, width }, setTop] = useState({ top: 0.76, width: TABLE_D })
  const onTop = useMemo(() => (t: number, w: number) => setTop({ top: t, width: w }), [])
  const events = useEvents(station.id, onHover, onSelect)
  const lamp = useMemo(() => {
    const l = new THREE.SpotLight('#ffd9a0', 18, 6, 0.55, 0.6, 1.6)
    l.position.set(0, 3.1, -0.9)
    l.target.position.set(0, 0.7, 0)
    return l
  }, [])
  useEffect(() => () => lamp.dispose(), [lamp])
  const ring = useRef<THREE.MeshBasicMaterial>(null)
  useFrame((_, dt) => {
    if (ring.current) ring.current.opacity += ((active && !open ? 0.85 : 0) - ring.current.opacity) * (1 - Math.exp(-dt * 8))
  })

  return (
    <group position={[station.x, 0, station.z]} rotation={[0, station.ry ?? 0, 0]}>
      <group {...events}>
        <Suspense fallback={null}>
          <OakTable onTop={onTop} />
          <Cloth y={top} width={width} />
        </Suspense>
        <group position={[0, top + 0.03, 0]} scale={Math.min(WHEEL_SCALE, (width / 2 - 0.09) / WHEEL_R)}>
          <Wheel link={link} active={active} />
        </group>
        {/* an invisible drum around the table, so the whole table is one target for the pointer */}
        <mesh position={[0, 0.6, 0]} visible={false}>
          <cylinderGeometry args={[TABLE_D / 2 + 0.05, TABLE_D / 2 + 0.05, 1.2, 24]} />
        </mesh>
      </group>
      {/* the museum's selection cue: a thin brass ring on the floor */}
      <mesh position={[0, 0.012, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[TABLE_D / 2 + 0.25, TABLE_D / 2 + 0.29, 96]} />
        <meshBasicMaterial ref={ring} color={ROTUNDA.trim.color} transparent opacity={0} toneMapped={false} depthWrite={false} />
      </mesh>
      <Suspense fallback={null}>
        <group {...blocker}>
          <DecorModel url="/models/decor/horloge_comtoise.glb" size={2.15} position={[0, 0, 1.05]} rotation={Math.PI} />
          <DecorModel url="/models/decor/tabouret.glb" size={0.5} position={[-1.05, 0, 0.15]} rotation={0.4} />
          <DecorModel url="/models/decor/tabouret.glb" size={0.5} position={[1.05, 0, 0.15]} rotation={-0.3} />
        </group>
        {/* the wheel takes the table top: the lamp and the watch wait on the stools */}
        <DecorModel url="/models/decor/lampe_huile.glb" size={0.34} position={[1.05, STOOL_H, 0.15]} />
        <DecorModel url="/models/decor/montre_gousset.glb" size={0.085} position={[-1.05, STOOL_H + 0.005, 0.15]} rotation={0.8} />
      </Suspense>
      {/* its name on the floor, in the rotunda's lettering, read from where you stand */}
      <group position={[0, 0.011, -1.25]} rotation={[0, Math.PI, 0]}>
        <group rotation={[-Math.PI / 2, 0, 0]}>
          <Text font={FONTS.archives} fontSize={0.2} color="#2a2016" anchorX="center" anchorY="middle">
            {station.title}
          </Text>
          <Text font={FONTS.mono} fontSize={0.085} position={[0, -0.2, 0]} color="#5b4f40" anchorX="center" anchorY="middle">
            MNÉMO · LE CROUPIER DU TEMPS
          </Text>
        </group>
      </group>
      <primitive object={lamp} />
      <primitive object={lamp.target} />
    </group>
  )
}

/** The table as the museum mounts it (lazily, inside GalleryScene's canvas), wired to the visitor's navigation. */
export default function MnemoStation({ nav, link, onSelect }: { nav: Nav; link: TableLink; onSelect: (id: string, mode: InspectMode) => void }) {
  const station = (nav.plan.stations ?? []).find((s) => s.id === MNEMO_STATION.id)
  const sid = station?.id
  // only what the table shows: hovering an exhibit elsewhere does not re-render the table
  const active = useNavSelect(nav, (s) => !!sid && (s.focus === sid || s.hover === sid || s.inspect?.id === sid))
  const open = useNavSelect(nav, (s) => !!sid && s.inspect?.id === sid)
  const onHover = useMemo(() => (id: string | null) => nav.set({ hover: id }), [nav])
  if (!station) return null
  return (
    <RouletteTable
      station={station}
      link={link}
      active={active}
      open={open}
      onHover={onHover}
      onSelect={onSelect}
    />
  )
}

useGLTF.preload('/models/decor/table_ronde.glb')
