import { Suspense, useEffect, useMemo, useRef, useState, type KeyboardEvent } from "react";
import { Link, useNavigate } from "react-router";
import { Canvas, useFrame, useThree, type ThreeEvent } from "@react-three/fiber";
import { OrbitControls, useGLTF } from "@react-three/drei";
import * as THREE from "three";
import type { OrbitControls as OrbitControlsImpl } from "three-stdlib";
import { exhibits } from "../lib/exhibits";
import { rooms } from "../lib/rooms";
import type { Exhibit } from "../lib/types";
import { useVisited } from "../hooks/useVisited";
import { useReducedMotion } from "../hooks/useReducedMotion";

const MODEL_URL = "/models/hall.glb";
const HALL = { w: 30, d: 20, h: 6 };
const EYE = 1.7;

/** Exhibits that have a frame in the hall, in room order then slot order. */
const hallExhibits = rooms.flatMap((r) =>
  exhibits
    .filter((e) => e.room === r.id && e.hallSlot)
    .sort((a, b) => (a.hallSlot ?? "").localeCompare(b.hallSlot ?? "")),
);

interface Slot {
  exhibit: Exhibit;
  position: THREE.Vector3;
  /** horizontal direction the frame faces (towards the visitor) */
  facing: THREE.Vector3;
}

/** Frames of the code-built hall: 3 rooms on the back wall, one on each side wall. */
function proceduralSlots(): Slot[] {
  const walls: Record<string, { center: THREE.Vector3; along: THREE.Vector3; facing: THREE.Vector3 }> = {
    climat: { center: new THREE.Vector3(-9.5, 0, -HALL.d / 2 + 0.05), along: new THREE.Vector3(1, 0, 0), facing: new THREE.Vector3(0, 0, 1) },
    sante: { center: new THREE.Vector3(0, 0, -HALL.d / 2 + 0.05), along: new THREE.Vector3(1, 0, 0), facing: new THREE.Vector3(0, 0, 1) },
    espace: { center: new THREE.Vector3(9.5, 0, -HALL.d / 2 + 0.05), along: new THREE.Vector3(1, 0, 0), facing: new THREE.Vector3(0, 0, 1) },
    societe: { center: new THREE.Vector3(-HALL.w / 2 + 0.05, 0, 1), along: new THREE.Vector3(0, 0, 1), facing: new THREE.Vector3(1, 0, 0) },
    inventions: { center: new THREE.Vector3(HALL.w / 2 - 0.05, 0, 1), along: new THREE.Vector3(0, 0, -1), facing: new THREE.Vector3(-1, 0, 0) },
  };
  return rooms.flatMap((room) => {
    const list = hallExhibits.filter((e) => e.room === room.id);
    const wall = walls[room.id];
    if (!wall) return [];
    return list.map((exhibit, i) => ({
      exhibit,
      position: wall.center.clone().addScaledVector(wall.along, (i - (list.length - 1) / 2) * 2.6).setY(2.2),
      facing: wall.facing.clone(),
    }));
  });
}

function cameraFor(slot: Slot) {
  return {
    position: slot.position.clone().addScaledVector(slot.facing, 4.2).setY(EYE + 0.3),
    target: slot.position.clone(),
  };
}

const OVERVIEW = { position: new THREE.Vector3(0, 4.5, 11), target: new THREE.Vector3(0, 1.8, -3) };

/* ------------------------------------------------------------------ */

function useSafeTexture(url: string) {
  const [texture, setTexture] = useState<THREE.Texture | null>(null);
  useEffect(() => {
    let alive = true;
    new THREE.TextureLoader().load(
      url,
      (t) => {
        t.colorSpace = THREE.SRGBColorSpace;
        if (alive) setTexture(t);
      },
      undefined,
      () => alive && setTexture(null),
    );
    return () => {
      alive = false;
    };
  }, [url]);
  return texture;
}

interface FrameProps {
  slot: Slot;
  focused: boolean;
  faded: boolean;
  onOpen: (id: string) => void;
  onHover: (id: string | null) => void;
}

function Frame({ slot, focused, faded, onOpen, onHover }: FrameProps) {
  const texture = useSafeTexture(slot.exhibit.image);
  const color = rooms.find((r) => r.id === slot.exhibit.room)?.color ?? "#888888";
  const quaternion = useMemo(
    () => new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), slot.facing),
    [slot.facing],
  );

  const click = (e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation();
    onOpen(slot.exhibit.id);
  };

  return (
    <group position={slot.position} quaternion={quaternion}>
      {/* frame border: moon yellow when focused */}
      <mesh position={[0, 0, -0.02]}>
        <planeGeometry args={[2.3, 1.5]} />
        <meshStandardMaterial color={focused ? "#F2D45C" : "#1E2752"} />
      </mesh>
      <mesh
        onClick={click}
        onPointerOver={(e) => {
          e.stopPropagation();
          onHover(slot.exhibit.id);
          document.body.style.cursor = "pointer";
        }}
        onPointerOut={() => {
          onHover(null);
          document.body.style.cursor = "";
        }}
      >
        <planeGeometry args={[2, 1.2]} />
        {texture ? (
          <meshBasicMaterial map={texture} color={faded ? "#6b6f80" : "#ffffff"} toneMapped={false} />
        ) : (
          <meshStandardMaterial color={color} emissive={color} emissiveIntensity={faded ? 0.1 : 0.45} />
        )}
      </mesh>
      {/* label strip under the frame */}
      <mesh position={[0, -0.95, 0]}>
        <planeGeometry args={[2, 0.18]} />
        <meshStandardMaterial color={color} />
      </mesh>
    </group>
  );
}

function ProceduralHall() {
  return (
    <group>
      <mesh rotation-x={-Math.PI / 2} receiveShadow>
        <planeGeometry args={[HALL.w, HALL.d]} />
        <meshStandardMaterial color="#cfd2da" roughness={0.9} />
      </mesh>
      {/* walls */}
      <mesh position={[0, HALL.h / 2, -HALL.d / 2]}>
        <planeGeometry args={[HALL.w, HALL.h]} />
        <meshStandardMaterial color="#f4f5f9" />
      </mesh>
      <mesh position={[-HALL.w / 2, HALL.h / 2, 0]} rotation-y={Math.PI / 2}>
        <planeGeometry args={[HALL.d, HALL.h]} />
        <meshStandardMaterial color="#eef0f5" />
      </mesh>
      <mesh position={[HALL.w / 2, HALL.h / 2, 0]} rotation-y={-Math.PI / 2}>
        <planeGeometry args={[HALL.d, HALL.h]} />
        <meshStandardMaterial color="#eef0f5" />
      </mesh>
      {/* atrium: a low round pedestal under a skylight disc */}
      <mesh position={[0, 0.25, 0]}>
        <cylinderGeometry args={[2.2, 2.2, 0.5, 48]} />
        <meshStandardMaterial color="#ffffff" />
      </mesh>
      <mesh position={[0, HALL.h - 0.01, 0]} rotation-x={Math.PI / 2}>
        <circleGeometry args={[3, 48]} />
        <meshBasicMaterial color="#fbefb8" />
      </mesh>
      {/* warm light strips along the back wall */}
      {[-9.5, 0, 9.5].map((x) => (
        <mesh key={x} position={[x, 4.2, -HALL.d / 2 + 0.06]}>
          <planeGeometry args={[8.5, 0.08]} />
          <meshBasicMaterial color="#F2D45C" />
        </mesh>
      ))}
    </group>
  );
}

/** Loads the Blender hall and returns its frame slots (objects named like "climat-1"). */
function GlbHall({ onSlots }: { onSlots: (slots: Slot[]) => void }) {
  const { scene } = useGLTF(MODEL_URL);
  useEffect(() => {
    scene.updateMatrixWorld(true);
    const center = new THREE.Vector3(0, 0, 0);
    const slots: Slot[] = [];
    for (const exhibit of hallExhibits) {
      if (!exhibit.hallSlot) continue;
      const obj = scene.getObjectByName(exhibit.hallSlot);
      if (!obj) continue;
      obj.visible = false; // our own Frame is drawn in its place
      const position = obj.getWorldPosition(new THREE.Vector3());
      const facing = center.clone().sub(position).setY(0).normalize();
      slots.push({ exhibit, position: position.addScaledVector(facing, 0.03), facing });
    }
    onSlots(slots);
  }, [scene, onSlots]);
  return <primitive object={scene} />;
}

function CameraRig({ slot, controls, instant }: { slot: Slot | null; controls: React.RefObject<OrbitControlsImpl | null>; instant: boolean }) {
  const { camera } = useThree();
  const goal = useRef(OVERVIEW);
  const moving = useRef(true);

  useEffect(() => {
    goal.current = slot ? cameraFor(slot) : OVERVIEW;
    moving.current = true;
  }, [slot]);

  useFrame((_, dt) => {
    const c = controls.current;
    if (!moving.current || !c) return;
    const k = instant ? 1 : 1 - Math.exp(-dt * 4);
    camera.position.lerp(goal.current.position, k);
    c.target.lerp(goal.current.target, k);
    c.update();
    if (camera.position.distanceTo(goal.current.position) < 0.01) moving.current = false;
  });

  useEffect(() => {
    const c = controls.current;
    if (!c) return;
    const stop = () => {
      moving.current = false;
    };
    c.addEventListener("start", stop);
    return () => c.removeEventListener("start", stop);
  }, [controls]);

  return null;
}

function Loading() {
  return (
    <div className="absolute inset-0 grid place-items-center bg-nuit text-lg font-semibold text-cartel" role="status">
      Le hall se charge…
    </div>
  );
}

/* ------------------------------------------------------------------ */

export function Hall3D() {
  const navigate = useNavigate();
  const { isVisited } = useVisited();
  const reduced = useReducedMotion();
  const controls = useRef<OrbitControlsImpl | null>(null);
  const [mode, setMode] = useState<"checking" | "glb" | "procedural">("checking");
  const [glbSlots, setGlbSlots] = useState<Slot[] | null>(null);
  const [focusedId, setFocusedId] = useState<string | null>(null);
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const buttons = useRef<(HTMLButtonElement | null)[]>([]);

  // Use the Blender model only if it really exists (a missing file comes back as the HTML page).
  useEffect(() => {
    let alive = true;
    fetch(MODEL_URL, { method: "HEAD" })
      .then((r) => {
        const type = r.headers.get("content-type") ?? "";
        if (alive) setMode(r.ok && !type.includes("text/html") ? "glb" : "procedural");
      })
      .catch(() => alive && setMode("procedural"));
    return () => {
      alive = false;
    };
  }, []);

  const procedural = useMemo(() => proceduralSlots(), []);
  const slots = mode === "glb" && glbSlots?.length ? glbSlots : procedural;
  const focusedSlot = slots.find((s) => s.exhibit.id === focusedId) ?? null;
  const open = (id: string) => navigate(`/expo/${id}`);

  const onListKey = (e: KeyboardEvent<HTMLUListElement>) => {
    const i = buttons.current.findIndex((b) => b === document.activeElement);
    if (i < 0) return;
    const delta = e.key === "ArrowRight" || e.key === "ArrowDown" ? 1 : e.key === "ArrowLeft" || e.key === "ArrowUp" ? -1 : 0;
    if (!delta) return;
    e.preventDefault();
    buttons.current[(i + delta + slots.length) % slots.length]?.focus();
  };

  const label = (id: string | null) => slots.find((s) => s.exhibit.id === id)?.exhibit;
  const shown = label(hoveredId) ?? label(focusedId);

  return (
    <div className="on-dark bg-nuit text-cartel">
      <div className="mx-auto flex max-w-7xl flex-wrap items-end justify-between gap-4 px-4 pt-8">
        <div>
          <h1 className="text-4xl font-extrabold sm:text-5xl">Le hall 3D</h1>
          <p className="mt-2 max-w-2xl text-mur">
            Faites glisser pour regarder autour de vous, cliquez sur un tableau pour l'ouvrir.
            Au clavier, parcourez la liste des pièces avec Tab ou les flèches : la caméra vous suit.
          </p>
        </div>
        <Link to="/salles" viewTransition className="btn-moon">
          Vue 2D
        </Link>
      </div>

      <div className="mx-auto grid max-w-7xl gap-4 px-4 py-6 lg:grid-cols-[1fr_18rem]">
        <div className="relative h-[60vh] min-h-80 overflow-hidden rounded-lg ring-1 ring-white/15">
          {mode === "checking" ? (
            <Loading />
          ) : (
            <Suspense fallback={<Loading />}>
              <Canvas
                camera={{ position: OVERVIEW.position.toArray(), fov: 55 }}
                dpr={[1, 1.75]}
                aria-label="Vue en trois dimensions du hall du musée"
                role="img"
              >
                <color attach="background" args={["#121A3A"]} />
                <hemisphereLight args={["#ffffff", "#9aa0b4", 1.6]} />
                <directionalLight position={[6, 10, 8]} intensity={1.4} />
                <pointLight position={[0, 5.5, 0]} intensity={18} color="#fbefb8" />
                {mode === "glb" ? <GlbHall onSlots={setGlbSlots} /> : <ProceduralHall />}
                {slots.map((s) => (
                  <Frame
                    key={s.exhibit.id}
                    slot={s}
                    focused={s.exhibit.id === focusedId || s.exhibit.id === hoveredId}
                    faded={!isVisited(s.exhibit.id)}
                    onOpen={open}
                    onHover={setHoveredId}
                  />
                ))}
                <OrbitControls
                  ref={controls}
                  makeDefault
                  enablePan={false}
                  minDistance={2}
                  maxDistance={16}
                  maxPolarAngle={Math.PI / 2 - 0.05}
                />
                <CameraRig slot={focusedSlot} controls={controls} instant={reduced} />
              </Canvas>
            </Suspense>
          )}
          {shown && (
            <p className="pointer-events-none absolute bottom-3 left-3 right-3 rounded bg-nuit/90 px-3 py-2 font-semibold" aria-hidden="true">
              {shown.year} – {shown.title}
            </p>
          )}
        </div>

        <nav aria-label="Pièces du hall">
          <h2 className="mb-2 text-lg font-bold">Pièces exposées</h2>
          <ul className="flex max-h-[60vh] flex-col gap-1 overflow-y-auto pr-1" onKeyDown={onListKey}>
            {slots.map((s, i) => (
              <li key={s.exhibit.id}>
                <button
                  ref={(el) => {
                    buttons.current[i] = el;
                  }}
                  type="button"
                  onFocus={() => setFocusedId(s.exhibit.id)}
                  onClick={() => open(s.exhibit.id)}
                  className={`w-full rounded px-3 py-2 text-left hover:bg-nuit-2 ${focusedId === s.exhibit.id ? "bg-nuit-2" : ""}`}
                >
                  <span className="block font-semibold">{s.exhibit.title}</span>
                  <span className="block text-sm text-mur">
                    {s.exhibit.year}
                    {!isVisited(s.exhibit.id) && ", souvenir effacé"}
                  </span>
                </button>
              </li>
            ))}
          </ul>
          <button type="button" onClick={() => setFocusedId(null)} className="mt-3 text-sm font-semibold text-lune underline">
            Revenir à la vue d'ensemble
          </button>
        </nav>
      </div>
    </div>
  );
}

// React Router `lazy` expects a named `Component` export
export { Hall3D as Component };
