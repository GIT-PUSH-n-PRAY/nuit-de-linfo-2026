/**
 * Partner challenges (défis) plug in here, so nobody needs to edit core pages.
 *
 * - DefiNavSlot      rendered inside the main navigation (Layout.tsx)
 * - DefiExhibitSlot  rendered at the bottom of every exhibit page (ExhibitDetail.tsx)
 * - defiRoutes       spread into the router, before the 404 route (router.tsx)
 *
 * Read or trigger memory restoration with `useVisited()` from "../hooks/useVisited".
 * Extra keys you add to exhibit JSON files are kept by the loader (loose schema).
 *
 * Défi CGI, "All in sur l'expérience utilisateur": MNÉMO, le Casino du Temps (src/features/mnemo).
 */
export { DefiExhibitSlot, DefiNavSlot } from "./cgi";
export { defiRoutes } from "./routes";
