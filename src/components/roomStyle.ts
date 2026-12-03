import type { CSSProperties } from "react";

/** Room colour as a CSS variable, so high-contrast mode can override it. */
export const roomVar = (roomId: string) => `var(--color-${roomId})`;

export const roomStyle = (roomId: string) => ({ "--room": roomVar(roomId) }) as CSSProperties;
