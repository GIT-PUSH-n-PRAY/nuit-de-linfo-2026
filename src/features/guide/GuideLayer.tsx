// The guided tour inside the museum's canvas: the kiosk, always there, and Nova, downloaded and
// mounted only while a tour is on (so a visitor who never asks for a guide never pays for it).
import { lazy, Suspense } from "react";
import type { InspectMode, Nav } from "../../components/three/museum/nav";
import { GuideKiosk } from "./GuideKiosk";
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
      {on && (
        <Suspense fallback={null}>
          <GuideRobot nav={nav} guide={guide} stops={stops} />
        </Suspense>
      )}
    </>
  );
}
