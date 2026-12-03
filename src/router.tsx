import { createBrowserRouter, type RouteObject } from "react-router";
import { VisitedProvider } from "./hooks/VisitedProvider";
import type { Stage } from "./hooks/useStage";
import { defiRoutes } from "./defis";
import { Layout } from "./routes/Layout";
import { Entrance } from "./routes/Entrance";
import { Rooms } from "./routes/Rooms";
import { Room } from "./routes/Room";
import { Exhibit } from "./routes/Exhibit";
import { Timeline } from "./routes/Timeline";
import { Tours } from "./routes/Tours";
import { Tour } from "./routes/Tour";
import { Search } from "./routes/Search";
import { TempExpo } from "./routes/TempExpo";
import { About } from "./routes/About";
import { NotFound } from "./routes/NotFound";
import { CrashPage } from "./routes/CrashPage";

/** Which scene the cosmos shows behind each page (see useStage). */
const stage = (s: Stage) => ({ stage: s });

/** The route table, shared by the browser router and the tests' memory router. */
export const routes: RouteObject[] = [
  {
    path: "/",
    element: (
      <VisitedProvider>
        <Layout />
      </VisitedProvider>
    ),
    errorElement: <CrashPage />,
    // shown when a visitor lands directly on the lazy /hall-3d route while its code downloads
    hydrateFallbackElement: (
      <p className="grid min-h-dvh place-items-center font-mono text-sm text-muted" role="status">
        Ouverture de l'observatoire…
      </p>
    ),
    children: [
      { index: true, element: <Entrance />, handle: stage("portal") },
      { path: "salles", element: <Rooms />, handle: stage("constellation") },
      { path: "salle/:roomId", element: <Room />, handle: stage("room") },
      { path: "expo/:exhibitId", element: <Exhibit />, handle: stage("exhibit") },
      { path: "frise", element: <Timeline />, handle: stage("timeline") },
      { path: "visites", element: <Tours /> },
      { path: "visite/:tourId", element: <Tour />, handle: stage("exhibit") },
      { path: "recherche", element: <Search /> },
      { path: "hall-3d", lazy: () => import("./routes/Hall3D"), handle: stage("hall") },
      { path: "expo-temporaire", element: <TempExpo /> },
      { path: "a-propos", element: <About /> },
      ...defiRoutes,
      { path: "*", element: <NotFound /> },
    ],
  },
];

export const router = createBrowserRouter(routes);
