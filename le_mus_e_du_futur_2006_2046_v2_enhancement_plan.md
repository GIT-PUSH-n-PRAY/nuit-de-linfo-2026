# Le Musée du Futur, 2006–2046 — V2 Full-Immersion Overhaul Plan

> **Nuit de l'Info 2026 (20e édition)**
> *"Alors quoi de mieux, pour inspirer les générations futures, que de créer votre musée des réussites de l'Humanité ?"*
> **Statut du projet :** Refonte complète du design, de l'ergonomie et de la 3D (V2) à partir de la V1 existante — passage d'une interface web classique avec encart 3D à une **expérience spatiale plein écran (`100vw × 100vh`)** qui plonge immédiatement le visiteur dans l'univers du futur.

---

## 0. Diagnostic V1 → V2 : Ce qu'on remplace intégralement

Sur la V1 actuelle, l'immersion est cassée par une mise en page web traditionnelle (double barre de navigation opaque, gros titre `<h1>` qui mange le haut de l'écran, scène 3D enfermée dans un petit cadre arrondi à côté d'une liste HTML avec barre de défilement blanche, murs gris plats sans éclairage ni atmosphère). **En V2, on inverse le paradigme : la 3D occupe 100 % de l'écran et l'interface flotte par-dessus comme un HUD futuriste.**

| Défaut constaté sur la V1                                        | Solution radicale en V2 (Full-Page Immersion)                                                                                                                                                                                                                                                                    |
| :----------------------------------------------------------------- | :--------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Scène 3D enfermée dans un petit cadre (`<div>`)**      | **Canvas 3D Plein Écran (`fixed inset-0 w-screen h-screen`)** : la 3D occupe 100 % de la fenêtre sur toutes les vues d'exploration (`/`, `/salles`, `/salle/:roomId`, `/frise`, `/hall-3d`).                                                                                                 |
| **Double header bleu massif + gros titre + bouton jaune**    | **HUD Flottant Ultra-Fin (`Floating Glass HUD`)** : une seule barre translucide minimaliste (`h-14`) en haut + tiroirs rétractables sur les bords (`pointer-events-none` sur le conteneur, `pointer-events-auto` sur les contrôles).                                                             |
| **Liste latérale avec scrollbar blanche native**            | **Dock / Chrono-Scrubber Flottant & Tiroir Sombre** : barre de navigation basse en verre dépoli avec miniatures, raccourcis clavier (`←`/`→`) et scrollbars sombres personnalisées (`scrollbar-none` / dark thin).                                                                               |
| **Murs gris plats, disque beige flottant et vide bleu nuit** | **Direction Artistique *"Observatoire Cosmique"*** : ciel étoilé & nébuleuse 3D (`<Stars>`, `<Sparkles>`, `<fog>`), sol en obsidienne réfléchissante (`<MeshReflectorMaterial>`), arches lumineuses, faisceaux volumétriques, socles holographiques et éclairage PBR (`<Environment>`). |
| **Visuels plats & statiques**                                | **Pipeline Dreamina + Google AI Studio** : vidéos orbitales Dreamina → extraction de frames → **objets/images 3D interactifs à 360°**, traversées galactiques entre salles (`WarpPortal`), et voix off IA générées via `GEMINI_API_KEY` (`.env`).                                     |

---

## 1. Concept & Expérience Immersive Plein Écran

### 1.1 Narrative Hook

- **Story :** En saisissant un prompt dans une IA obscure en 2026, le visiteur a été projeté 20 ans dans le futur (2046). De retour en 2026, il traverse un observatoire spatial reliant les réussites réelles de l'Humanité (`2006–2026`) aux découvertes de demain (`2027–2046`).
- **Signature Mechanic — *"Souvenirs qui s'effacent"* (`Mémoire restaurée : X/15`) :** *"Vos souvenirs du futur commencent déjà à s'effacer."* Dans l'espace 3D comme dans les cartes, les œuvres non visitées apparaissent voilées par un shader de bruit temporel / aberration chromatique et une désaturation. S'approcher ou ouvrir une œuvre stabilise définitivement le souvenir (`localStorage` + `VisitedContext`) avec une onde lumineuse de restauration.
- **Accessibility as a Core Feature :** Le musée reste 100 % pilotable au clavier (`Tab`, flèches `←`/`→`, `Entrée`), doublé intégralement par voix IA (`.mp3` via Google AI Studio), sous-titré (`.vtt`), et dispose à tout moment d'une bascule instantanée vers une **Vue Éditoriale 2D** à contraste élevé et police dyslexie.

### 1.2 Direction Artistique Complète : *"L'Observatoire Cosmique"*

- **Full-Bleed Spatial Stage :** Le fond n'est plus une page web défilante classique : l'utilisateur est *à l'intérieur* de l'architecture 3D (`100vw × 100vh`) dès l'arrivée.
- **Palette & Matériaux :**
  - Fond cosmique abyssal (`#04060C`) avec nébuleuses volumétriques qui changent de teinte selon l'univers actif.
  - Surfaces UI en verre fumé ultra-fin (`bg-slate-950/55 backdrop-blur-2xl border border-white/10 shadow-[0_8px_40px_rgba(0,0,0,0.75)]`).
  - Accents lumineux cyan/or stellaire (`#38BDF8`, `#FBBF24`) et halos propres à chacune des 5 salles.
- **Typographie :**
  - **Titres & Années Monumentales :** `Syne` ou `Instrument Serif` (grandes années flottantes en 3D et titres éditoriaux).
  - **Corps de texte :** `Plus Jakarta Sans` (lisibilité maximale, compatible mode dyslexie).
  - **Télémétrie HUD :** `JetBrains Mono` (`UNIVERS // 03`, `MÉMOIRE : 06/15`, `ANNÉE 2038`).
- **Quatre Signatures Visuelles & Motions :**
  1. **Full-Viewport 3D Experience (`100vw × 100vh`) :** Que ce soit dans la constellation des 5 univers (`/salles`), la frise spatio-temporelle (`/frise`) ou le hall monumental (`/hall-3d`), la scène 3D remplit tout l'écran avec parallaxe souris, poussières d'étoiles et mouvements de caméra fluides (`THREE.MathUtils.lerp`).
  2. **Galaxy / Universe Warp Transitions (`WarpPortal`) :** Entrer dans le musée ou plonger dans une salle déclenche une traversée d'hyperespace en WebGL plein écran (1 500 étoiles étirées en vitesse lumière, accélération du FOV `50° → 98° → 50°`, nébuleuse aux couleurs de la salle) sur ~850 ms.
  3. **Interactive 3D Images (`HolographicImage3D` & `ExhibitCard3D`) :**
     - *Dans l'espace 3D & les cartes :* Chaque œuvre flotte dans un cadre holographique lumineux avec inclinaison 3D suivie au curseur et reflet spéculaire.
     - *Dans la fiche œuvre (`/expo/:exhibitId`) :* **Visionneuse 3D interactive** assemblant les frames extraites des vidéos orbitales Dreamina (rotation 360° photoréaliste à la souris/au doigt) + mode Relief 3D WebGL (displacement par luminance) + modèle `.glb` pour les pièces maîtresses.
  4. **True 3D Space-Time Timeline (`/frise`) :** Tunnel spatio-temporel 3D plein écran le long d'une spline `CatmullRomCurve3` de `2006` à `2046`, traversant des arches lumineuses par décennie (`2006`, `2016`, `2026 — PRÉSENT`, `2036`, `2046`), pilotable au scroll, à la souris, au clavier et via un **Chrono-Scrubber HUD** en bas d'écran.

---

## 2. Pipeline Visuel Dreamina : Vidéos, Extraction de Frames & Assemblage 3D

**Règle de production média :** Exploiter **Dreamina** pour générer à la fois les images clés, les vidéos d'ambiance (intro + univers) et des **vidéos à mouvement orbital**, puis **extraire les frames** via `ffmpeg` afin de les **assembler en expériences 3D interactives**.

### 2.1 Chaîne de Production `Dreamina → Vidéo → Frames → 3D`

1. **Génération Vidéo Orbitale (Dreamina) :** Pour chaque œuvre phare, générer une courte vidéo (`4–6 s`) avec un mouvement de caméra orbital fluide autour de l'objet sur son socle.
2. **Extraction des Frames (`ffmpeg`) :** Découper chaque vidéo orbitale en une séquence de **24 à 30 frames WebP** légères (`frame_001.webp` à `frame_024.webp`, `≤ 40 Ko` par frame).
3. **Assemblage & Composition en 3D dans l'App :**
   - **Orbite 3D Photoréaliste (Multi-Frame 3D Turntable) :** `HolographicImage3D` précharge la séquence de frames extraites et associe le glisser souris/tactile ou les flèches clavier à l'angle de vue correspondant + inclinaison 3D spatiale.
   - **Relief Holographique WebGL (Automatique sur toute image) :** Projette la frame principale Dreamina sur un maillage R3F subdivisé (`128 × 128`) piloté par une `displacementMap` extraite de la frame (`displacementScale={0.35}`), manipulable avec `OrbitControls` bornés.
   - **Reconstruction 3D Multi-Vues (`.glb` Héros) :** Pour 2–3 pièces maîtresses, les frames extraites (face, 3/4, profils) servent d'entrées multi-vues pour générer un modèle `.glb` exposé au centre du Hall 3D.
   - **Composition Cinématique (Intro & Univers) :** Les frames générées pour le saut temporel (`2026 → 2046`) sont composées en boucle vidéo MP4 H.264 (`≤ 3 Mo`) avec sous-titres `.vtt`.

### 2.2 Prompts de Style Partagés Dreamina

- **Prompt Frame Statique :**
  > `"Museum exhibit photograph, [OBJECT], centered on a sleek obsidian and illuminated white pedestal, dramatic rim lighting, high contrast depth, hopeful 2040s futuristic industrial design, clean dark studio background, 8k detail"`
  >
- **Prompt Vidéo Orbitale (pour extraction de frames 3D) :**
  > `"Smooth 180-degree slow camera orbit around [OBJECT] displayed on an illuminated minimalist museum pedestal, clean dark studio background, consistent studio lighting, sharp focus, 8k"`
  >

---

## 3. Master Prompt à Donner à l'Agent Code (Claude CLI / Cursor)

Copiez-collez directement ce prompt à votre agent de développement pour transformer la V1 actuelle en V2 plein écran :

```text
Refais intégralement le design et l'expérience utilisateur de ce projet (Le Musée du Futur 2006–2046) pour passer de la V1 basique à une expérience 3D immersive plein écran ("Observatoire Cosmique").

PROBLÈMES DE LA V1 À CORRIGER IMMÉDIATEMENT :
1. Sur la V1, la scène 3D (/hall-3d, etc.) est enfermée dans un petit encart sous une énorme double barre de navigation bleue et un gros titre, à côté d'une liste HTML avec scrollbar blanche native. Supprime cette mise en page web classique !
2. La scène 3D (<Canvas>) doit être en PLEIN ÉCRAN (fixed inset-0 w-screen h-screen) sur les vues immersives (/, /salles, /salle/:roomId, /frise, /hall-3d). L'interface utilisateur (navigation, compteur de mémoire restaurée, liste des œuvres, contrôles A11y, bouton "Vue 2D") doit flotter par-dessus en HUD verre dépoli ultra-fin (bg-slate-950/55 backdrop-blur-2xl border-white/10) avec pointer-events-none sur les conteneurs et pointer-events-auto uniquement sur les boutons/tiroirs.

ARCHITECTURE & DESIGN V2 À IMPLÉMENTER :
1. Thème global "Observatoire Cosmique" : fond abyssal #04060C, typographies Syne (titres/années monumentales), Plus Jakarta Sans (texte) et JetBrains Mono (HUD/télémétrie), scrollbars sombres discrètes.
2. Scène 3D Hall (/hall-3d) & Architecture enrichies : remplace les murs gris plats et le vide bleu par un environnement spatial immersif (<Stars>, <Sparkles>, <fog>, <Environment preset="night" />), un sol en obsidienne réfléchissante (<MeshReflectorMaterial>), des arches architecturales lumineuses, des faisceaux de projecteurs au-dessus des socles et des cadres holographiques flottants. Cliquer ou naviguer au clavier (Tab / flèches) sur une œuvre déplace la caméra en douceur (lerp) vers l'œuvre avec un cartel flottant interactif.
3. Traversées d'univers (WarpPortal) : lors de l'entrée depuis l'accueil (/) ou lors du passage d'une salle à une autre (/salle/:roomId), déclenche une animation WebGL plein écran de traversée de galaxie / tunnel d'étoiles (~850 ms, désactivée si prefers-reduced-motion).
4. Images 3D interactives (HolographicImage3D & ExhibitCard3D) :
   - Cartes avec inclinaison 3D suivie au curseur et halo lumineux.
   - Sur la fiche œuvre (/expo/:exhibitId), visionneuse 3D interactive supportant : (a) rotation 360° fluide à partir d'une séquence de frames extraites des vidéos Dreamina (orbitFrames), (b) relief 3D WebGL par displacementMap sur toute image statique, et (c) modèle .glb si disponible.
5. Véritable Frise Spatio-Temporelle 3D (/frise) : parcours 3D plein écran le long d'une courbe CatmullRomCurve3 de 2006 à 2046 avec arches de décennies (2006, 2016, 2026 PRÉSENT, 2036, 2046), monolithes 3D cliquables et Chrono-Scrubber HUD épinglé en bas d'écran.
6. Souvenirs qui s'effacent (VisitedContext) : les œuvres non visitées ont un effet flou + aberration chromatique ; les visiter les restaure avec mise à jour réactive de la jauge "Mémoire restaurée : X/15" dans le HUD.
7. Accessibilité & Extensibilité : conserve la bascule "Vue 2D", la barre A11y (taille police, dyslexie, contraste élevé, réduction animations), le focus auto sur <h1>, la structure 1 JSON par œuvre dans src/data/exhibits/*.json (import.meta.glob) et les slots src/defis/index.ts.
```

---

## 4. Content Architecture (5 Universes)

### 4.1 Thematic Rooms (`src/data/rooms.json`)

| ID             | Salle                                 | Palette Nébuleuse                                   | Thématique                                                          |
| :------------- | :------------------------------------ | :--------------------------------------------------- | :------------------------------------------------------------------- |
| `climat`     | 🌍 Climat & Énergie                  | Émeraude & Teal (`#10B981` / `#0D9488`)         | Décarbonation, fusion, régénération des écosystèmes            |
| `sante`      | 🧬 Santé & Vivant                    | Cyan & Bleu Luminescent (`#06B6D4` / `#3B82F6`)  | Biotechnologies, médecine régénérative, longévité              |
| `espace`     | 🚀 Espace & Océans                   | Indigo & Violet Cosmique (`#6366F1` / `#8B5CF6`) | Exploration abyssale, orbites propres, habitats extrêmes            |
| `societe`    | 🤝 Société & Inclusion              | Magenta & Or Solaire (`#EC4899` / `#F59E0B`)     | Accessibilité universelle, gouvernance, communs numériques         |
| `inventions` | 💡 Hasards Heureux & Concours Lépine | Ambre & Cuivre (`#F59E0B` / `#EA580C`)           | Inventions insolites, low-tech géniales, découvertes accidentelles |

### 4.2 Exhibits (`15–20` œuvres au total, `3–4` par salle)

- **Équilibre chronologique :** ~40 % de réalisations réelles (`2006–2026`, badge `Archive Authentique`) et ~60 % d'inventions prospectives (`2027–2046`, badge `Souvenir du Futur`).
- **Contenu requis par œuvre :** titre, année, salle, inventeur/collectif, résumé (1–2 phrases), récit complet (80–150 mots), frame Dreamina HD avec texte alternatif (`imageAlt`), séquence de frames orbitales (optionnelle), narration audio `.mp3` (générée via Google AI Studio), vidéo composée optionnelle avec `.vtt`.

---

## 5. Tech Stack, Architecture & Scripts

### 5.1 Stack Technique

- **Core :** Vite + React 18 + TypeScript
- **Routing :** React Router (Data Mode `createBrowserRouter`, `viewTransition`, routes 3D en `lazy()`)
- **UI & Styling :** Tailwind CSS + shadcn/ui + CSS custom properties (glassmorphism HUD, spotlights, shaders)
- **3D & Shaders :** Three.js + `@react-three/fiber` + `@react-three/drei` (`<Stars>`, `<Sparkles>`, `<Environment>`, `<MeshReflectorMaterial>`, `<ScrollControls>`, `<Billboard>`, `ShaderMaterial`)
- **Validation & Search :** `zod` (avec `.passthrough()`) + `fuse.js`
- **Audio & Médias :**
  - **Voix off :** Google AI Studio API (`GEMINI_API_KEY` dans `.env` via `@google/genai` / Gemini TTS) pour générer les narrations françaises en `.mp3`, avec `edge-tts` et Web Speech API comme fallbacks.
  - **Visuels & 3D :** Dreamina (images, vidéos orbitales & compositions), `ffmpeg` (extraction des frames & assemblage MP4), `sharp-cli` (WebP), `gltf-transform` (Meshopt).
- **Déploiement :** Vercel (`vercel.json` SPA rewrite)

### 5.2 Repository Structure

```text
.env                       # GEMINI_API_KEY=... (clé Google AI Studio, ignorée par .gitignore)
src/
  data/
    exhibits/              # 1 fichier JSON par œuvre (ex: fusion-2038.json)
    rooms.json             # Métadonnées + couleurs nébuleuses des 5 salles
    tours.json             # Parcours guidés
  lib/                     # TypeScript pur (100% testable unitairement)
    types.ts             # Schémas Zod (avec .passthrough()) & types TS
    exhibits.ts          # Chargement import.meta.glob, validation, tri chronologique
    search.ts            # Indexation et recherche Fuse.js
    rooms.ts             # Filtrage et statistiques par salle
    tours.ts             # Logique next/prev des visites guidées
  context/
    VisitedContext.tsx     # État réactif global de restauration de mémoire (localStorage)
    TransitionContext.tsx  # Déclenchement des transitions Portail Galactique plein écran
  hooks/
    useVisited.ts          # Hook consommateur de VisitedContext
    useInView.ts           # IntersectionObserver pour apparitions et progression
    useAudioGuide.ts       # Lecture .mp3 prioritaire + fallback speechSynthesis
    useRouteFocus.ts       # Focus automatique sur <h1> + mise à jour document.title
  components/
    three/                 # Composants WebGL / R3F plein écran
      WarpPortal.tsx       # Tunnel galactique / hyperespace plein écran lors des transitions
      HolographicImage3D.tsx # Assemblage 3D multi-frames (vidéo→frames) + relief 3D WebGL
      Timeline3D.tsx       # Frise spatio-temporelle 3D plein écran (CatmullRomCurve3 + HUD)
      HallScene3D.tsx      # Hall architectural 3D plein écran avec éclairage volumétrique & reflets
      ExhibitCard3D.tsx    # Carte interactive avec tilt 3D curseur + effet mémoire effacée
    FloatingHud.tsx        # Barre supérieure flottante minimaliste (nav compacte, jauge mémoire, A11y)
    AudioGuide.tsx         # Contrôles audio accessibles
    A11yToolbar.tsx        # Panneau flottant : taille texte, police dyslexie, contraste, reduced motion
    MemoryProgress.tsx     # Anneau & compteur "Mémoire restaurée : X/15"
    RealBadge.tsx          # Badge "Archive Authentique" vs "Souvenir du Futur"
    VideoPlayer.tsx        # Lecteur vidéo avec sous-titres .vtt obligatoires
  routes/
    Layout.tsx             # Shell plein écran + FloatingHud + WarpPortal overlay
    Entrance.tsx           # / (Portail cosmique plein écran + vidéo intro + déclencheur warp)
    Rooms.tsx              # /salles (Constellation 3D plein écran des 5 univers)
    Room.tsx               # /salle/:roomId (Galerie spatiale de salle avec nébuleuse dédiée)
    Exhibit.tsx            # /expo/:exhibitId (Inspecteur 3D multi-frames/relief + récit + audio)
    Timeline.tsx           # /frise (Frise 3D spatio-temporelle plein écran + bascule 2D)
    Tour.tsx               # /visite/:tourId (Visite guidée immersive)
    Hall3D.tsx             # /hall-3d (Musée 3D plein écran 100vw×100vh + tiroir HUD rétractable)
    TempExpo.tsx           # /expo-temporaire (Contributions des visiteurs)
    About.tsx              # /a-propos (Équipe, crédits, accessibilité)
    NotFound.tsx           # * ("Ce souvenir s'est effacé...")
  defis/
    index.ts               # Slots d'extension propres (DefiNavSlot, DefiExhibitSlot, defiRoutes)
public/
  media/
    *.webp                 # Frames principales Dreamina
    frames/<id>/           # Séquences de frames extraites des vidéos orbitales (frame_001.webp…)
    *.mp4                  # Vidéos composées (intro + salles)
    *.vtt                  # Sous-titres FR
  audio/                   # *.mp3 (générés via Google AI Studio)
  models/                  # hall.glb (+ éventuels 2–3 modèles héros .glb)
scripts/
  tts.ts                   # Génération batch des voix off FR via Google AI Studio (GEMINI_API_KEY)
  optimize-hall.sh         # Compression Meshopt + WebP 1024px via gltf-transform
  media.sh                 # Extraction frames vidéo→WebP et compression MP4
vercel.json
```

### 5.3 Scripts d'Optimisation, Extraction & Voix IA (`scripts/`)

#### A. Extraction des frames depuis les vidéos Dreamina & conversion WebP (`scripts/media.sh`)

```bash
# 1. Frame principale PNG → WebP 1600px (< 300 Ko)
npx sharp-cli -i raw-frame.png -o public/media/$id.webp resize 1600

# 2. Vidéo orbitale Dreamina → 24 frames WebP assemblables en 3D (< 40 Ko/frame)
mkdir -p public/media/frames/$id
ffmpeg -i raw-orbit.mp4 -vf "fps=6,scale=960:-2" -c:v libwebp -quality 78 public/media/frames/$id/frame_%03d.webp

# 3. Assemblage / compression vidéo composée → MP4 H.264 (< 3 Mo) + poster
ffmpeg -i raw-composed.mp4 -vf scale=1280:-2 -c:v libx264 -crf 28 -preset veryfast -an public/media/$id.mp4
ffmpeg -i public/media/$id.mp4 -frames:v 1 -q:v 3 public/media/$id-poster.jpg
```

#### B. Génération des voix off via Google AI Studio (`scripts/tts.ts`)

Le responsable contenu place sa clé Google AI Studio dans `.env` (`GEMINI_API_KEY=...`) et exécute `npx tsx --env-file=.env scripts/tts.ts` :

```ts
import fs from "node:fs";
import path from "node:path";
import { execSync } from "node:child_process";
import { GoogleGenAI } from "@google/genai";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
const exhibitsDir = "src/data/exhibits";
const audioDir = "public/audio";
fs.mkdirSync(audioDir, { recursive: true });

for (const file of fs.readdirSync(exhibitsDir).filter((f) => f.endsWith(".json"))) {
  const exhibit = JSON.parse(fs.readFileSync(path.join(exhibitsDir, file), "utf8"));
  const outMp3 = path.join(audioDir, `${exhibit.id}.mp3`);
  if (fs.existsSync(outMp3)) continue;

  const response = await ai.models.generateContent({
    model: "gemini-2.5-flash-preview-tts",
    contents: `Lis ce cartel de musée en français avec un ton posé, chaleureux et inspirant : ${exhibit.title}. ${exhibit.story}`,
    config: {
      responseModalities: ["AUDIO"],
      speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName: "Aoede" } } },
    },
  });

  const base64Audio = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
  if (!base64Audio) continue;

  const rawPcm = path.join(audioDir, `${exhibit.id}.pcm`);
  fs.writeFileSync(rawPcm, Buffer.from(base64Audio, "base64"));
  execSync(`ffmpeg -y -f s16le -ar 24000 -ac 1 -i "${rawPcm}" -b:a 96k "${outMp3}"`);
  fs.unlinkSync(rawPcm);
  console.log(`Generated ${outMp3}`);
}
```

#### C. Optimisation du Hall 3D (`scripts/optimize-hall.sh`)

```bash
npx @gltf-transform/cli optimize hall-raw.glb public/models/hall.glb \
  --compress meshopt --texture-compress webp --texture-size 1024
```

---

## 6. Accessibility & Quality Checklist

- [ ] **Clavier intégral :** Toutes les cartes, contrôles de rotation 3D (images multi-frames & relief), arrêts de frise et portails sont accessibles via `Tab` + `Entrée` + flèches avec `:focus-visible` très contrasté.
- [ ] **Gestion du focus & titres :** `useRouteFocus` place le focus sur le `<h1>` (ou titre de scène `sr-only` sur les vues 3D plein écran) et met à jour `document.title` à chaque navigation.
- [ ] **Mouvement réduit (`prefers-reduced-motion`) :** Désactive le tunnel galactique (`WarpPortal`), le glitch des souvenirs effacés, le tilt continu et le vol de caméra 3D.
- [ ] **Alternatives textuelles & audio :** `alt` descriptif sur 100 % des frames, `.vtt` sur 100 % des vidéos, doublage `.mp3` (Google AI Studio) / Web Speech sur 100 % des récits.
- [ ] **Bascule 2D permanente :** Bouton *"Vue 2D accessible"* toujours visible dans le HUD flottant sur `/frise` et `/hall-3d`.
- [ ] **Scores cibles :** Lighthouse Accessibilité `≥ 95`, Performance `≥ 85`, `hall.glb < 8 Mo`.

---

## 7. Team Split & V2 Overhaul Schedule (20:00 → 08:01)

| Rôle                                                | Périmètre V2                                                                                                                                                                               | Livrables clés                                                                                        |
| :--------------------------------------------------- | :------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | :----------------------------------------------------------------------------------------------------- |
| **Dev A (Lead & Core UX)**                     | Refonte `Layout` plein écran, `FloatingHud`, `VisitedContext`, `TransitionContext` (`WarpPortal`), `Exhibit.tsx`, `src/defis/index.ts`                                        | HUD flottant verre dépoli, traversées galactiques plein écran, page œuvre, déploiement Vercel     |
| **Dev B (Timeline & Univers)**                 | `Rooms.tsx` (constellation 3D), `Room.tsx`, `Timeline.tsx` + `Timeline3D.tsx`, `ExhibitCard3D`, `src/lib/*` + tests Vitest                                                       | Constellation des 5 univers, frise spatio-temporelle 3D plein écran `2006–2046` + Chrono-Scrubber  |
| **Dev C (3D Full-Screen Hall & Multi-Frames)** | `HallScene3D.tsx` (plein écran `100vw×100vh`, reflets, éclairage volumétrique, tiroir HUD), `HolographicImage3D.tsx`, `A11yToolbar.tsx`                                          | Hall 3D immersif plein écran, visionneuse 3D multi-frames + relief WebGL, barre d'accessibilité      |
| **3D Artist**                                  | Blender MCP hall (`hall.glb`) + 2–3 objets héros `.glb` (reconstruits depuis frames multi-vues) + compression `gltf-transform`                                                       | Export optimisé `< 8 Mo` avec slots nommés (`climat-1`, etc.)                                    |
| **Content & Media Lead**                       | Dreamina (images & vidéos orbitales), extraction frames (`scripts/media.sh`), 15–20 JSON `src/data/exhibits/*.json`, `.vtt`, voix off via clé **Google AI Studio (`.env`)** | Frames d'œuvres, séquences orbitales 3D, vidéo d'intro composée, récits FR et narrations `.mp3` |

### Jalons de la nuit

- **20:00 – 21:00 | Refonte Plein Écran & Design System :** Suppression du layout V1 encadré, mise en place du `FloatingHud` verre dépoli, du thème *Observatoire Cosmique*, de `VisitedContext`, `TransitionContext` (`WarpPortal`) et `src/data/exhibits/*.json`.
- **21:00 – 23:00 | Hall 3D Plein Écran, Frise Spatio-Temporelle & Images 3D :** Refonte de `Hall3D` en `100vw × 100vh` avec atmosphère spatiale et éclairage, implémentation de `Timeline3D` (`CatmullRomCurve3` + Chrono-Scrubber) et `HolographicImage3D` (assemblage 3D multi-frames + relief WebGL).
- **23:00 | ✅ Checkpoint 1 :** V2 plein écran déployée sur Vercel avec portails galactiques, images 3D interactives, frise 3D et hall 3D immersif.
- **23:00 – 01:30 | Contenu Complet, Compositions Vidéo & Voix Off Google AI Studio :** Extraction des séquences orbitales Dreamina, compositions vidéo (intro + salles), génération batch des `.mp3` via `GEMINI_API_KEY` (`.env`) et finalisation des 15–20 œuvres.
- **01:30 | ✅ Checkpoint 2 :** Ensemble des œuvres, séquences 3D, hall 3D et voix off connectés.
- **01:30 – 03:15 | Finitions, Accessibilité & Intégration Défis :** Barre A11y (contraste, dyslexie, `prefers-reduced-motion`), branchement des défis coéquipiers via `src/defis/index.ts`, tests unitaires `src/lib/*`, responsive mobile (`360px+`).
- **03:15 | 🧊 Feature Freeze :** Aucune nouvelle fonctionnalité ; uniquement corrections de bugs, performance et accessibilité.
- **03:15 – 06:30 | Audits & Optimisation :** Audits Lighthouse (Accessibilité `≥ 95`), vérification clavier/lecteur d'écran, compression finale des frames et vidéos.
- **06:30 – 07:30 | Finalisation & Gel Production :** Vérification des liens profonds sur Vercel, mise à jour du `README.md` et de `/a-propos`, gel des déploiements à **07:30** avant la clôture à **08:01**.
