// The Litha machine's menu, from the team's espresso project (Litha Barista Loader): the same five
// drinks, the same clips (public/media/litha, 360×480 webm + mp4). The ristretto has no clip of its
// own: like the loader, it plays the espresso clip and stops at 60 % (FRAME_CAP.ristretto).

export type DrinkId = "espresso" | "ristretto" | "cappuccino" | "cafe-creme" | "latte-macchiato";

/** What the drink is served in, on the 3D machine's drip tray (as in the clips' last frame). */
export type Vessel = "glass" | "mug" | "cup";

export interface Drink {
  id: DrinkId;
  name: string;
  /** clip in public/media/litha: <clip>.webm, <clip>.mp4, <clip>.webp (first frame) */
  clip: string;
  /** share of the clip played (the ristretto stops early) */
  cap: number;
  /** the clip's last frame: what reduced motion shows, and the served drink */
  served: string;
  vessel: Vessel;
  /** the drink in its vessel, bottom to top: share of the vessel's height and colour */
  layers: [number, string][];
}

const M = "/media/litha";

export const DRINKS: Drink[] = [
  { id: "espresso", name: "Espresso", clip: "espresso", cap: 1, served: `${M}/espresso-servi.webp`, vessel: "glass", layers: [[0.5, "#3a1d0c"], [0.12, "#b97a3e"]] },
  { id: "ristretto", name: "Ristretto", clip: "espresso", cap: 0.6, served: `${M}/ristretto-servi.webp`, vessel: "glass", layers: [[0.3, "#2e170a"], [0.09, "#a86a33"]] },
  { id: "cappuccino", name: "Cappuccino", clip: "cappuccino", cap: 1, served: `${M}/cappuccino-servi.webp`, vessel: "cup", layers: [[0.55, "#4a2812"], [0.3, "#efe2cb"]] },
  { id: "cafe-creme", name: "Café crème", clip: "cafe-creme", cap: 1, served: `${M}/cafe-creme-servi.webp`, vessel: "cup", layers: [[0.6, "#5a3016"], [0.22, "#c58d55"]] },
  { id: "latte-macchiato", name: "Latte macchiato", clip: "latte-macchiato", cap: 1, served: `${M}/latte-macchiato-servi.webp`, vessel: "mug", layers: [[0.45, "#f2ece1"], [0.2, "#a5683a"], [0.24, "#f7f2ea"]] },
];

export const drinkById = (id: DrinkId) => DRINKS.find((d) => d.id === id) ?? (DRINKS[0] as Drink);

export const clipUrl = (d: Drink, ext: "webm" | "mp4" | "webp") => `${M}/${d.clip}.${ext}`;
