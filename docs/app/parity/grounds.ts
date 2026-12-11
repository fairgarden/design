import type { FieldPreset, PageGroundPreset } from '@fairgarden/design/foundations/ground'

/** Every page ground, the night band and every field, for the cases that run on each. */
export const grounds: { id: string; ground?: PageGroundPreset | 'night'; field?: FieldPreset }[] = [
  ...(['paper', 'white', 'tide', 'meadow', 'pollen', 'apricot', 'rose', 'heather', 'night'] as const).map((ground) => ({ id: ground, ground })),
  ...(['forest', 'leaf', 'amber', 'clay', 'pink', 'royal', 'brick'] as const).map((field) => ({ id: field, field })),
]
