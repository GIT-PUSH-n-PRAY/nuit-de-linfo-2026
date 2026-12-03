# 🏛️ Le Musée du Futur, 2006–2046

**Nuit de l'Info 2026: 20th edition.** Thursday 3 December 16:39 → Friday 4 December 08:01. App plan and requirements.

> *"Alors quoi de mieux, pour inspirer les générations futures, que de créer votre musée des réussites de l'Humanité ?"*
> A museum open to everyone, accessible to as many people as possible, to pass on knowledge, inspire, and make people want to build the future we glimpsed.

> ⚠️ **First 15 minutes:** the brief announces **3 subjects** ("deux anciens et un nouveau") but the PDF only describes the museum. Read the other two on nuitdelinfo.com and confirm the museum is the subject you submit for (or the shared theme) before writing code. At the same time, read the partner challenges (défis) and pick 2–3 that this project can cover.

---

## 1. Concept

- **Story:** after typing something into an obscure AI prompt, the visitor was thrown 20 years into the future. Back in 2026, they guide people through humanity's achievements from 2006 to 2046.
- **Intro:** a short video showing the AI prompt, the jump to 2046, and the return to 2026.
- **Signature mechanic, "fading memories":** the subject says *"vos souvenirs du futur commencent déjà à s'effacer"*. Exhibits the visitor hasn't seen yet look blurred or glitched, and opening one restores it. A progress indicator shows `Mémoire restaurée : 7/15`.
- **Accessibility as a theme:** "a museum open to everyone." Accessibility is presented as a feature of the museum, not a hidden checkbox.

### Brief → plan coverage

| Brief                                                                 | Plan                                                    |
| --------------------------------------------------------------------- | ------------------------------------------------------- |
| Museum of humanity's achievements 2006–2046                           | Exhibits 2006–2046, real + imagined, badge on each       |
| Savants fous, concours Lépine, collectifs, hasards heureux            | `inventions` room; "Hasard heureux" allowed as inventor |
| Visites guidées, salles thématiques                                   | 5 rooms, 2 guided tours                                 |
| Collections insolites, expositions permanentes ou éphémères           | Lépine room; temporary exhibition                       |
| "Vos souvenirs du futur commencent déjà à s'effacer"                  | Fading memories (F8)                                    |
| "Ouvert à toutes et tous, accessible au plus grand nombre"            | N1, A11y toolbar, accessible tour                       |
| "Faites nous rêver"                                                   | Intro video, 3D hall (bonus)                            |

---

## 2. Requirements

### 2.1 Functional requirements

| ID  | Requirement                                                                                                                                                                          |
| --- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| F1  | Entrance page with an intro video (subtitled) and a "Commencer la visite" call to action                                                                                             |
| F2  | A map of the **5 thematic rooms**                                                                                                                                                    |
| F3  | Room page listing its exhibits (cards with image, title, year, real/future badge)                                                                                                    |
| F4  | Exhibit page: media (image and/or video), summary, full story, year, inventor, tags, audio guide, related exhibits                                                                   |
| F5  | **Timeline 2006 → 2046** with scroll snap, each exhibit placed by year                                                                                                               |
| F6  | **Guided tours** (at least 2) with previous/next navigation and narration                                                                                                            |
| F7  | **Search** across exhibits (title, inventor, tags, summary)                                                                                                                          |
| F8  | **Fading memories:** unvisited exhibits are blurred or glitched everywhere they appear; visiting restores them; global progress indicator; state persisted in `localStorage`        |
| F9  | **Audio guide:** plays a pre-generated `.mp3` if the exhibit has one, otherwise falls back to the Web Speech API                                                                     |
| F10 | **3D hall** (bonus): explorable hall; framed exhibits placed by `hallSlot`; clicking/activating an exhibit opens its page; a "Vue 2D" button is always visible                       |
| F11 | **Temporary exhibition:** visitors write a short "memory of the future", stored locally and displayed on the page                                                                    |
| F12 | **About page:** team, credits (AI tools, assets, licenses), accessibility statement                                                                                                  |
| F13 | "Authentique" vs "Souvenir du futur" badge on each exhibit (`real: true/false`)                                                                                                      |

### 2.2 Non-functional requirements

| ID  | Requirement                                                                                                     |
| --- | --------------------------------------------------------------------------------------------------------------- |
| N1  | **Accessibility:** WCAG 2.1 AA as the target, Lighthouse accessibility ≥ 95                                     |
| N2  | **Performance:** 2D pages usable on a mid-range phone; Lighthouse performance ≥ 85 on 2D pages                  |
| N3  | **3D budget:** `hall.glb` < 8 MB after optimization; 3D route lazy-loaded; never blocks the 2D experience       |
| N4  | **Media budget:** images WebP ≤ 300 KB (1600 px wide); videos ≤ 3 MB each, with a poster image                  |
| N5  | **Responsive:** works from 360 px wide to desktop                                                               |
| N6  | **Resilience:** the whole museum works without the 3D hall, without audio files and without videos             |
| N7  | **Collaboration:** content can be added without merge conflicts (one JSON file per exhibit)                     |
| N8  | **Deployed:** a live URL at all times; redeploy at least every hour                                             |
| N9  | **Language:** interface in French                                                                               |

---

## 3. Content

### 3.1 Rooms

| id           | Room                                                  |
| ------------ | ----------------------------------------------------- |
| `climat`     | 🌍 Climat & Énergie                                   |
| `sante`      | 🧬 Santé & Vivant                                     |
| `espace`     | 🚀 Espace & Océans                                    |
| `societe`    | 🤝 Société & Inclusion                                |
| `inventions` | 💡 Hasards heureux & Inventions folles (façon Lépine) |

### 3.2 Exhibits

- **Target 15 (3 per room), stretch 20.** Content is the bottleneck of the night, not code.
- Mix real achievements from 2006–2026 (credibility) with imagined ones from 2027–2046 (the dream).
- Every exhibit needs: title, year, short summary (1–2 sentences), story (80–150 words), image with alt text.
- **Milestone (by 19:00):** 5 complete exhibits, one per room, so the 2D app is built against real data.
- **First hour:** everyone writes 2–3 exhibit stories, not just the content person.

### 3.3 Guided tours

- **Express tour:** 5 key exhibits, one per room.
- **Accessible tour:** audio-first narration, large text, no autoplaying motion.

---

## 4. Tech stack

| Layer       | Choice                                                                                                                  |
| ----------- | ----------------------------------------------------------------------------------------------------------------------- |
| App         | **Vite + React + TypeScript**                                                                                           |
| Routing     | **React Router** in data mode (`createBrowserRouter`), `viewTransition` on links, lazy-loaded 3D route                  |
| UI          | **Tailwind CSS + shadcn/ui**                                                                                            |
| Animation   | Native CSS `scroll-snap` on `/frise`; an **`IntersectionObserver`** hook for reveals and progress; GSAP only if needed   |
| Data        | **One JSON file per exhibit** in `src/data/exhibits/`, loaded with `import.meta.glob`                                   |
| Validation  | **zod 4** (fails loudly in dev on a broken exhibit file)                                                                |
| Search      | **Fuse.js**                                                                                                             |
| Audio guide | Pre-generated **`.mp3` via edge-tts**; **Web Speech API** as fallback                                                   |
| 3D          | **React Three Fiber + drei** (WebGL renderer), runtime lighting with `<Environment>`                                    |
| 3D hall     | **Blender + Blender MCP** → plain `.glb` (no bake) → **gltf-transform** optimization                                    |
| Media       | **Dreamina** (web or CLI) or **Higgsfield** → sharp (WebP) / ffmpeg (MP4) / `.vtt` subtitles                            |
| Tests/lint  | **vitest**, ESLint (typescript-eslint strict), `tsc --noEmit`                                                           |
| Deploy      | **Vercel**, with an SPA rewrite                                                                                         |

### 4.1 Tooling status (checked on this machine, 3 Dec)

| Tool                     | Status                                                                                         |
| ------------------------ | ---------------------------------------------------------------------------------------------- |
| Node 24, npm, git, gh    | ✅ installed                                                                                   |
| Vercel CLI               | ✅ installed                                                                                   |
| Python 3.13              | ✅ installed (`pip` is blocked; use `uv tool install` instead)                                 |
| uv / uvx                 | ✅ installed                                                                                   |
| Blender 5.3 + Blender MCP | ✅ installed, add-on enabled, MCP connected                                                  |
| Higgsfield CLI + MCP     | ✅ installed (alternative to Dreamina for images/video)                                        |
| Dreamina CLI (`dreamina-canvas` 1.4.0) | ✅ installed in `~\bin`, signed in (subscriber), skill in `~\.agents\skills\dreamina-canvas-cli` |
| Higgsfield CLI           | ✅ signed in, free plan, ~3.75 credits: backup for a few images only                          |
| edge-tts 7.4.2           | ✅ installed via `uv tool`                                                                     |
| ffmpeg 8.0.1 + ffprobe   | ✅ in `~\.local\bin` (via `uv tool install static-ffmpeg`), libx264 available                 |
| jq                       | not needed: scripts are written in Node                                                        |
| Google API key (`.env`)  | ✅ Gemini: `gemini-3.1-flash-image` (exhibit images, `npm run gen:images`), `gemini-3.8-flash-tts` (audio guide, `npm run gen:audio`). No Veo: intro video comes from Dreamina |

### 4.2 Status (3 Dec, 19:40)

Built and verified: all routes, 15 exhibits with Gemini images and Gemini voiceovers, fading memories + celebration, timeline, 2 tours, search, temporary exhibition, About, 3D hall (code-built until `hall.glb` exists), view transitions. `npm test` (16 tests), lint, typecheck and build pass; axe: 0 violations on 10 pages.
V2 "Observatoire cosmique" implemented (see le_mus_e_du_futur_2006_2046_v2_enhancement_plan.md). Still to do: orbit videos (Dreamina) → `raw/orbit/<id>.mp4` + `npm run media`; intro video (Dreamina) → `raw/intro.mp4` + `npm run media`; Blender hall → `npm run optimize-hall`; team names in `About.tsx`; deploy; défis.

---

## 5. Routes

| Route              | Page                 | Notes                                  |
| ------------------ | -------------------- | -------------------------------------- |
| `/`                | Entrance             | Intro video, CTA                       |
| `/salles`          | Map of the rooms     |                                        |
| `/salle/:roomId`   | Room                 | Exhibit cards                          |
| `/expo/:exhibitId` | Exhibit              | Marks the exhibit as visited           |
| `/frise`           | Timeline             | Scroll snap, by year                   |
| `/visites`         | Guided tours list    | Pick a tour                            |
| `/visite/:tourId`  | Guided tour          | `?etape=N`, previous/next, narration   |
| `/recherche`       | Search               | `?q=`, results announced               |
| `/hall-3d`         | 3D hall              | lazy route                             |
| `/expo-temporaire` | Temporary exhibition | Visitor memories                       |
| `/a-propos`        | About                | Team, credits, accessibility statement |
| `*`                | 404                  | "Ce souvenir s'est effacé…"            |

```tsx
const router = createBrowserRouter([
  {
    path: "/",
    element: (
      <VisitedProvider>
        <Layout />                  {/* nav, a11y toolbar, memory progress, <DefiNavSlot />, <ScrollRestoration /> */}
      </VisitedProvider>
    ),
    errorElement: <CrashPage />,    // only for thrown errors; keeps a link back home
    children: [
      { index: true, element: <Entrance /> },
      { path: "salles", element: <Rooms /> },
      { path: "salle/:roomId", element: <Room /> },
      { path: "expo/:exhibitId", element: <Exhibit /> },
      { path: "frise", element: <Timeline /> },
      { path: "visite/:tourId", element: <Tour /> },
      { path: "hall-3d", lazy: () => import("./routes/Hall3D") },
      { path: "expo-temporaire", element: <TempExpo /> },
      { path: "a-propos", element: <About /> },
      ...defiRoutes,                // partner challenges, from src/defis/index.ts
      { path: "*", element: <NotFound /> }, // 404 inside the layout, nav stays visible
    ],
  },
]);
```

- `lazy` expects named exports: `Hall3D.tsx` must `export { Hall3D as Component }` (not `export default`).
- Unknown room or exhibit ids render `<NotFound />` from inside the page, not a thrown error.
- Links between pages use `<Link to="…" viewTransition>`.

---

## 6. Architecture

### 6.1 Repo structure

```
src/
  data/
    exhibits/            fusion-2038.json  ...   ← one file per exhibit
    rooms.json
    tours.json
  lib/                   ← pure TypeScript, no React
    types.ts             Exhibit, Room, Tour types + zod schemas
    exhibits.ts          load, validate, sort, getExhibit
    exhibits.test.ts     vitest: every exhibit valid, ids unique, rooms/tours resolve
    search.ts            Fuse.js setup
    rooms.ts             filtering by room
    tours.ts             tour sequencing (next/prev)
  hooks/
    VisitedProvider.tsx  <VisitedProvider> (memory-restoration state, localStorage)
    useVisited.ts        useVisited() hook + context
    useInView.ts         IntersectionObserver reveal hook
    useAudioGuide.ts     mp3 first, Web Speech fallback
    useRouteFocus.ts     focus <h1> + update document.title on navigation
  routes/
    Layout.tsx Entrance.tsx Rooms.tsx Room.tsx Exhibit.tsx
    Timeline.tsx Tour.tsx Hall3D.tsx TempExpo.tsx About.tsx NotFound.tsx CrashPage.tsx
  components/
    ExhibitCard3D.tsx HolographicImage3D.tsx FloatingHud.tsx AudioGuide.tsx A11yToolbar.tsx MemoryProgress.tsx
    RealBadge.tsx VideoPlayer.tsx
  defis/
    index.ts             DefiNavSlot, DefiExhibitSlot, defiRoutes (partner challenges live here)
public/
  media/                 *.webp *.mp4 *.vtt *-poster.jpg
  audio/                 *.mp3
  models/                hall.glb
scripts/
  tts.mjs                batch voiceovers (Node, no jq)
  media.mjs              image/video conversion (Node)
  optimize-hall.mjs      gltf-transform optimization
vercel.json
```

### 6.2 Architecture rules

1. **`src/lib/` is pure TypeScript.** Search, room filtering and tour logic contain no React, so they're easy to test and reuse.
2. **State lives in hooks.** Memory restoration lives only in `VisitedContext.tsx`. Components call `useVisited()` and never touch `localStorage` themselves.
3. **Thin UI components.** Pages compose hooks and `lib` functions.
4. **Partner challenges go in `src/defis/`.** They plug in through the slots and `defiRoutes`, and never edit `Exhibit.tsx`, `Room.tsx` or `Layout.tsx`.
5. **One file per exhibit.** No shared content file that several people edit.

### 6.3 Integration hooks (commit #1)

These go into the very first commit so nobody needs to edit core files later.

1. **`VisitedProvider`.** `useVisited` state lives in a React context wrapping `<Layout />`. Calling `markVisited()` in `Exhibit.tsx` (or in a défi module) immediately re-renders `MemoryProgress` in the layout. Without a shared provider, each component would hold its own copy and the progress counter would go stale.
2. **Mount slots in `src/defis/index.ts`.** Export three empty placeholders and render them from the start:
   ```ts
   export const DefiNavSlot = () => null;                          // rendered in Layout.tsx nav
   export const DefiExhibitSlot = (_: { exhibit: Exhibit }) => null; // rendered in Exhibit.tsx
   export const defiRoutes: RouteObject[] = [];                    // spread into the router
   ```
3. **Loose exhibit schema.** `z.object()` strips unknown keys. Use zod 4's `z.looseObject({...})` (`.passthrough()` is deprecated in zod 4) so required museum fields are strictly validated while extra keys added by défi modules are preserved.
4. **Quality baseline.** `npm test` (vitest), `npm run lint` (ESLint strict), `npm run typecheck` (`tsc --noEmit`) all exist and pass in commit #1, so anyone adding CI hooks never edits `package.json`, `tsconfig.json` or `vite.config.ts`.

### 6.4 Exhibit loader (`src/lib/exhibits.ts`)

```ts
import { ExhibitSchema, type Exhibit } from "./types";

const modules = import.meta.glob("../data/exhibits/*.json", {
  eager: true,
  import: "default",
});

export const exhibits: Exhibit[] = Object.entries(modules)
  .map(([path, data]) => {
    const parsed = ExhibitSchema.safeParse(data);
    if (!parsed.success) {
      throw new Error(`Invalid exhibit ${path}: ${parsed.error.message}`);
    }
    const fileId = path.split("/").pop()!.replace(/\.json$/, "");
    if (parsed.data.id !== fileId) {
      throw new Error(`Exhibit id "${parsed.data.id}" does not match file name ${path}`);
    }
    return parsed.data;
  })
  .sort((a, b) => a.year - b.year || a.id.localeCompare(b.id));

export const getExhibit = (id: string) => exhibits.find((e) => e.id === id);
```

---

## 7. Data schemas

### 7.1 Exhibit (`src/data/exhibits/<id>.json`)

```json
{
  "id": "fusion-2038",
  "title": "",
  "year": 2038,
  "room": "climat",
  "inventor": "",
  "summary": "",
  "story": "",
  "image": "/media/fusion-2038.webp",
  "imageAlt": "",
  "video": "/media/fusion-2038.mp4",
  "captions": "/media/fusion-2038.vtt",
  "audio": "/audio/fusion-2038.mp3",
  "tags": [],
  "real": false,
  "hallSlot": "climat-2"
}
```

| Field                       | Required | Rule                                                   |
| --------------------------- | -------- | ------------------------------------------------------ |
| `id`                        | ✅       | kebab-case, **must match the file name** (checked)     |
| `title`, `summary`, `story` | ✅       | French text; story 80–150 words                        |
| `year`                      | ✅       | 2006–2046                                              |
| `room`                      | ✅       | one of the room ids                                    |
| `inventor`                  | ✅       | person, team or "Hasard heureux"                       |
| `image`, `imageAlt`         | ✅       | alt text is required                                   |
| `video`                     | optional | if present, `captions` is required (zod `.refine`)     |
| `audio`                     | optional | if missing, Web Speech fallback                        |
| `tags`                      | ✅       | can be empty                                           |
| `real`                      | ✅       | `true` = happened by 2026                              |
| `hallSlot`                  | optional | links to a frame/pedestal in the 3D hall               |
| any other key               | optional | kept as-is (loose schema), for défi modules            |

### 7.2 Room (`rooms.json`)

```json
[{ "id": "climat", "name": "Climat & Énergie", "emoji": "🌍", "description": "", "color": "#…" }]
```

### 7.3 Tour (`tours.json`)

```json
[{ "id": "express", "name": "Visite express", "description": "", "exhibits": ["fusion-2038", "…"] }]
```

The vitest suite checks that every tour exhibit id and every exhibit `room` exists.

---

## 8. Feature specs

### 8.1 Fading memories (`VisitedContext.tsx`)

- `localStorage` key: `musee-futur:visited`, an array of exhibit ids. Reads and writes are wrapped in `try/catch`.
- API via `useVisited()`: `isVisited(id)`, `markVisited(id)`, `progress` (`{ visited, total }`), `reset()`.
- `Exhibit.tsx` calls `markVisited` on mount.
- Unvisited cards get a CSS class: **blur on the image only, never on the text** (contrast stays AA). The glitch animation never flashes more than 3 times per second (WCAG 2.3.1).
- With `prefers-reduced-motion`: static blur only, no glitch animation.
- `MemoryProgress` in the layout shows `Mémoire restaurée : X/Y`, with an accessible text label (not only a bar), announced via `aria-live="polite"`.
- When everything is restored: a small celebration message (an easter-egg candidate).

### 8.2 Audio guide (`useAudioGuide.ts`)

- If `exhibit.audio` exists, play it with an `<audio>` element and visible controls.
- Otherwise, `speechSynthesis` with a French voice reads the `story`.
- Controls: play/pause, stop. Speech stops when the route changes.
- Never autoplays.

### 8.3 Timeline (`/frise`)

- V3: a 3D corridor where depth is time (`src/three/chronoLayout.ts`, 3 m a year), built with the gallery architecture: archives up to the 2026 gateway, observatory after it; every year inlaid in the floor.
- Chrono-Scrubber: one node per exhibit (lit once restored, roving tabindex with arrows), a ruler with every year, a range slider, decade jump buttons; wheel, drag, ←/→, Home/End.
- First click on an exhibit turns the camera to it, a second one ChronoJumps to its page.
- "Vue 2D accessible": vertical (mobile) / horizontal (desktop) list ordered by year, every item a focusable link.

### 8.4 Search

- Fuse.js over `title`, `inventor`, `tags`, `summary`.
- Results update as you type; results count announced via `aria-live="polite"`.

### 8.5 Guided tours

- `tours.ts` gives `next(tourId, exhibitId)` and `prev(...)`.
- Tour page shows the exhibit, a step indicator ("3 / 5"), and previous/next buttons.

### 8.6 Galleries (`MuseumExperience.tsx`, `/hall-3d` and `/salle/:roomId`)

**V4: a real museum plan (current).**

- **Plan** (`src/three/museumPlan.ts`, tested in `museumPlan.test.ts`):
  - a rotunda (r 9 m, 8.5 m drum + coffered dome with an oculus) with five doorways, one per theme;
  - behind each doorway, a 9 m wide, 7.5 m high wing: introduction panel ▸ archives bays ▸ 2026 arch ▸ prospective bays ▸ end wall;
  - one recessed bay per exhibit, between piers, facing pairs; the picture, its wall label and its vitrine are built in the bay's own frame, so a label can never drift next to another exhibit (regression test: the nearest picture to every label is its own);
  - `isWalkable` / `walkTowards` / `route` give collision and door-to-door routes; `zoneAt` tells which room and era the visitor is in.
- **Design system** (`src/design/themes.ts`): tokens per theme × era:
  - finishes (ambientCG CC0 maps in `public/textures/themes/`), dado, floor and how much it mirrors;
  - ceiling kind (laylight, workshop beams, star map, light lines), metal, accent, light temperature, fog;
  - label card and font: Fraunces for the archives, Space Grotesk for the future, IBM Plex Mono for dates.
  - The rotunda has its own tokens (travertine, white and black marble, brass).
  - The HUD and the 2D pages use the same tokens through `themeStyle()` and `data-era`.
- **Light:**
  - neutral studio HDRI;
  - a fixed pool of 6 real spotlights moves onto the bays nearest the visitor, as wall-washers on the picture and the case;
  - every bay also has its fixture, a wall wash and a floor pool;
  - the oculus spot lights the rotunda.
- **Navigation** (`museum/nav.ts`, `museum/Navigator.tsx`):
  - first person, yaw and pitch;
  - ↑↓/WS walk, ←→/AD turn, QE sidestep, Shift faster, 1–5 rooms, 0/Home rotunda, Enter inspect, Esc back, ? help;
  - drag to look, wheel to step, click the floor to walk there (reticle under the pointer), click an exhibit to walk up to it, click again to inspect;
  - on-screen pad for touch;
  - hover tooltip ("Approcher" / "Inspecter"), focus rings on frame and case, aria-live announcements of room and exhibit.
- **Inspection:**
  - the camera flies to the object, the glass lifts, then OrbitControls: turn all around, zoom 0.4–2.8 m, numbered hotspots listed in the panel;
  - pictures can be panned and zoomed;
  - arrow keys and + − work too.
- **Reduced motion:** moves and turns are instant, no spin.
- **Content:** every exhibit has its own CC-BY or CC0 model (`scripts/fetch-sketchfab.mjs`, `fetch-polyhaven.mjs`, `fetch-ambientcg.mjs`; credits in `src/data/credits.json`, shown on /a-propos).
- `/frise` keeps the V3 time corridor (`museumLayout.ts`, `chronoLayout.ts`, `MuseumScene.tsx`).

**V3, history:**

- V3: the scene is built in code (`src/components/three/museum/`): `museumLayout.ts` places one station per exhibit along a corridor, alternating walls, in time order, with a gateway at 2026.
- Two wings with CC0 PBR materials (`useWingMaterials.ts`): Archives (travertine, oak parquet, brass, warm spots, museum HDRI) and Observatoire Prospectif (basalt, titanium, dark mirror terrazzo, glass, the room's accent, studio HDRI reflections).
- `MeshReflectorMaterial` floors, instanced columns, skylights, end walls (no void), FogExp2 lerping warm → cold across 2026; a pool of 4 spotlights follows the nearest exhibits.
- Exhibits with `model3d`: the optimized GLB turns in a glass vitrine; the others hang framed (brass) or behind glass (observatory). Labels are plaques docked on the frame or the pedestal.
- Wheel/drag walks; first click focuses an exhibit, second ChronoJumps to it. The drawer is the keyboard route: focus moves the camera, Enter opens.
- `prefers-reduced-motion`: no dolly, no parallax, no spin, instant camera moves; ChronoJump becomes a crossfade.
- A high-contrast **"Vue 2D accessible"** button is always visible.

### 8.7 Temporary exhibition

- A form (text, max 280 characters, optional first name) → saved in `localStorage` → shown as cards.
- No backend.

---

## 9. 3D hall production (Blender MCP)

**Rule:** Blender MCP builds the **hall**, not the exhibits. Straight, geometric structure is what it does reliably; detailed objects take far too long.

**Prompts, one at a time, saving the .blend after each:**

1. "Create a museum hall 30×20m, 6m ceiling, central atrium with skylight, 5 alcoves along the walls, each 6m wide, named alcove_climat, alcove_sante, alcove_espace, alcove_societe, alcove_inventions."
2. "In each alcove add 2 pedestals and 2 wall frames (empty planes 2×1.2m), named by room and slot, e.g. climat-1, climat-2. Give each frame plane a UV map that fills 0–1."
3. "Apply materials: white matte walls, light concrete floor, warm emissive light strips."
4. "Export the scene as GLB to hall.glb (glTF binary, apply modifiers, include custom properties)."

**No light baking.** Baking needs UV unwrapping and long Cycles renders, and it is hard to drive through MCP. HDRIs don't export into a GLB anyway. Lighting is done at runtime in R3F (§8.6).

**Optimization (`scripts/optimize-hall.mjs`):**

```bash
npx @gltf-transform/cli optimize hall.glb public/models/hall.glb \
  --compress meshopt --texture-compress webp --texture-size 1024
```

- Target: **< 8 MB.** If over, use `--texture-size 512`.

**Limits:**

- Give Blender MCP **2 hours at most**. If the hall isn't good by then, use a free CC0 gallery model (Poly Haven / Sketchfab CC0).
- Use image-to-3D for **2–3 hero objects at most**.
- Keep sessions short; check the viewport after each step.

---

## 10. Media pipeline

### 10.1 Image and video generation

**Dreamina is the main tool** (subscriber account, CLI installed). **Higgsfield** is only a backup for a few images (free plan, few credits). Generate every exhibit image with the same Dreamina model so the style stays consistent.

**Shared style prompt** (identical for every exhibit):

> *"Museum exhibit photograph, [OBJECT], displayed on a white pedestal, soft gallery lighting, hopeful 2040s design, clean minimal background, high detail"*

- **Images:** one per exhibit.
- **Videos:** the intro (required), then 5–8 s room loops only if time allows. Videos are optional per exhibit.

Dreamina CLI (`dreamina-canvas`) works on a **canvas**: you create image/video nodes on it, run them, then download the results. One canvas for the whole museum keeps everything in one place.

```bash
dreamina-canvas auth status                       # signed in?
dreamina-canvas model list --type image           # pick ONE image model, use it for every exhibit
dreamina-canvas model list --type video
dreamina-canvas canvas create ...                 # one canvas: "Musée du Futur"
dreamina-canvas node --help                       # create / run image and video nodes
dreamina-canvas workflow --help                   # batch: quote + run many nodes at once
dreamina-canvas resource --help                   # download results into raw/
```

- Every run shows a credit quote before spending. Use `workflow` batches to generate all 15 images in one go.
- The CLI is the source of truth: check `dreamina-canvas schema` and `--help` rather than guessing flags. Claude Code reads its skill (`~\.agents\skills\dreamina-canvas-cli\SKILL.md`) and can drive it for you.
- The web app (dreamina.capcut.com) shows the same canvas, so the content person can work there instead.

### 10.2 Processing (`scripts/media.mjs`)

```bash
# Images → WebP, 1600 px wide
npx sharp-cli -i raw/in.png -o public/media/out.webp resize 1600

# Videos → MP4 H.264, 1280 px, no audio, + poster
ffmpeg -i raw/in.mp4 -vf scale=1280:-2 -c:v libx264 -crf 28 -preset veryfast -an public/media/out.mp4
ffmpeg -i public/media/out.mp4 -frames:v 1 -q:v 3 public/media/out-poster.jpg
```

### 10.3 Subtitles

- One `.vtt` per video, in French, stored next to the video in `public/media/`.

### 10.4 Voiceovers (`scripts/tts.mjs`)

Node script, no jq or bash needed:

```js
// node scripts/tts.mjs
import { readdirSync, readFileSync } from "node:fs";
import { execFileSync } from "node:child_process";

for (const f of readdirSync("src/data/exhibits").filter((f) => f.endsWith(".json"))) {
  const { id, story } = JSON.parse(readFileSync(`src/data/exhibits/${f}`, "utf8"));
  execFileSync("edge-tts", ["--voice", "fr-FR-DeniseNeural", "--text", story,
    "--write-media", `public/audio/${id}.mp3`], { stdio: "inherit" });
}
```

Run again whenever stories change.

### 10.5 Installing the missing tools

```powershell
uv tool install edge-tts                 # done (pip is blocked on this machine)
irm https://dreamina.capcut.com/canvas-cli/install.ps1 | iex   # done; then: dreamina-canvas auth login
uv tool install static-ffmpeg; static_ffmpeg_paths              # done; ffmpeg.exe + ffprobe.exe copied into ~\.local\bin
```

---

## 11. Accessibility checklist

- [ ] All features usable by keyboard; visible focus everywhere
- [ ] Skip link "Aller au contenu"
- [ ] Semantic HTML: one `<h1>` per page, landmarks (`header`, `nav`, `main`, `footer`)
- [ ] On route change: focus the `<h1>` and update `document.title` (`useRouteFocus`)
- [ ] Alt text on every image; `.vtt` subtitles on every video
- [ ] No autoplay with sound; videos have controls
- [ ] `prefers-reduced-motion` disables reveals, glitch effect and 3D camera animation
- [ ] Faded cards: images blurred, text never blurred; contrast AA
- [ ] Glitch effect: no more than 3 flashes per second
- [ ] `A11yToolbar`: text size, dyslexia-friendly font, high contrast
- [ ] Search results and memory progress announced with `aria-live`
- [ ] 3D hall: "Vue 2D" button, keyboard navigation between exhibits
- [ ] `lang="fr"` on `<html>`
- [ ] Lighthouse accessibility ≥ 95; quick screen-reader test (NVDA or VoiceOver)

---

## 12. Deployment

**`vercel.json`** (prevents 404s when reloading a deep link; Vercel serves existing static files first):

```json
{ "rewrites": [{ "source": "/(.*)", "destination": "/" }] }
```

- Deploy from `main`. Every merge to `main` auto-deploys.
- One branch per feature; small PRs; merge often.
- Deploy at least **every hour**, so a working version is always live.
- `npm test && npm run lint && npm run typecheck` before each merge.

---

## 13. Team roles

| Role              | Owns                                                                                                                         |
| ----------------- | ---------------------------------------------------------------------------------------------------------------------------- |
| **Dev A (lead)**  | Repo setup + integration hooks (§6.3), router, `Layout`, deploy, `Exhibit` page, `useAudioGuide`, `useRouteFocus`            |
| **Dev B**         | `Rooms`, `Room`, `Timeline`, `src/lib/` (search, rooms, tours), `useInView`, fading memories (`VisitedContext`)               |
| **Dev C**         | `Hall3D`: load the `.glb`, map media to `hallSlot`, click/keyboard → exhibit page, "Vue 2D"; then défis in `src/defis/`      |
| **3D**            | Blender MCP hall → `hall.glb` → optimization                                                                                 |
| **Content/media** | Exhibit JSON files, image/video generation, media processing, subtitles, alt text, voiceovers                                |

Everyone writes 2–3 exhibit stories in the first hour (§3.2).

---

## 14. Timeline for the night

| Time        | Milestone                                                                       |
| ----------- | ------------------------------------------------------------------------------- |
| 16:39–17:00 | Read the 3 subjects and the défis; confirm subject; pick 2–3 défis              |
| 17:00–18:00 | Commit #1 (scaffold + §6.3 hooks), first deploy; everyone writes stories        |
| 19:00       | 5 complete exhibits (one per room) live                                         |
| 22:00       | All 2D routes working with real data; 15 exhibits written                       |
| 02:00       | 3D hall in, or cut                                                              |
| 04:00       | Feature freeze: only fixes, accessibility, polish                               |
| 06:00       | Lighthouse pass, screen-reader test, README, About credits                      |
| 07:30       | Final deploy; submit before 08:01                                               |

---

## 15. Definition of done

The app is ready to submit when:

- [ ] All 5 rooms and 15+ exhibits are live with real content, images and alt text
- [ ] Timeline, search and at least 2 guided tours work
- [ ] Fading memories work and persist across reloads
- [ ] Audio guide works (mp3 or fallback) on every exhibit
- [ ] Every video has subtitles
- [ ] The whole museum works without the 3D hall
- [ ] 3D hall (if shipped) is < 8 MB, has keyboard navigation and a "Vue 2D" button
- [ ] Lighthouse: accessibility ≥ 95, performance ≥ 85 on 2D pages
- [ ] Deep links survive a reload on the live URL
- [ ] `npm test`, lint and typecheck pass
- [ ] About page lists the team, AI tools and asset credits
- [ ] README explains the concept, stack and how to run it

---

## 16. Rules for the night

1. **Deploy every hour.**
2. **2D comes before 3D.** If the hall isn't working by 02:00, ship without it.
3. **Nothing new after 04:00.** Only fixes, accessibility and polish.
4. **Check the subjects and the partner challenges (défis) at the start** and pick 2–3 défis that the same project can cover.
5. **Don't edit someone else's exhibit file or page** without telling them; extend through `lib/`, hooks and `src/defis/`.
