# 🏛️ Le Musée du Futur, 2006–2046

**Nuit de l'Info 2026, 20ᵉ édition.**

> J'ai tapé n'importe quoi dans le prompt d'une obscure IA, et je me suis retrouvée en 2046.
> Je suis revenue avec quinze souvenirs. Ils commencent déjà à s'effacer.

A museum of humanity's achievements from 2006 to 2046, "ouvert à toutes et tous", staged as a **cosmic observatory**: a full-screen 3D universe behind a floating glass HUD. Visitors cross a portal, pick one of five planets, jump through hyperspace between rooms and fly down a space-time tunnel. Exhibits they haven't seen yet are **faded memories** (static, chromatic glitch); opening one restores it, and the memory gauge in the HUD fills up. Every 3D view has an HTML equivalent, and the **Vue 2D** button switches the whole museum to a calm, light editorial layout.

## Features

| | |
| --- | --- |
| 5 thematic rooms, 15 exhibits | 9 authentic (2007–2022), 6 "souvenirs du futur" (2029–2038) |
| Fading memories | Unvisited exhibits lose their colour (sharp, with a short glitch now and then); progress kept in `localStorage`; celebration at 15/15 |
| Cosmos | One persistent WebGL scene (simplex-noise nebula tinted per room, stars, portal, planets) behind every page; lazy-loaded, paused when hidden |
| Hyperspace warp | 850 ms jump between rooms (1,500 star streaks, FOV 50°→98°→50°); plain view transition with reduced motion |
| Holographic exhibits | Vue 3D (sharp floating panel that sways, drag/arrows to turn), 360° orbit from Dreamina frames, or a .glb model; the flat image with its alt text always stays underneath |
| Timeline `/frise` | Camera flies along a 3D curve past monoliths and decade arches; Chrono-Scrubber (keyboard dots, range slider), wheel/drag/arrows; 2D list fallback |
| Guided tours | Express tour and an audio-first accessible tour (large text, no motion) |
| Search | Fuse.js over titles, inventors, tags and summaries, accent-insensitive |
| Audio guide | Pre-recorded mp3 per exhibit (Gemini TTS), Web Speech fallback |
| 3D hall `/hall-3d` | Reflective floor, room arches, hologram beams, fog; uses `public/models/hall.glb` if present; retractable drawer to browse by keyboard, the camera follows focus |
| Temporary exhibition | Visitors leave their own memory of the future (stored locally) |
| Accessibility | WCAG 2.1 AA target, 0 axe violations on all 12 routes; Vue 2D, text size, easy reading, high contrast and reduced-motion settings |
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

Put `google_api_key=...` in `.env` (never committed, only read by the scripts).

```bash
npm run gen:images -- <id>   # Gemini image → raw/<id>.png
npm run media                # raw/ → public/media/*.webp (+ mp4/poster for videos), needs ffmpeg
                             # raw/orbit/<id>.mp4 → 24 frames + "orbitFrames" in the exhibit JSON (360° turntable)
npm run gen:audio -- <id>    # Gemini TTS → public/audio/<id>.mp3, needs ffmpeg
npm run tts                  # fallback voice with edge-tts
npm run optimize-hall -- hall.glb   # Blender export → public/models/hall.glb (< 8 MB)
```

Orbit video: a Dreamina image-to-video of the exhibit with a slow 360° camera orbit, saved as `raw/orbit/<id>.mp4`.

Intro video: export it as `raw/intro.mp4`, run `npm run media`. Subtitles are already in `public/media/intro.vtt`.

## Partner challenges (défis)

Build them in `src/defis/` without touching core pages: `DefiNavSlot` (navigation), `DefiExhibitSlot` (every exhibit page) and `defiRoutes` (new pages). `useVisited()` gives access to the memory state.

## Stack

Vite, React 19, TypeScript, React Router (data mode, view transitions), Tailwind CSS 4, zod, Fuse.js, React Three Fiber + drei + custom GLSL shaders, vitest. Fonts: Syne, Plus Jakarta Sans, JetBrains Mono (Atkinson Hyperlegible for easy reading). Deployed on Vercel (`vercel.json` rewrites deep links).
