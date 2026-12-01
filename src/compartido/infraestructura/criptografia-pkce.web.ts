export function prepararCriptografiaPkce() {
  if (typeof window !== 'undefined' && (!globalThis.crypto?.subtle?.digest || !globalThis.crypto.getRandomValues)) {
    throw new Error('Usa HTTPS o localhost para autenticarte en la versión web.');
  }
}
