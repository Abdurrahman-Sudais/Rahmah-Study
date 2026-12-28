/** The colour themes in Settings. Values match app/palettes.css. */
export const PALETTES = [
  { id: 'green', label: 'Green', primary: '#0f7a4a', accent: '#e8a0b4' },
  { id: 'navy', label: 'Navy', primary: '#1e3a8a', accent: '#e8971f' },
  { id: 'purple', label: 'Purple', primary: '#6b2fa3', accent: '#e0a33a' },
  { id: 'ocean', label: 'Ocean', primary: '#0b6e79', accent: '#f08a6c' },
  { id: 'berry', label: 'Berry', primary: '#b0285e', accent: '#f2a65a' },
  { id: 'charcoal', label: 'Charcoal', primary: '#2f3a45', accent: '#e2683c' },
] as const

export type PaletteId = (typeof PALETTES)[number]['id']
export const PALETTE_COOKIE = 'rpr-palette'

export const isPalette = (v: unknown): v is PaletteId => PALETTES.some((p) => p.id === v)
