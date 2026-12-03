# 🏛️ Le Musée du Futur, 2006–2046

**Nuit de l'Info 2026, 20ᵉ édition.**

> J'ai tapé n'importe quoi dans le prompt d'une obscure IA, et je me suis retrouvée en 2046.
> Je suis revenue avec quinze souvenirs. Ils commencent déjà à s'effacer.

A museum of humanity's achievements from 2006 to 2046, "ouvert à toutes et tous". Visitors walk through five rooms, a timeline and two guided tours. Exhibits they haven't seen yet are **faded memories** (blurred and glitching); opening one restores it, and a moon in the header fills up phase by phase.

## Features

| | |
| --- | --- |
| 5 thematic rooms, 15 exhibits | 9 authentic (2007–2022), 6 "souvenirs du futur" (2029–2038) |
| Fading memories | Unvisited exhibits are blurred everywhere; progress kept in `localStorage`; celebration at 15/15 |
| Timeline `/frise` | Scroll snap, wheel scrolls sideways on desktop, live year indicator |
| Guided tours | Express tour and an audio-first accessible tour (large text, no motion) |
| Search | Fuse.js over titles, inventors, tags and summaries, accent-insensitive |
| Audio guide | Pre-recorded mp3 per exhibit (Gemini TTS), Web Speech fallback |
| 3D hall `/hall-3d` | Lazy-loaded React Three Fiber; uses `public/models/hall.glb` if present, otherwise a hall built in code; keyboard navigation; "Vue 2D" button |
| Temporary exhibition | Visitors leave their own memory of the future (stored locally) |
| Accessibility | WCAG 2.1 AA target, 0 axe violations; text size, easy reading, high contrast and reduced-motion settings |
| Motion | Shared-element page transitions, decoding title, moon pulse; all disabled with reduced motion |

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
npm run gen:audio -- <id>    # Gemini TTS → public/audio/<id>.mp3, needs ffmpeg
npm run tts                  # fallback voice with edge-tts
npm run optimize-hall -- hall.glb   # Blender export → public/models/hall.glb (< 8 MB)
```

Intro video: export it as `raw/intro.mp4`, run `npm run media`. Subtitles are already in `public/media/intro.vtt`.

## Partner challenges (défis)

Build them in `src/defis/` without touching core pages: `DefiNavSlot` (navigation), `DefiExhibitSlot` (every exhibit page) and `defiRoutes` (new pages). `useVisited()` gives access to the memory state.

## Stack

Vite, React 19, TypeScript, React Router (data mode, view transitions), Tailwind CSS 4, zod, Fuse.js, React Three Fiber + drei, vitest. Deployed on Vercel (`vercel.json` rewrites deep links).
