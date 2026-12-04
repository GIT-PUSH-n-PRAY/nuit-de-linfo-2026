import { createElement, Fragment, type ReactNode } from "react";
import type { Exhibit } from "../lib/types";
import { DefiExhibitSlot as CgiExhibitSlot, DefiNavSlot as CgiNavSlot } from "./cgi";
import { DefiExhibitSlot as BghExhibitSlot, DefiNavSlot as BghNavSlot } from "./bgh";
import { defiRoutes as cgiRoutes } from "./routes";
import { bghRoutes } from "./bghRoutes";
import { greenskillRoutes } from "./greenskillRoutes";

/**
 * Partner challenges (défis) plug in here, so nobody needs to edit core pages.
 *
 * - DefiNavSlot      rendered inside the main navigation (Layout.tsx)
 * - DefiExhibitSlot  rendered at the bottom of every exhibit page (ExhibitDetail.tsx)
 * - defiRoutes       spread into the router, before the 404 route (router.tsx)
 *
 * Défi CGI, "All in sur l'expérience utilisateur": MNÉMO, le Casino du Temps (src/features/mnemo).
 * Défi BGH Experts & Conseils — Data Detective : peut-on faire confiance à ce résultat ?
 * Défi Salvia Développement « GreenSkill » : la skill d'éco-conception (.claude/skills/greenskill-analyser), présentée sur /defi-greenskill (lien depuis « À propos », la barre de navigation est pleine).
 */

export function DefiNavSlot(): ReactNode {
  return createElement(Fragment, null, createElement(CgiNavSlot), createElement(BghNavSlot));
}

export function DefiExhibitSlot({ exhibit }: { exhibit: Exhibit }): ReactNode {
  return createElement(
    Fragment,
    null,
    createElement(CgiExhibitSlot, { exhibit }),
    createElement(BghExhibitSlot, { exhibit }),
  );
}

export const defiRoutes = [...cgiRoutes, ...bghRoutes, ...greenskillRoutes];
