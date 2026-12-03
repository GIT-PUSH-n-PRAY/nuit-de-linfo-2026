// A wing's period objects (src/data/props.ts): each on its own plinth against the wall, with a
// small name card facing the visitor. Plinths take the era's finish, like the vitrines.
import { Suspense } from "react";
import { Text } from "@react-three/drei";
import { FONTS } from "../../../design/fonts";
import { THEMES } from "../../../design/themes";
import { PROP_R, type PropPlan, type WingPlan } from "../../../three/museumPlan";
import { DecorModel } from "./Decor";
import { useTrim } from "./finishes";

const COLUMN = 1.0;
const LOW = 0.14;

function PropStand({ prop, room }: { prop: PropPlan; room: WingPlan["room"] }) {
  const t = THEMES[room].archives;
  const trim = useTrim(t.trim);
  const h = prop.low ? LOW : COLUMN;
  const r = prop.low ? PROP_R + 0.22 : PROP_R;
  return (
    // the plinth's front (+z) faces across the wing
    <group position={[prop.x, 0, prop.z]} rotation={[0, (-prop.side * Math.PI) / 2, 0]} userData={{ casts: true }}>
      <mesh position={[0, h / 2, 0]}>
        <cylinderGeometry args={[r, r, h, 40]} />
        <meshStandardMaterial color="#ebe5d8" roughness={0.85} />
      </mesh>
      <mesh material={trim} position={[0, h + 0.012, 0]}>
        <cylinderGeometry args={[r + 0.02, r + 0.02, 0.024, 40]} />
      </mesh>
      <Suspense fallback={null}>
        <DecorModel url={prop.model} size={prop.size ?? 0.5} position={[0, h + 0.024, 0]} />
      </Suspense>
      {/* the name card, on a little stand in front of the plinth */}
      <group position={[0, prop.low ? 0.32 : 0.78, r + (prop.low ? 0.12 : 0.03)]} rotation={[-0.35, 0, 0]}>
        <mesh>
          <boxGeometry args={[0.46, 0.15, 0.012]} />
          <meshStandardMaterial color={t.label.card} emissive={t.label.card} emissiveIntensity={0.35} roughness={0.8} />
        </mesh>
        <Text font={t.font} fontSize={0.042} maxWidth={0.42} position={[0, 0.018, 0.008]} anchorX="center" anchorY="middle" color={t.label.ink}>
          {prop.name}
        </Text>
        <Text font={FONTS.mono} fontSize={0.022} position={[0, -0.04, 0.008]} anchorX="center" anchorY="middle" color={t.label.muted} letterSpacing={0.06}>
          OBJET D'ÉPOQUE
        </Text>
      </group>
    </group>
  );
}

export function Props({ wing }: { wing: WingPlan }) {
  return (
    <>
      {wing.props.map((p) => (
        <PropStand key={p.model} prop={p} room={wing.room} />
      ))}
    </>
  );
}
