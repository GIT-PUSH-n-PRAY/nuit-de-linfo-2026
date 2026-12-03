/**
 * Partner challenges (défis) plug in here, so nobody needs to edit core pages.
 *
 * - DefiNavSlot      rendered inside the main navigation (Layout.tsx)
 * - DefiExhibitSlot  rendered at the bottom of every exhibit page (ExhibitDetail.tsx)
 * - defiRoutes       spread into the router, before the 404 route (router.tsx)
 *
 * Défi BGH Experts & Conseils — Data Detective : peut-on faire confiance à ce résultat ?
 */
export { DefiExhibitSlot, DefiNavSlot } from "./bgh";
export { defiRoutes } from "./routes";
