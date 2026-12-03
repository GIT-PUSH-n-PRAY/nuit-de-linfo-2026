import { createBrowserRouter } from "react-router";
import { VisitedProvider } from "./hooks/VisitedProvider";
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

export const router = createBrowserRouter([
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
      <p className="grid min-h-dvh place-items-center bg-nuit text-lg font-semibold text-cartel" role="status">
        Ouverture du musée…
      </p>
    ),
    children: [
      { index: true, element: <Entrance /> },
      { path: "salles", element: <Rooms /> },
      { path: "salle/:roomId", element: <Room /> },
      { path: "expo/:exhibitId", element: <Exhibit /> },
      { path: "frise", element: <Timeline /> },
      { path: "visites", element: <Tours /> },
      { path: "visite/:tourId", element: <Tour /> },
      { path: "recherche", element: <Search /> },
      { path: "hall-3d", lazy: () => import("./routes/Hall3D") },
      { path: "expo-temporaire", element: <TempExpo /> },
      { path: "a-propos", element: <About /> },
      ...defiRoutes,
      { path: "*", element: <NotFound /> },
    ],
  },
]);
