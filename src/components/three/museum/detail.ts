// Details: texts and see-through overlays (washes of light, glass, highlight rings, lettering).
//
// - They live on layer DETAIL_LAYER, which the visitor's camera sees and the mirror floor's camera
//   does not: under the reflection's blur they could not be told apart, yet they doubled its cost.
// - A text too far away to be read (under ~4 px tall) is not drawn; it is drawn again as you approach.
// - A see-through material faded to nothing (a highlight ring at rest) is not drawn.
// All checked a few times a second over lists made once, never by walking the scene.
import * as THREE from "three";

export const DETAIL_LAYER = 1;

/** a text is drawn up to fontSize × this many metres away (≈ 4 px tall at 900 px, 62° fov) */
export const TEXT_RANGE = 180;
/** below this opacity a see-through material is not drawn at all */
export const INVISIBLE = 0.004;

type TextMesh = THREE.Mesh & { text?: unknown; fontSize?: number };

const texts = new Set<TextMesh>();
const faders = new Set<THREE.Material>();

export const isText = (o: THREE.Object3D): o is TextMesh => (o as TextMesh).isMesh === true && (o as TextMesh).text !== undefined;

/** Once per mesh, before it is first drawn (with flagShadows). */
export function flagDetail(o: THREE.Object3D) {
  const m = o as THREE.Mesh;
  if (!m.isMesh || m.userData.detail !== undefined || m.userData.merged) return;
  const text = isText(m);
  const mat = m.material as THREE.Material | THREE.Material[];
  const seeThrough = !Array.isArray(mat) && mat.transparent;
  m.userData.detail = text || seeThrough;
  if (!m.userData.detail) return;
  m.layers.set(DETAIL_LAYER);
  if (text) texts.add(m);
  if (seeThrough) {
    const sm = mat as THREE.Material;
    faders.add(sm);
    // three draws a double-sided see-through material in two passes (back faces, then front), and
    // the back-face pass needs a shader of its own, compiled the first time it is seen: a freeze
    // turning towards a glass case or a clock. One pass looks the same on thin glass and films.
    if (sm.side === THREE.DoubleSide && !sm.forceSinglePass) sm.forceSinglePass = true;
  }
}

const at = new THREE.Vector3();

/** Shows or hides the registered details for a camera at `eye` (a few times a second). */
export function updateDetails(eye: THREE.Vector3) {
  for (const t of texts) {
    if (!t.parent) {
      texts.delete(t); // unmounted
      continue;
    }
    at.setFromMatrixPosition(t.matrixWorld);
    const far = (t.fontSize ?? 0.1) * TEXT_RANGE;
    const near = at.distanceToSquared(eye) < far * far;
    if (near !== !t.userData.lodHidden) {
      t.userData.lodHidden = !near;
      t.visible = near;
    }
  }
  for (const m of faders) m.visible = m.opacity > INVISIBLE;
}

/** Forgets every registered detail (tests, and a museum unmounted). */
export function resetDetails() {
  texts.clear();
  faders.clear();
}

export const detailCounts = () => ({ texts: texts.size, faders: faders.size });
