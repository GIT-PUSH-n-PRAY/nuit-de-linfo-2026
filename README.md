# 🏛️ Le Musée du Futur, 2006–2046

**Nuit de l'Info 2026, 20ᵉ édition.**

> J'ai tapé n'importe quoi dans le prompt d'une obscure IA, et je me suis retrouvée en 2046.
> Je suis revenue avec quinze souvenirs. Ils commencent déjà à s'effacer.

A museum of humanity's achievements from 2006 to 2046, "ouvert à toutes et tous", staged as a **cosmic observatory**: a full-screen 3D universe behind a floating glass HUD. Visitors cross a portal, pick one of five planets, ChronoJump through time to a room, and walk real galleries in two wings: **l'Aile des Archives** (2006–2026: travertine, oak, brass, warm spots) and, through the 2026 gateway, **l'Observatoire Prospectif** (2027–2046: basalt, titanium, dark mirror floor, glass vitrines lit in the room's colour). Exhibits they haven't seen yet are **faded memories** (static, chromatic glitch); opening one restores it, and the memory gauge in the HUD fills up. Every 3D view has an HTML equivalent, and the **Vue 2D** button switches the whole museum to a calm, light editorial layout.

## Features

| | |
| --- | --- |
| 5 thematic rooms, 15 exhibits | 9 authentic (2007–2022), 6 "souvenirs du futur" (2029–2038) |
| Fading memories | Unvisited exhibits lose their colour (sharp, with a short glitch now and then); progress kept in `localStorage`; celebration at 15/15 |
| Cosmos | One persistent WebGL scene (simplex-noise nebula tinted per room, stars, portal, planets) behind every page; lazy-loaded, paused when hidden |
| ChronoJump | 900 ms jump through time: amber streaks running backwards and "2026 ◄" towards the archives, forward streaks in the room's colour and "2026 ►" towards the future, a monospace year counter, a dolly-in on arrival; plain view transition with reduced motion |
| Galleries `/hall-3d`, `/salle/:roomId` | Full-screen PBR museum: CC0 HDRI lighting, reflective floors, textured walls, columns, skylights, fog that turns warm → cold at 2026; framed art on the walls, real GLB models turning in glass vitrines; labels docked on plaques; wheel/drag to walk, a keyboard drawer that moves the camera |
| Exhibit inspector | Modèle 3D (orbit, zoom, studio HDRI, numbered hotspots with an accessible list), 360° orbit from Dreamina frames, or Relief holographique (128×128 displaced mesh with a pointer rim light); the flat image with its alt text always stays underneath |
| Timeline `/frise` | A corridor where depth is time (3 m a year): classical archives up to the 2026 gateway, the observatory after it, every year inlaid in the floor; Chrono-Scrubber with every year, exhibit nodes lit once restored, decade jumps, wheel/drag/arrows; "Vue 2D accessible" list |
| Guided tours | Express tour and an audio-first accessible tour (large text, no motion) |
| Search | Fuse.js over titles, inventors, tags and summaries, accent-insensitive |
| Audio guide | Pre-recorded mp3 per exhibit (Gemini TTS), Web Speech fallback |
| Temporary exhibition | Visitors leave their own memory of the future (stored locally) |
| Accessibility | WCAG 2.1 AA target, 0 axe violations on all 13 routes; a high-contrast "Vue 2D accessible" button over every 3D page; Vue 2D, text size, easy reading, high contrast and reduced-motion settings |
| Motion | Warp, parallax, decoding title, card tilt; all disabled with reduced motion (OS setting or the museum's own) |

## Run it

```bash
npm install
npm run dev          # http://localhost:5173
npm test             # content + lib tests (vitest)
npm run lint
npm run typecheck
npm run build
```

## Add or edit content

One JSON file per exhibit in `src/data/exhibits/<id>.json` (the file name must match `id`). The schema is in `src/lib/types.ts`; `npm test` checks every file (story 80–150 words, 3–4 exhibits per room, tours point to real exhibits…).

## Generate media

Put `google_api_key=...` (or `GEMINI_API_KEY=...`) in `.env` (never committed, only read by the Node scripts, never shipped to the browser).

```bash
npm run gen:images -- <id>   # Gemini image → raw/<id>.png
npm run media                # raw/ → public/media/*.webp (+ mp4/poster for videos), needs ffmpeg
                             # raw/orbit/<id>.mp4 → 24 frames + "orbitFrames" in the exhibit JSON (360° turntable)
npm run gen:audio -- <id>    # Gemini TTS → public/audio/<id>.mp3, needs ffmpeg
npm run tts                  # fallback voice with edge-tts
npm run optimize-hall -- hall.glb   # Blender export → public/models/hall.glb (< 8 MB)
npm run optimize-model -- in.glb public/models/exhibits/<id>.glb 2   # meshopt + WebP 1024 px, checks a 2 MB budget
```

A hero model is linked with `"model3d": "/models/exhibits/<id>.glb"` in the exhibit JSON, and can carry `"hotspots"` (positions as fractions of the model's bounding box, −0.6…0.6). Every third-party asset (HDRIs, PBR textures, models) is CC0 and listed in `src/data/credits.json`, shown on `/a-propos`.

Orbit video: a Dreamina image-to-video of the exhibit with a slow 360° camera orbit, saved as `raw/orbit/<id>.mp4`.

Intro video: export it as `raw/intro.mp4`, run `npm run media`. Subtitles are already in `public/media/intro.vtt`.

## Partner challenges (défis)

Build them in `src/defis/` without touching core pages: `DefiNavSlot` (navigation), `DefiExhibitSlot` (every exhibit page) and `defiRoutes` (new pages). `useVisited()` gives access to the memory state.

### Défi CGI: MNÉMO, le Casino du Temps (`/casino`)

The "obscure AI" from the intro runs a roulette of time. The ball picks a year (2006–2046), and MNÉMO deals three memories of that year, one of them invented by the AI. Unmask the fake to win memory chips. Every real card revealed at the table **restores that faded memory in the museum** (the HUD gauge fills), and links to its exhibit page. Each exhibit page has a "Défier MNÉMO" link.

- Code: `src/features/mnemo/`, mounted through `src/defis/` (lazy route, so it is not in the museum's first download). The API is in `server/`, bundled to `api/mnemo.js` by `npm run build:api`.
- Deck: `data/exhibits.json`. After adding or editing a museum exhibit, run `python scripts/sync-museum.py`.
- Vercel env vars: `GROQ_API_KEY` (free key at console.groq.com) and `MNEMO_SECRET` (32+ random characters). Without them, MNÉMO plays from its offline deck.
- Tests: `npm test` (unit), `npm run e2e` (Playwright, desktop + Pixel 7, axe), `npm run verify` (everything).

## Stack

Vite, React 19, TypeScript, React Router (data mode, view transitions), Tailwind CSS 4, zod, Fuse.js, React Three Fiber + drei + custom GLSL shaders, vitest. Fonts: Syne, Plus Jakarta Sans, JetBrains Mono (Atkinson Hyperlegible for easy reading). Deployed on Vercel (`vercel.json` rewrites deep links).
