export function formatearPrecio(centavos: number) {
  return `$${(centavos / 100).toFixed(2)}`;
}
