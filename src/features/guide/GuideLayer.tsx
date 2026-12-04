// The guided tour inside the museum's canvas: the kiosk and Nova waiting beside it (clicking either
// starts the tour), then the tour's Nova, which leads the visitor (mounted only while a tour is on).
import { lazy, Suspense } from "react";
import type { InspectMode, Nav } from "../../components/three/museum/nav";
import { Ready } from "../../components/three/museum/Prepared";
import { GuideKiosk } from "./GuideKiosk";
import NovaWaiting from "./NovaWaiting";
import { useGuideSelect, type Guide } from "./store";
import type { Stop } from "./tour";

const GuideRobot = lazy(() => import("./GuideRobot"));

export interface GuideLayerProps {
  nav: Nav;
  guide: Guide;
  stops: Stop[];
  onSelect: (id: string, mode: InspectMode) => void;
}

export default function GuideLayer({ nav, guide, stops, onSelect }: GuideLayerProps) {
  const on = useGuideSelect(guide, (s) => s.status !== "off");
  return (
    <>
      <GuideKiosk nav={nav} onSelect={onSelect} />
      <Ready>
        <NovaWaiting nav={nav} guide={guide} onSelect={onSelect} />
      </Ready>
      {on && (
        <Suspense fallback={null}>
          <GuideRobot nav={nav} guide={guide} stops={stops} />
        </Suspense>
      )}
    </>
  );
}
