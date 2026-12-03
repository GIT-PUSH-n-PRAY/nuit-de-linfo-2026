// Period objects shown on plinths along each wing's walls, between the exhibits: everyday things
// of the theme, from the years the archives cover. CC0 models from Poly Haven (credited in
// src/data/credits.json). They are decor with a name card, not exhibits: no page, no story.
import type { RoomId } from "../lib/types";

export interface PropItem {
  model: string;
  name: string;
  /** largest dimension in metres (default 0.5) */
  size?: number;
  /** too big for a column plinth: shown on a low platform */
  low?: boolean;
}

const P = "/models/props";

export const PROPS: Record<RoomId, PropItem[]> = {
  climat: [
    { model: `${P}/seeding_tray_01.glb`, name: "Plateau de semis" },
    { model: `${P}/lightbulb_led.glb`, name: "Ampoule LED" },
    { model: `${P}/watering_can_metal_01.glb`, name: "Arrosoir en zinc" },
  ],
  sante: [
    { model: `${P}/vintage_microscope.glb`, name: "Microscope de laboratoire" },
    { model: `${P}/chemistry_set.glb`, name: "Nécessaire de chimie" },
    { model: `${P}/medical_box.glb`, name: "Trousse de premiers secours" },
  ],
  espace: [
    { model: `${P}/vintage_spacecraft_instrument.glb`, name: "Instrument de bord" },
    { model: `${P}/seadogs_compass.glb`, name: "Compas de marine" },
    { model: `${P}/vintage_binocular.glb`, name: "Jumelles d'observation" },
  ],
  societe: [
    { model: `${P}/wheelchair_01.glb`, name: "Fauteuil roulant", size: 1.05, low: true },
    { model: `${P}/vintage_radio_transceiver.glb`, name: "Poste radio" },
    { model: `${P}/portable_cassette_player.glb`, name: "Baladeur à cassettes" },
  ],
  inventions: [
    { model: `${P}/retro_multimeter.glb`, name: "Multimètre" },
    { model: `${P}/vintage_hand_drill.glb`, name: "Chignole" },
    { model: `${P}/vintage_video_camera.glb`, name: "Caméra vidéo" },
  ],
};
