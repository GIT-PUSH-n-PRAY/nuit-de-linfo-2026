// The one troika-three-text function the museum calls directly (drei's <Text> wraps the rest).
declare module "troika-three-text" {
  export function preloadFont(options: { font: string; characters?: string | string[]; sdfGlyphSize?: number }, callback: () => void): void;
}
