export const tiposPiel = ['seca', 'grasa', 'mixta', 'normal', 'sensible'] as const;
export type TipoPiel = (typeof tiposPiel)[number];
