/** The colour themes in Settings. Values match app/palettes.css. */
export const PALETTES = [
  { id: 'green', label: 'Green', primary: '#0f7a4a', accent: '#e8a0b4' },
  { id: 'navy', label: 'Navy', primary: '#1e3a8a', accent: '#e8971f' },
] as const

export type PaletteId = (typeof PALETTES)[number]['id']
export const PALETTE_COOKIE = 'rpr-palette'

export const isPalette = (v: unknown): v is PaletteId => PALETTES.some((p) => p.id === v)
