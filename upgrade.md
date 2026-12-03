Le Musée du Futur, 2006–2046 — V2 Enhancement & Overhaul Plan

Nuit de l'Info 2026 (20e édition)

"Alors quoi de mieux, pour inspirer les générations futures, que de créer votre musée des réussites de l'Humanité ?"

Statut du projet : Refonte esthétique, spatiale et interactive (V2) à partir d'une première version fonctionnelle (V1) jugée trop basique.

0. Contexte de Refonte (V1 → V2 Overhaul)

Une première version fonctionnelle de l'application existe déjà, mais son rendu visuel et son interactivité restent trop plats et génériques. Ce plan définit la refonte V2 : on conserve l'ossature technique et le routage déjà en place pour concentrer l'effort sur l'immersion spatiale, le mouvement, la profondeur 3D et la direction artistique.

Ce qu'on conserve de la V1

Ce qu'on transforme radicalement en V2

Structure Vite + React + TypeScript + React Router

Direction artistique "Observatoire Temporel" : fond obsidienne profond, verre dépoli, typographie éditoriale monumentale et halos nébuleux dynamiques

Logique métier, données des œuvres et routage de base

Traversée d'univers (WarpPortal) : transitions galactiques en WebGL à l'entrée du musée et de chaque salle

Affichage standard des visuels ()

Images 3D interactives (HolographicImage3D & ExhibitCard3D) : assemblage 3D multi-angles issu des frames extraites des vidéos Dreamina + relief 3D WebGL orientable

Liste chronologique simple

Véritable Frise Spatio-Temporelle 3D (/frise) : tunnel courbe 2006 → 2046 avec portails de décennies, survol caméra et Chrono-Scrubber HUD

Visuels isolés

Pipeline Dreamina + Google AI Studio : génération d'images et de vidéos orbitales, extraction automatique des frames, composition en objets/vues 3D, et voix off générées via clé Google AI Studio (.env)

1. Concept & Signature Experience

1.1 Narrative Hook

Story : En saisissant un prompt dans une IA obscure en 2026, le visiteur a été projeté 20 ans dans le futur (2046). De retour en 2026, il guide les visiteurs à travers les grandes réussites de l'Humanité de 2006 à 2046.

Signature Mechanic — "Souvenirs qui s'effacent" (Mémoire restaurée : X/20) : "Vos souvenirs du futur commencent déjà à s'effacer." Les œuvres non visitées (en particulier 2027–2046) apparaissent voilées par une aberration chromatique et un bruit temporel. Consulter une œuvre la stabilise définitivement (localStorage + VisitedContext).

Accessibility as a Core Feature : Le musée est conçu comme un observatoire ouvert à toutes et tous : navigation clavier intégrale, doublage audio systématique généré par IA, sous-titres .vtt, mode contraste élevé, police dyslexie et bascule instantanée entre exploration 3D et vue éditoriale 2D.

1.2 Visual Direction: "L'Observatoire Temporel"

Palette Fondamentale : Fond obsidienne profond (#05070D), surfaces en verre dépoli (bg-white/[0.03] backdrop-blur-xl border-white/10), grain photographique subtil (opacity: 0.035), et halos nébuleux dynamiques qui changent de teinte selon l'univers traversé.

Typographie :

Titres & Années monumentales : Syne ou Instrument Serif (grands filigranes d'années en arrière-plan, ex. 2038).

Corps de texte : Plus Jakarta Sans (lisibilité optimale, compatible mode dyslexie).

Télémétrie & Métadonnées : JetBrains Mono (SALLE // 03, INTÉGRITÉ MÉMOIRE : 75%, coordonnées temporelles).

Trois Signatures Visuelles & Motions :

Galaxy / Universe Portal Transitions (WarpPortal) : Entrer depuis l'accueil vers /salles ou plonger dans une salle (/salle/:roomId) déclenche une traversée de galaxie / vortex d'étoiles en WebGL (étirement des étoiles, accélération du FOV 50° → 95° → 50°, nébuleuse aux couleurs de la salle) sur ~850 ms.

Interactive 3D Images (HolographicImage3D) : Aucune image n'est une simple balise  statique :

Sur les cartes : Inclinaison 3D suivie au curseur (rotateX/rotateY), reflet spéculaire dynamique et bordure lumineuse suivie à la souris.

Sur la fiche œuvre : Visionneuse 3D multi-vues & relief — les frames extraites des vidéos orbitales Dreamina sont assemblées pour permettre une rotation 3D photoréaliste fluide à la souris/au doigt, complétée par un relief 3D WebGL (displacement par luminance) et, pour les pièces maîtresses, un maillage .glb reconstruit depuis ces vues.

True 3D Space-Time Timeline (/frise) : Une véritable traversée spatio-temporelle en 3D le long d'une courbe CatmullRomCurve3 de 2006 à 2046, traversant des portails de décennies (2006, 2016, 2026 — PRÉSENT, 2036, 2046), pilotable au scroll, à la souris, au clavier (←/→) et via un Chrono-Scrubber interactif épinglé en bas d'écran.

2. Pipeline Visuel Dreamina : Vidéos, Extraction de Frames & Assemblage 3D

Règle de production média : Exploiter Dreamina à la fois pour générer des images clés et des vidéos à mouvement orbital, puis extraire les frames via ffmpeg afin de les assembler en expériences 3D interactives (rotation 3D multi-angles, relief volumétrique et reconstruction 3D).

2.1 Chaîne de Production Dreamina → Vidéo → Frames → 3D

Génération Vidéo Orbitale (Dreamina) : Pour chaque œuvre phare, générer une courte vidéo (4–6 s) avec un mouvement de caméra orbital fluide autour de l'objet sur son socle ("smooth 180-degree camera orbit around [OBJECT] on a white museum pedestal").

Extraction des Frames (ffmpeg) : Découper chaque vidéo orbitale en une séquence de 24 à 30 frames WebP légères (frame_001.webp à frame_024.webp, ~25–35 Ko par frame).

Assemblage & Composition en 3D dans l'App :

Orbite 3D Photoréaliste (Multi-Frame 3D Turntable) : HolographicImage3D précharge la séquence de frames extraites et associe le glisser horizontal/vertical à l'angle de vue correspondant + inclinaison 3D CSS/WebGL, offrant un rendu photoréaliste à 60 FPS sans artefacts géométriques.

Relief Holographique WebGL (Fallback & Mode Relief) : Pour les œuvres sans vidéo orbitale, la frame principale Dreamina est projetée sur un maillage R3F subdivisé (128 × 128) avec displacementMap dynamique réagissant à la lumière et au curseur.

Reconstruction 3D Multi-Vues (.glb Héros) : Pour 2–3 pièces maîtresses, les frames extraites (face, 3/4, profils) servent directement d'entrées multi-vues pour générer un modèle .glb propre à exposer dans le Hall 3D.

Composition Cinématique (Intro & Univers) : Les frames clés générées pour le saut temporel (2026 → 2046) et les 5 univers sont composées en boucles vidéo MP4 H.264 (≤ 3 Mo) avec sous-titres .vtt et couches de parallaxe.

2.2 Prompts de Style Partagés Dreamina

Prompt Frame Statique :

"Museum exhibit photograph, [OBJECT], centered on a sleek obsidian and illuminated white pedestal, dramatic rim lighting, high contrast depth, hopeful 2040s futuristic industrial design, clean dark studio background, 8k detail"

Prompt Vidéo Orbitale (pour extraction de frames 3D) :

"Smooth 180-degree slow camera orbit around [OBJECT] displayed on an illuminated minimalist museum pedestal, clean dark studio background, consistent studio lighting, sharp focus, 8k"

3. Content Architecture (5 Universes)

3.1 Thematic Rooms (src/data/rooms.json)

ID

Salle

Palette Nébuleuse

Thématique

climat

🌍 Climat & Énergie

Émeraude & Teal (#10B981 / #0D9488)

Décarbonation, fusion, régénération des écosystèmes

sante

🧬 Santé & Vivant

Cyan & Bleu Luminescent (#06B6D4 / #3B82F6)

Biotechnologies, médecine régénérative, longévité

espace

🚀 Espace & Océans

Indigo & Violet Cosmique (#6366F1 / #8B5CF6)

Exploration abyssale, orbites propres, habitats extrêmes

societe

🤝 Société & Inclusion

Magenta & Or Solaire (#EC4899 / #F59E0B)

Accessibilité universelle, gouvernance, communs numériques

inventions

💡 Hasards Heureux & Concours Lépine

Ambre & Cuivre (#F59E0B / #EA580C)

Inventions insolites, low-tech géniales, découvertes accidentelles

3.2 Exhibits (15–20 œuvres au total, 3–4 par salle)

Équilibre chronologique : ~40 % de réalisations réelles (2006–2026, badge Archive Authentique) et ~60 % d'inventions prospectives (2027–2046, badge Souvenir du Futur).

Contenu requis par œuvre : titre, année, salle, inventeur/collectif, résumé (1–2 phrases), récit complet (80–150 mots), frame Dreamina HD avec texte alternatif (imageAlt), séquence de frames orbitales (optionnelle), narration audio .mp3 (générée via Google AI Studio), vidéo composée optionnelle avec .vtt.

3.3 Guided Tours (src/data/tours.json)

Visite Express (5 étapes) : 1 œuvre emblématique par univers (2006 → 2046) avec transitions portails entre chaque salle.

Visite Accessible (Audio-First) : Narration vocale prioritaire, typographie agrandie, navigation pas-à-pas sans animations brusques.

4. Functional & Non-Functional Requirements

4.1 Functional Requirements

ID

Requirement

F1

Portail d'entrée (/) : Vidéo d'introduction sous-titrée (composée depuis les frames Dreamina du prompt IA et du saut vers 2046) + bouton "Entrer dans le Musée" déclenchant la traversée galactique.

F2

Carte des 5 Univers (/salles) : Constellation interactive des 5 salles avec aperçu du taux de mémoire restaurée par salle et transition warp à l'entrée d'une salle.

F3

Page Salle (/salle/:roomId) : Ambiance nébuleuse dédiée, cartes d'œuvres avec tilt 3D au survol, année, badge Authentique/Futur et état flouté/restauré.

F4

Page Œuvre (/expo/:exhibitId) : Visualiseur 3D interactif de l'image (rotation 3D multi-angles assemblée depuis les frames extraites Dreamina + mode Relief 3D WebGL + mode .glb si disponible), lecteur vidéo sous-titré, récit complet, guide audio, œuvres liées.

F5

Véritable Frise Spatio-Temporelle (/frise) : Corridor 3D 2006 → 2046 sur courbe spline avec portails de décennies, monolithes 3D cliquables, Chrono-Scrubber interactif en bas d'écran, flèches clavier et bascule 2D accessible.

F6

Visites Guidées (/visite/:tourId) : Navigation Précédent/Suivant, barre de progression d'étape (3 / 5) et narration synchronisée.

F7

Recherche Instantanée : Recherche Fuse.js (titre, inventeur, tags, résumé) accessible depuis la barre supérieure avec annonce aria-live.

F8

Souvenirs qui s'effacent : Effet de flou + aberration chromatique sur les œuvres non visitées ; stabilisation au clic/consultation ; compteur global Mémoire restaurée : X/20 persistant dans localStorage.

F9

Guide Audio : Lecture .mp3 pré-généré (via clé Google AI Studio dans .env) en priorité, repli automatique sur Web Speech API (fr-FR), arrêt automatique au changement de route.

F10

Hall 3D Complet (/hall-3d) : Galerie architecturale 3D chargée en lazy() avec œuvres mappées par hallSlot, navigation clavier/clic et bouton permanent "Vue 2D".

F11

Exposition Temporaire (/expo-temporaire) : Formulaire permettant aux visiteurs de déposer leur propre "Souvenir de 2046" (280 car. max), sauvegardé localement et affiché dans la galerie collaborative.

F12

À Propos (/a-propos) : Équipe, crédits (outils IA, frames Dreamina, Google AI Studio TTS, modèles, licences) et déclaration d'accessibilité.

4.2 Non-Functional Requirements

ID

Requirement

N1

Accessibilité : Cible WCAG 2.1 AA, score Lighthouse Accessibilité ≥ 95.

N2

Reduced Motion : Si prefers-reduced-motion: reduce est actif (ou via la barre A11y), les transitions galactiques, le tilt 3D continu et le vol de caméra sont remplacés par des transitions douces instantanées.

N3

Budget 3D & Performance : hall.glb < 8 Mo (Meshopt + textures WebP 1024px) ; scènes 3D chargées en lazy() avec <Suspense></suspense> ; séquences orbitales chargées à la demande sur la fiche œuvre ; Lighthouse Performance ≥ 85 sur les vues 2D.

N4

Budget Médias : Frames Dreamina WebP ≤ 300 Ko (1600px max), frames orbitales ≤ 40 Ko chacune (960px), vidéos composées MP4 H.264 ≤ 3 Mo avec poster et .vtt.

N5

Résilience : Le musée reste 100 % fonctionnel si WebGL est désactivé ou si les frames orbitales / .glb / .mp3 d'une œuvre sont absents (repli automatique sur l'image principale et Web Speech API).

N6

Collaboration sans conflits : 1 fichier JSON par œuvre (src/data/exhibits/*.json) + points d'extension dédiés (src/defis/index.ts) pour les coéquipiers sur les défis partenaires.

N7

Sécurité des clés API : La clé Google AI Studio (GEMINI_API_KEY) reste strictement dans .env (jamais commise sur Git) et sert en local via script batch à générer les fichiers statiques public/audio/*.mp3 afin de ne jamais exposer la clé côté client.

5. Tech Stack & Architecture

5.1 Stack Technique

Core : Vite + React 18 + TypeScript

Routing : React Router (Data Mode createBrowserRouter, viewTransition, routes 3D en lazy())

UI & Styling : Tailwind CSS + shadcn/ui + CSS custom properties (spotlights, glassmorphism, shaders)

3D & Shaders : Three.js + @react-three/fiber + @react-three/drei (WebGL renderer, <ScrollControls></scrollcontrols>, <MeshReflectorMaterial></meshreflectormaterial>, <Sparkles></sparkles>, ShaderMaterial pour la traversée galactique et le relief 3D des frames Dreamina)

Validation & Search : zod (avec .passthrough()) + fuse.js

Tests & Qualité : vitest + @testing-library/react (tests unitaires sur src/lib/*)

Audio & Médias :

Voix off : Google AI Studio API (GEMINI_API_KEY dans .env via @google/genai / Gemini TTS) pour générer des narrations françaises naturelles en .mp3, avec edge-tts et Web Speech API comme fallbacks.

Visuels & 3D : Dreamina (images, vidéos orbitales & compositions), ffmpeg (extraction des frames & assemblage MP4), sharp-cli (WebP).

Déploiement : Vercel (vercel.json SPA rewrite)

5.2 Repository Structure

.env                       # GEMINI_API_KEY=... (clé Google AI Studio, ignorée par .gitignore)
src/
  data/
    exhibits/              # 1 fichier JSON par œuvre (ex: fusion-2038.json)
    rooms.json             # Métadonnées + couleurs nébuleuses des 5 salles
    tours.json             # Parcours guidés
  lib/                     # TypeScript pur (sans React, 100% testable unitairement)
    types.ts             # Schémas Zod (avec .passthrough()) & types TS
    exhibits.ts          # Chargement import.meta.glob, validation, tri chronologique
    search.ts            # Indexation et recherche Fuse.js
    rooms.ts             # Filtrage et statistiques par salle
    tours.ts             # Logique next/prev des visites guidées
  context/
    VisitedContext.tsx     # État réactif global de restauration de mémoire (localStorage)
    TransitionContext.tsx  # Déclenchement des transitions Portail Galactique entre univers
  hooks/
    useVisited.ts          # Hook consommateur de VisitedContext
    useInView.ts           # IntersectionObserver pour apparitions et progression
    useAudioGuide.ts       # Lecture .mp3 prioritaire + fallback speechSynthesis
    useRouteFocus.ts       # Focus automatique sur 

 + mise à jour document.title
  components/
    three/                 # Composants WebGL / R3F isolés
      WarpPortal.tsx       # Effet tunnel galactique / hyperespace lors de l'entrée dans un univers
      HolographicImage3D.tsx # Assemblage 3D multi-frames (vidéo→frames) + relief 3D WebGL
      Timeline3D.tsx       # Frise spatio-temporelle 3D (CatmullRomCurve3 + décennies + HUD)
      ExhibitCard3D.tsx    # Carte interactive avec tilt 3D curseur + effet mémoire effacée
    Layout.tsx             # Header, barre de progression mémoire, A11yToolbar, WarpPortal overlay
    AudioGuide.tsx         # Contrôles audio accessibles
    A11yToolbar.tsx        # Taille texte, police dyslexie, contraste élevé, réduction animations
    MemoryProgress.tsx     # Jauge "Mémoire restaurée : X/20"
    RealBadge.tsx          # Badge "Archive Authentique" vs "Souvenir du Futur"
    VideoPlayer.tsx        # Lecteur vidéo avec sous-titres .vtt obligatoires
  routes/
    Entrance.tsx           # / (Intro vidéo composée + déclencheur portail)
    Rooms.tsx              # /salles (Constellation des 5 univers)
    Room.tsx               # /salle/:roomId (Galerie de salle avec nébuleuse dédiée)
    Exhibit.tsx            # /expo/:exhibitId (Inspecteur 3D de l'œuvre + récit + audio)
    Timeline.tsx           # /frise (Frise 3D spatio-temporelle + bascule 2D)
    Tour.tsx               # /visite/:tourId (Visite guidée)
    Hall3D.tsx             # /hall-3d (Musée 3D complet lazy-loaded)
    TempExpo.tsx           # /expo-temporaire (Contributions des visiteurs)
    About.tsx              # /a-propos (Équipe, crédits, accessibilité)
    NotFound.tsx           # * ("Ce souvenir s'est effacé...")
  defis/
    index.ts               # Slots d'extension propres (DefiNavSlot, DefiExhibitSlot, defiRoutes)
public/
  media/
    *.webp                 # Frames principales Dreamina
    frames/<id></id>/           # Séquences de frames extraites des vidéos orbitales (frame_001.webp…)
    *.mp4                  # Vidéos composées (intro + salles)
    *.vtt                  # Sous-titres FR
  audio/                   # *.mp3 (générés via Google AI Studio)
  models/                  # hall.glb (+ éventuels 2–3 modèles héros .glb)
scripts/
  tts.ts                   # Génération batch des voix off FR via Google AI Studio (GEMINI_API_KEY)
  optimize-hall.sh         # Compression Meshopt + WebP 1024px via gltf-transform
  media.sh                 # Extraction frames vidéo→WebP et compression MP4
vercel.json

5.3 Core Interaction Blueprints

A. Galaxy Portal Transition (TransitionContext.tsx & WarpPortal.tsx)

Cliquer sur "Commencer la visite" ou entrer dans une salle (/salle/:roomId) appelle triggerWarp(roomColor, targetRoute).

Un champ WebGL de 1 200 particules en spirale logarithmique accélère vers la caméra tandis que le FOV s'élargit avec un léger flou radial chromatique (450 ms).

À mi-course (450 ms), React Router navigue vers targetRoute ; le vortex décélère et se dissout (400 ms) sur le nouvel univers baigné dans sa nébuleuse.

Si prefersReducedMotion est actif, la navigation s'effectue instantanément avec un fondu d'opacité de 150 ms.

B. Interactive 3D Frames (HolographicImage3D.tsx & ExhibitCard3D.tsx)

Sur les cartes (/salles, /salle/:roomId) : ExhibitCard3D calcule la position normalisée (nx, ny) du pointeur pour appliquer une rotation CSS 3D (perspective(1000px) rotateX(...) rotateY(...)), un reflet spéculaire --mouse-x / --mouse-y et une élévation Z (translateZ(24px)) sur le titre et le badge.

Sur la fiche œuvre (/expo/:exhibitId) : HolographicImage3D supporte trois niveaux progressifs selon les médias disponibles pour l'œuvre :

Mode Orbite 3D Multi-Frames (prioritaire si orbitFrames existe) : Assemble les 24–30 frames extraites de la vidéo orbitale Dreamina en un objet manipulable à la souris, au doigt ou aux flèches clavier (←/→), combiné à une inclinaison spatiale 3D.

Mode Relief Holographique WebGL (automatique sur toute image) : Projette la frame Dreamina sur un maillage R3F subdivisé (128 × 128) piloté par une displacementMap extraite de la frame (displacementScale={0.35}), manipulable avec OrbitControls bornés.

Mode Modèle 3D Complet (.glb si présent) : Bascule vers l'objet 3D maillé reconstructible depuis les mêmes frames multi-vues.

C. True Space-Time Timeline (Timeline3D.tsx)

Architecture spatiale : Les œuvres triées par year (2006 → 2046) alternent à gauche et à droite le long d'une spline CatmullRomCurve3 s'enfonçant sur -Z.

Portails de décennies : Des arches lumineuses marquent 2006, 2016, 2026 — PRÉSENT, 2036 et 2046, basculant l'ambiance lumineuse des archives historiques vers les souvenirs prospectifs après 2026.

Chrono-Scrubber HUD : Barre horizontale fixe en bas d'écran affichant toute la ligne 2006 — 2046, les repères cliquables de chaque œuvre, les raccourcis par décennie et la navigation au clavier (Flèche Gauche / Droite).

6. Data Schemas (src/lib/types.ts)

{
  "id": "fusion-2038",
  "title": "Réacteur à confinement magnétique compact",
  "year": 2038,
  "room": "climat",
  "inventor": "Consortium ITER-Sud & Collectif OpenPlasma",
  "summary": "Première centrale à fusion modulaire alimentant une métropole entière sans déchets à vie longue.",
  "story": "En 2038, après trente ans de recherche internationale...",
  "image": "/media/fusion-2038.webp",
  "imageAlt": "Maquette lumineuse d'un tokamak compact sur socle blanc dans une galerie sombre",
  "orbitFrames": "/media/frames/fusion-2038/",
  "orbitFrameCount": 24,
  "video": "/media/fusion-2038.mp4",
  "captions": "/media/fusion-2038.vtt",
  "audio": "/audio/fusion-2038.mp3",
  "model3d": "/models/fusion-2038.glb",
  "tags": ["énergie", "fusion", "climat", "2038"],
  "real": false,
  "hallSlot": "climat-2"
}

7. Scripts d'Optimisation, Extraction & Voix IA (scripts/)

7.1 Extraction des frames depuis les vidéos Dreamina & conversion WebP (scripts/media.sh)

# 1. Frame principale PNG → WebP 1600px (< 300 Ko)

npx sharp-cli -i raw-frame.png -o public/media/$id.webp resize 1600

# 2. Vidéo orbitale Dreamina → 24 frames WebP assemblables en 3D (< 40 Ko/frame)

mkdir -p public/media/frames/$id
ffmpeg -i raw-orbit.mp4 -vf "fps=6,scale=960:-2" -c:v libwebp -quality 78 public/media/frames/$id/frame_%03d.webp

# 3. Assemblage / compression vidéo composée → MP4 H.264 (< 3 Mo) + poster

ffmpeg -i raw-composed.mp4 -vf scale=1280:-2 -c:v libx264 -crf 28 -preset veryfast -an public/media/$id.mp4
ffmpeg -i public/media/$id.mp4 -frames:v 1 -q:v 3 public/media/$id-poster.jpg

7.2 Génération des voix off via Google AI Studio (scripts/tts.ts)

Le responsable contenu place sa clé Google AI Studio dans .env (GEMINI_API_KEY=...) et exécute npx tsx --env-file=.env scripts/tts.ts pour générer des narrations muséales expressives en français dans public/audio/<id></id>.mp3 :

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

(Fallback automatique : en cas d'absence de quota ou hors-ligne, edge-tts --voice fr-FR-DeniseNeural ou la Web Speech API du navigateur prennent le relais.)

7.3 Optimisation du Hall 3D (scripts/optimize-hall.sh)

npx @gltf-transform/cli optimize hall-raw.glb public/models/hall.glb   --compress meshopt --texture-compress webp --texture-size 1024

8. Accessibility & Quality Checklist

[ ] Clavier intégral : Toutes les cartes, contrôles de rotation 3D (images multi-frames & relief), arrêts de frise et portails sont accessibles via Tab + Entrée + flèches avec :focus-visible très contrasté.

[ ] Gestion du focus & titres : useRouteFocus place le focus sur le 

 et met à jour document.title à chaque navigation.

[ ] Mouvement réduit (prefers-reduced-motion) : Désactive le tunnel galactique (WarpPortal), le glitch des souvenirs effacés, le tilt continu et le vol de caméra 3D.

[ ] Alternatives textuelles & audio : alt descriptif sur 100 % des frames, .vtt sur 100 % des vidéos, doublage .mp3 (Google AI Studio) / Web Speech sur 100 % des récits.

[ ] Bascule 2D permanente : Bouton "Vue 2D accessible" toujours visible sur /frise et /hall-3d.

[ ] Scores cibles : Lighthouse Accessibilité ≥ 95, Performance ≥ 85, hall.glb < 8 Mo.

9. Team Split & V2 Upgrade Schedule (19:50 → 08:01)

9.1 Répartition des rôles

Rôle

Périmètre V2

Livrables clés

Dev A (Lead & Core UX)

Refonte Layout, VisitedContext, TransitionContext (WarpPortal), Exhibit.tsx, src/defis/index.ts

Direction artistique Observatoire Temporel, traversées galactiques entre univers, déploiement Vercel

Dev B (Timeline & Univers)

Rooms.tsx, Room.tsx, Timeline.tsx + Timeline3D.tsx, ExhibitCard3D, src/lib/* + tests Vitest

Constellation des 5 univers, frise spatio-temporelle 3D 2006–2046 + Chrono-Scrubber, recherche

Dev C (3D Multi-Frames & Gallery)

HolographicImage3D.tsx, Hall3D.tsx, TempExpo.tsx, A11yToolbar.tsx

Visionneuse 3D multi-frames (vidéo→frames→3D) + relief WebGL, hall 3D .glb, barre d'accessibilité

3D Artist

Blender MCP hall (hall.glb) + 2–3 objets héros .glb (reconstruits depuis frames multi-vues) + compression gltf-transform

Export optimisé < 8 Mo avec slots nommés (climat-1, etc.)

Content & Media Lead

Dreamina (images & vidéos orbitales), extraction frames (scripts/media.sh), 15–20 JSON src/data/exhibits/*.json, .vtt, voix off via clé Google AI Studio (.env)

Frames d'œuvres, séquences orbitales 3D, vidéo d'intro composée, récits FR et narrations .mp3

9.2 Jalons de la nuit

19:50 – 20:45 | Migration V1 → V2 & Design System : Appliquer le thème Observatoire Temporel (obsidienne, verre dépoli, typographies), découper les données en src/data/exhibits/*.json, installer VisitedContext, TransitionContext (WarpPortal) et src/defis/index.ts.

20:45 – 22:45 | Portails Galactiques, Images 3D Multi-Frames & Frise Spatio-Temporelle : Implémenter ExhibitCard3D, HolographicImage3D (assemblage 3D des frames extraites + relief WebGL) et Timeline3D (CatmullRomCurve3 + Chrono-Scrubber) ; extraire les premières séquences Dreamina.

22:45 | ✅ Checkpoint 1 : V2 déployée sur Vercel avec traversées galactiques, images 3D interactives multi-angles, frise 3D et restauration de mémoire.

22:45 – 01:30 | Hall 3D Complet, Compositions Vidéo & Voix Off Google AI Studio : Connecter hall.glb sur /hall-3d, finaliser les extractions de frames et compositions vidéo Dreamina (intro + salles), générer les .mp3 avec la clé Google AI Studio dans .env et compléter les 15–20 œuvres.

01:30 | ✅ Checkpoint 2 : Hall 3D et frise 3D connectés à l'ensemble des œuvres, séquences 3D et narrations audio.

01:30 – 03:15 | Finitions, Accessibilité & Intégration Défis : Barre A11y (contraste, dyslexie, prefers-reduced-motion), branchement des défis amis via src/defis/index.ts, tests unitaires src/lib/*, responsive mobile (360px+).

03:15 | 🧊 Feature Freeze : Aucune nouvelle fonctionnalité ; uniquement corrections de bugs, performance et accessibilité.

03:15 – 06:30 | Audits & Optimisation : Audits Lighthouse (Accessibilité ≥ 95), vérification clavier/lecteur d'écran, compression finale des frames et vidéos.

06:30 – 07:30 | Finalisation & Gel Production : Vérification des liens profonds sur Vercel, mise à jour du README.md et de /a-propos, gel des déploiements à 07:30 avant la clôture à 08:01.
