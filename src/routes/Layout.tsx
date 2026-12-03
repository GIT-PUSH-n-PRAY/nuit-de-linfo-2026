import { lazy, Suspense } from "react";
import { Link, Outlet, ScrollRestoration } from "react-router";
import { FloatingHud } from "../components/FloatingHud";
import { useCosmos } from "../hooks/useCosmos";
import { hasWebGL, useView2D } from "../hooks/useReducedMotion";
import { useRouteFocus } from "../hooks/useRouteFocus";
import { useStage } from "../hooks/useStage";

// three.js stays out of the first download: the sky fades in once its chunk has arrived
const CosmosCanvas = lazy(() => import("../components/three/CosmosCanvas"));

/** A flash of the destination's colour at the peak of a warp jump hides the page swap. */
function WarpFlash() {
  const { warp } = useCosmos();
  if (!warp) return null;
  return (
    <div
      key={warp.id}
      aria-hidden="true"
      className="warp-flash pointer-events-none fixed inset-0 z-[90]"
      style={{ background: `radial-gradient(circle at 50% 50%, #ffffff 0%, ${warp.color} 30%, transparent 72%)` }}
    />
  );
}

export function Layout() {
  useRouteFocus();
  const { stage, roomId, nebula, covered } = useStage();
  const view2d = useView2D();
  const cosmosOn = !view2d && hasWebGL();

  return (
    <div className="relative flex min-h-dvh flex-col">
      <a
        href="#contenu"
        className="sr-only-focusable fixed left-3 top-3 z-[100] rounded-full bg-accent px-4 py-2 font-bold text-on-accent"
      >
        Aller au contenu
      </a>

      {cosmosOn && (
        <Suspense fallback={null}>
          <CosmosCanvas stage={stage} roomId={roomId} nebula={nebula} covered={covered} />
        </Suspense>
      )}
      <WarpFlash />
      <FloatingHud />

      {/* on the constellation, empty space lets clicks through to the worlds behind */}
      <main id="contenu" className={`relative z-10 flex-1 ${stage === "constellation" ? "pointer-events-none" : ""}`}>
        <Outlet />
      </main>

      {!covered && (
        <footer className="relative z-10 px-4 pb-6 pt-10 text-sm text-muted">
          <div className="mx-auto flex max-w-7xl flex-col gap-2 border-t border-line pt-5 md:flex-row md:justify-between">
            <p>Un musée imaginé pendant la Nuit de l'Info 2026, la 20ᵉ édition.</p>
            <p>
              <Link to="/a-propos" className="underline hover:text-ink">Accessibilité et crédits</Link>
            </p>
          </div>
        </footer>
      )}
      {/* key by path: a fresh page load must not inherit another page's saved position */}
      <ScrollRestoration getKey={(loc) => loc.pathname + loc.search} />
    </div>
  );
}
