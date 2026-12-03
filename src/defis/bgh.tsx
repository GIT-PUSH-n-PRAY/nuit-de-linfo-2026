import type { ReactNode } from "react";
import { NavLink, type RouteObject } from "react-router";
import type { Exhibit } from "../lib/types";
import { DataDetectivePanel } from "../features/bgh/components/DataDetectivePanel";
import { useAuditState } from "../features/bgh/decisionStore";

export function DefiNavSlot(): ReactNode {
  const { history } = useAuditState();
  return (
    <li>
      <NavLink
        to="/data-detective"
        viewTransition
        className={({ isActive }) =>
          `block whitespace-nowrap rounded-full px-3 py-2 text-sm font-semibold transition-colors ${
            isActive
              ? "bg-ink/10 text-ink shadow-[inset_0_0_0_1px_var(--color-line)]"
              : "text-muted hover:text-ink"
          }`
        }
      >
        Data Detective{history.length > 0 ? ` (${history.length})` : ""}
      </NavLink>
    </li>
  );
}

export function DefiExhibitSlot({ exhibit }: { exhibit: Exhibit }): ReactNode {
  return <DataDetectivePanel exhibit={exhibit} headingLevel={3} />;
}

export const defiRoutes: RouteObject[] = [];
