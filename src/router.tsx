import { redirect, type RouteObject } from "react-router";
import { VisitedProvider } from "./hooks/VisitedProvider";
import type { Stage } from "./hooks/useStage";
import { defiRoutes } from "./defis";
import { Layout } from "./routes/Layout";
import { Entrance } from "./routes/Entrance";
import { NotFound } from "./routes/NotFound";
import { hasWebGL } from "./hooks/useReducedMotion";
import { CrashPage } from "./routes/CrashPage";

/**
 * Each page's code downloads when it is first opened (and in idle time before that, see
 * prefetchRoutes), so the entrance loads only what it shows.
 */
const page = <K extends string>(load: () => Promise<Record<K, React.ComponentType>>, name: K) => async () => ({ Component: (await load())[name] });

/**
 * The 3D museum is three chunks deep (page → experience → scene) and its assets are only known to
 * the last: fetch the three chunks and the assets together, not one after the other.
 */
function openMuseum() {
  void import("./components/MuseumExperience");
  if (hasWebGL() && !document.documentElement.classList.contains("view-2d")) {
    void import("./components/three/museum/preload").then((m) => m.preloadMuseum());
    void import("./components/three/museum/GalleryScene");
  }
}

const ROUTES = {
  rooms: () => import("./routes/Rooms"),
  room: () => import("./routes/Room"),
  exhibit: () => import("./routes/Exhibit"),
  timeline: () => import("./routes/Timeline"),
  tours: () => import("./routes/Tours"),
  tour: () => import("./routes/Tour"),
  search: () => import("./routes/Search"),
  tempExpo: () => import("./routes/TempExpo"),
  about: () => import("./routes/About"),
  hall: () => import("./routes/Hall3D"),
};

/** In idle time after the first page, download the other pages' code (not their assets). */
export function prefetchRoutes() {
  const c = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection;
  if (c?.saveData) return;
  const idle = window.requestIdleCallback ?? ((f: () => void) => window.setTimeout(f, 1500));
  idle(() => {
    for (const load of Object.values(ROUTES)) void load();
    void import("./components/MuseumExperience");
  });
}

/** Which scene the cosmos shows behind each page (see useStage). */
const stage = (s: Stage) => ({ stage: s });

/**
 * The route table. main.tsx makes the browser router from it, tests a memory router: importing it
 * starts nothing (a router made here would load the page at the current URL on import).
 */
export const routes: RouteObject[] = [
  {
    path: "/",
    element: (
      <VisitedProvider>
        <Layout />
      </VisitedProvider>
    ),
    errorElement: <CrashPage />,
    // shown when a visitor lands directly on a page whose code is still downloading
    hydrateFallbackElement: (
      <p className="grid min-h-dvh place-items-center font-mono text-sm text-muted" role="status">
        Ouverture du musée…
      </p>
    ),
    children: [
      // the visit starts in the 3D hall
      { index: true, lazy: () => (openMuseum(), ROUTES.hall()), handle: stage("hall") },
      { path: "portail", element: <Entrance />, handle: stage("portal") },
      { path: "salles", lazy: page(ROUTES.rooms, "Rooms"), handle: stage("constellation") },
      { path: "salle/:roomId", lazy: () => (openMuseum(), page(ROUTES.room, "Room")()), handle: stage("room") },
      { path: "expo/:exhibitId", lazy: page(ROUTES.exhibit, "Exhibit"), handle: stage("exhibit") },
      { path: "frise", lazy: page(ROUTES.timeline, "Timeline"), handle: stage("timeline") },
      { path: "visites", lazy: page(ROUTES.tours, "Tours") },
      { path: "visite/:tourId", lazy: page(ROUTES.tour, "Tour"), handle: stage("exhibit") },
      { path: "recherche", lazy: page(ROUTES.search, "Search") },
      // the hall's former address: old links and bookmarks land on "/", query string (?probe…) kept
      { path: "hall-3d", loader: ({ request }) => redirect("/" + new URL(request.url).search) },
      { path: "expo-temporaire", lazy: page(ROUTES.tempExpo, "TempExpo") },
      { path: "a-propos", lazy: page(ROUTES.about, "About") },
      ...defiRoutes,
      { path: "*", element: <NotFound /> },
    ],
  },
];
