// Typefaces of the museum. CSS uses the @fontsource packages (see index.css); WebGL text (troika)
// needs plain .woff files, copied into /public/fonts with their OFL licences.
export const FONTS = {
  /** the archives and the museum's own voice: Fraunces, a warm museum serif */
  archives: "/fonts/fraunces-600.woff",
  /** the observatory, 2027–2046: Space Grotesk */
  future: "/fonts/space-grotesk-600.woff",
  /** dates, labels, data: IBM Plex Mono */
  mono: "/fonts/ibm-plex-mono-500.woff",
} as const;
