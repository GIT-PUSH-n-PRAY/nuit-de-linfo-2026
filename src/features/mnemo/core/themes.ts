/** Theme ids and labels, zod-free so the client bundle doesn't pull zod in. */
export const THEMES = ['sante', 'energie', 'espace', 'societe', 'numerique', 'climat'] as const
export type Theme = (typeof THEMES)[number]

export const THEME_LABEL: Record<Theme, string> = {
  sante: 'Santé',
  energie: 'Énergie',
  espace: 'Espace',
  societe: 'Société',
  numerique: 'Numérique',
  climat: 'Climat',
}
