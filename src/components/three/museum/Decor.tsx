// Furniture and fittings from the CC0 collection (see src/data/credits.json), scaled to a size
// in metres and set on the floor, or hung from a ceiling.
import { useMemo } from "react";
import { useGLTF } from "@react-three/drei";
import * as THREE from "three";
import { Prepared } from "./Prepared";
import { withoutTransmission } from "./quality";

interface Props {
  url: string;
  /** largest dimension, in metres */
  size: number;
  position: [number, number, number];
  rotation?: number;
  /** hang the model so that its top is at position.y, instead of standing on it */
  hang?: boolean;
}

export function DecorModel({ url, size, position, rotation = 0, hang = false }: Props) {
  const { scene } = useGLTF(url);
  const { object, scale, offset } = useMemo(() => {
    const object = scene.clone(true);
    withoutTransmission(object);
    const box = new THREE.Box3().setFromObject(object);
    const s = size / Math.max(...box.getSize(new THREE.Vector3()).toArray(), 1e-6);
    const c = box.getCenter(new THREE.Vector3());
    return { object, scale: s, offset: new THREE.Vector3(-c.x * s, hang ? -box.max.y * s : -box.min.y * s, -c.z * s) };
  }, [scene, size, hang]);
  return (
    <group position={position} rotation={[0, rotation, 0]} userData={{ casts: !hang }}>
      <group position={offset} scale={scale}>
        <Prepared>
          <primitive object={object} />
        </Prepared>
      </group>
    </group>
  );
}
