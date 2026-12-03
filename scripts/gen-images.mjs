// Generate one exhibit photograph per exhibit with Gemini, in one shared museum style.
// Usage: npm run gen:images                 (only exhibits without a raw image yet)
//        npm run gen:images -- crispr-2012   (only these ids, regenerates)
//        IMAGE_MODEL=gemini-3-pro-image npm run gen:images   (higher quality model)
// Output: raw/<id>.png, then run `npm run media` to make public/media/<id>.webp
import { mkdirSync, readdirSync, readFileSync, writeFileSync, existsSync } from "node:fs";
import { generate, inlinePart, pool } from "./lib/gemini.mjs";

const MODEL = process.env.IMAGE_MODEL ?? "gemini-3.1-flash-image";

// Art direction per exhibit: the object shown on the pedestal. Keep imageAlt in the JSON in sync.
const OBJECTS = {
  "grande-muraille-verte-2007": "a large tabletop diorama of a long green belt of young trees and crescent-shaped earthworks crossing dry ochre Sahel land",
  "accord-de-paris-2015": "a small green wooden gavel resting on a neat stack of signed treaty pages",
  "fusion-2038": "a glass-enclosed scale model of a ring-shaped fusion reactor, soft violet plasma glowing inside the ring",
  "crispr-2012": "a glass sculpture of a DNA double helix, a tiny pair of golden scissors cutting one segment of it",
  "vaccins-arnm-2020": "a single small vaccine vial with a blue cap under a glass dome",
  "organes-imprimes-2034": "a translucent pink bioprinted kidney inside a sterile glass container, next to the fine nozzle of a bioprinter",
  "ingenuity-2021": "a model of a tiny Mars helicopter with two long rotor blades and four thin legs, standing on a bed of red Martian gravel",
  "webb-2022": "a scale model of a space telescope with a large mirror made of golden hexagonal segments above a layered silver sunshield",
  "carte-des-abysses-2033": "a large relief sculpture of the ocean floor in shades of deep blue, with underwater mountains and deep canyons",
  "be-my-eyes-2015": "a smartphone on a small stand showing a video call, its camera pointed at a kitchen shelf of food tins, with a braille plaque on the pedestal",
  "langue-des-signes-2029": "a pair of slim smart glasses on a stand, one lens displaying a tiny glowing figure making sign language gestures",
  "droit-a-reparer-2031": "an opened smartphone with all its components neatly laid out in rows beside a small screwdriver",
  "nuit-de-l-info-2007": "a 2007 laptop covered in stickers next to an empty pizza box, two coffee mugs and a small crescent-moon lamp, displayed as a museum relic",
  "enzyme-plastique-2018": "a clear plastic bottle dissolving into fine particles inside a glass jar, a colourful molecule model beside it",
  "solar-impulse-2010": "a detailed scale model of a slender solar-powered aircraft with extremely long wings covered in dark blue photovoltaic cells and four small propellers",
  "fin-du-paludisme-2040": "a delicate clear glass sculpture of a mosquito under a glass bell, resting on a folded white mosquito net covered in children's colourful handwritten signatures",
  "rosetta-philae-2014": "a scale model of a box-shaped space probe with two very long solar panel wings, beside a small three-legged lander robot standing on a dark rough lump of comet rock",
  "velo-libre-service-2007": "a sturdy grey city bicycle with a front basket and a chunky frame, standing upright beside a small docking post",
  "maison-champignon-2043": "an architectural scale model of a small house whose walls are made of white felted mushroom mycelium blocks, beside one raw mycelium brick and a few small mushrooms",
  "chaussette-2032": "a pair of colourful striped socks on a pedestal, their cuffs gently drawn towards each other, a small prize ribbon beside them",
};

const style = (object) =>
  `Museum exhibit photograph: ${object}. Displayed on a white pedestal in a calm modern gallery with a cool grey wall, ` +
  `soft diffuse gallery lighting, hopeful 2040s design. Clean minimal composition, subject centred with breathing room, ` +
  `photorealistic, high detail, shallow depth of field. No text, no letters, no logos, no watermark, no people.`;

const dir = "src/data/exhibits";
const only = new Set(process.argv.slice(2));
mkdirSync("raw", { recursive: true });

const ids = readdirSync(dir)
  .filter((f) => f.endsWith(".json"))
  .map((f) => JSON.parse(readFileSync(`${dir}/${f}`, "utf8")).id)
  .filter((id) => (only.size ? only.has(id) : !existsSync(`raw/${id}.png`)));

console.log(`Generating ${ids.length} image(s) with ${MODEL}…`);
const errors = await pool(ids, 3, async (id) => {
  const object = OBJECTS[id];
  if (!object) throw new Error(`${id}: no art direction in OBJECTS`);
  const json = await generate(MODEL, {
    contents: [{ parts: [{ text: style(object) }] }],
    generationConfig: { responseModalities: ["IMAGE"], imageConfig: { aspectRatio: "16:9" } },
  });
  const { data } = inlinePart(json);
  writeFileSync(`raw/${id}.png`, data);
  console.log(`✓ raw/${id}.png (${Math.round(data.length / 1024)} KB)`);
});
process.exit(errors.length ? 1 : 0);
