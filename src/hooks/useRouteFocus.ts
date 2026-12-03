import { useEffect, useRef } from "react";
import { useLocation } from "react-router";

const SITE = "Le Musée du Futur";

/**
 * On every client-side navigation: move focus to the page's <h1> and update document.title,
 * so screen-reader users hear the new page instead of staying on the link they clicked.
 */
export function useRouteFocus() {
  const { pathname, search } = useLocation();
  // a tour step (?etape=) is a new page; a search query (?q=) is not, or typing would lose focus
  const page = pathname + (new URLSearchParams(search).get("etape") ?? "");
  const first = useRef(true);

  useEffect(() => {
    // wait one frame so the new page (and lazy routes) have rendered their <h1>
    const raf = requestAnimationFrame(() => {
      const h1 = document.querySelector<HTMLHeadingElement>("main h1");
      // title from the heading's text, without decorative (aria-hidden) parts like emoji
      const copy = h1?.cloneNode(true) as HTMLElement | undefined;
      copy?.querySelectorAll("[aria-hidden='true']").forEach((n) => n.remove());
      const text = copy?.textContent?.trim();
      document.title = text && text !== SITE ? `${text} – ${SITE}` : SITE;
      if (first.current) {
        first.current = false;
        return;
      }
      if (h1) {
        h1.tabIndex = -1;
        h1.focus({ preventScroll: true });
      }
    });
    return () => cancelAnimationFrame(raf);
  }, [page]);
}
