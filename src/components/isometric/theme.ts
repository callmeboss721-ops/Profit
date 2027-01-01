// Theme tokens and shared material presets for the isometric scenes.
export const ISO_COLORS = {
  navy: '#061020',
  navySoft: '#0b1c33',
  navyEdge: '#12294a',
  cyan: '#3fe0ff',
  gold: '#d4af37',
  goldLight: '#f1d98a',
} as const;

export type MaterialPreset = {
  color: string;
  metalness: number;
  roughness: number;
  emissive: string;
  emissiveIntensity: number;
};

export const ISO_MATERIALS = {
  goldMetal: { color: ISO_COLORS.gold, metalness: 0.85, roughness: 0.28, emissive: '#3a2a05', emissiveIntensity: 0.25 },
  cyanEmissive: { color: ISO_COLORS.cyan, metalness: 0.1, roughness: 0.35, emissive: ISO_COLORS.cyan, emissiveIntensity: 1.1 },
  navyBase: { color: ISO_COLORS.navySoft, metalness: 0.2, roughness: 0.7, emissive: '#000000', emissiveIntensity: 0 },
  navyEdge: { color: ISO_COLORS.navyEdge, metalness: 0.3, roughness: 0.55, emissive: '#000000', emissiveIntensity: 0 },
} as const satisfies Record<string, MaterialPreset>;
