export function limitarPagina(indice: number, total: number) {
  'worklet';
  return Math.max(0, Math.min(total - 1, indice));
}

export function paginaDesdeDesplazamiento(desplazamiento: number, ancho: number, total: number) {
  'worklet';
  return limitarPagina(Math.round(desplazamiento / Math.max(ancho, 1)), total);
}

export function paginaDesdeParametro(paso: string | undefined, total: number) {
  const numero = Number(paso);
  return Number.isSafeInteger(numero) ? limitarPagina(numero - 1, total) : 0;
}
