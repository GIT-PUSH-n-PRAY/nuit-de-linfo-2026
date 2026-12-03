// /salles: the five universes as worlds linked like a constellation, the atrium (timeline) at its heart.
// Hovering a world, or a room card in the HTML list, lights it up (cosmosStore.focusRoom).
import { useMemo, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { Line, Text } from "@react-three/drei";
import * as THREE from "three";
import { cosmosStore } from "../../context/cosmosStore";
import { useCosmos, useWarp } from "../../hooks/useCosmos";
import { useVisited } from "../../hooks/useVisited";
import { exhibitsInRoom, roomJump, rooms } from "../../lib/rooms";
import { DISPLAY_FONT } from "../../three/memoryMaterial";
import { getHaloTexture } from "../../three/halo";
import { Planet } from "./Planet";

const POSITIONS: Record<string, [number, number, number]> = {
  climat: [-5.4, 1.5, -1],
  sante: [-2.5, -2.3, 0.6],
  espace: [0.4, 2.7, -2],
  societe: [3.2, -2.1, 0],
  inventions: [5.8, 1.2, -1.4],
};
const CORE: [number, number, number] = [0.3, 0, 0.4];

function setCursor(on: boolean) {
  document.body.style.cursor = on ? "pointer" : "";
}

export function Constellation({ still }: { still: boolean }) {
  const group = useRef<THREE.Group>(null);
  const { viewport } = useThree();
  const { focusRoom } = useCosmos();
  const { isVisited } = useVisited();
  const warp = useWarp();

  const wide = viewport.aspect > 1.1;
  const scale = wide ? Math.min(1, (viewport.width * 0.56) / 14) : Math.min(0.75, viewport.width / 14.5);
  const offset: [number, number, number] = wide ? [viewport.width * 0.19, -0.2, 0] : [0, -viewport.height * 0.09, 0];

  const lines = useMemo(() => {
    const order = ["climat", "sante", "espace", "societe", "inventions"];
    const pts = order.map((id) => POSITIONS[id] ?? CORE);
    return [...pts.slice(0, -1).map((p, i) => [p, pts[i + 1] ?? p]), ...pts.map((p) => [p, CORE])] as [
      [number, number, number],
      [number, number, number],
    ][];
  }, []);

  useFrame((state) => {
    if (!group.current || still) return;
    const t = state.clock.elapsedTime;
    group.current.rotation.y = Math.sin(t * 0.08) * 0.18;
    group.current.rotation.x = Math.sin(t * 0.06) * 0.05;
  });

  return (
    <group position={offset} scale={scale}>
      <group ref={group}>
        {lines.map(([a, b], i) => (
          <Line key={i} points={[a, b]} color="#7dd3fc" lineWidth={1} transparent opacity={0.22} dashed={i >= 4} dashSize={0.25} gapSize={0.18} />
        ))}

        {/* the atrium: the present, 2026, where the timeline starts */}
        <group
          position={CORE}
          onClick={(e) => {
            e.stopPropagation();
            warp("/frise", { color: "#fbbf24" });
          }}
          onPointerOver={(e) => {
            e.stopPropagation();
            setCursor(true);
          }}
          onPointerOut={() => setCursor(false)}
        >
          <mesh>
            <sphereGeometry args={[0.32, 24, 16]} />
            <meshBasicMaterial color="#fde68a" toneMapped={false} />
          </mesh>
          <sprite scale={2.6}>
            <spriteMaterial map={getHaloTexture()} color="#fbbf24" transparent opacity={0.7} depthWrite={false} blending={THREE.AdditiveBlending} toneMapped={false} />
          </sprite>
          <Text font={DISPLAY_FONT} fontSize={0.3} position={[0, -0.75, 0]} color="#fde68a" anchorX="center" anchorY="top" letterSpacing={0.08}>
            2026 · LA FRISE
          </Text>
        </group>

        {rooms.map((room) => {
          const list = exhibitsInRoom(room.id);
          const restored = list.filter((e) => isVisited(e.id)).length / Math.max(1, list.length);
          const lit = focusRoom === room.id;
          return (
            <Planet
              key={room.id}
              position={POSITIONS[room.id] ?? CORE}
              colors={room.nebula}
              radius={0.85}
              glow={lit ? 1 : 0}
              spin={!still}
              restored={restored}
              scale={lit ? 1.18 : 1}
              onClick={(e) => {
                e.stopPropagation();
                warp(`/salle/${room.id}`, roomJump(room));
              }}
              onPointerOver={(e) => {
                e.stopPropagation();
                setCursor(true);
                cosmosStore.set({ focusRoom: room.id });
              }}
              onPointerOut={() => {
                setCursor(false);
                if (cosmosStore.get().focusRoom === room.id) cosmosStore.set({ focusRoom: null });
              }}
            >
              <Text
                font={DISPLAY_FONT}
                fontSize={0.34}
                maxWidth={3.4}
                textAlign="center"
                position={[0, -1.5, 0]}
                color={lit ? "#ffffff" : "#cbd5e1"}
                anchorX="center"
                anchorY="top"
              >
                {room.name}
              </Text>
            </Planet>
          );
        })}
      </group>
    </group>
  );
}
