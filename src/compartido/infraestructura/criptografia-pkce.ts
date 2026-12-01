import * as Cripto from 'expo-crypto';

// El SDK de autenticación usa Web Crypto para PKCE. Hermes puede carecer de digest.
export function prepararCriptografiaPkce() {
  if (!globalThis.crypto) Object.defineProperty(globalThis, 'crypto', { value: {}, configurable: true });
  if (!globalThis.crypto.getRandomValues) {
    Object.defineProperty(globalThis.crypto, 'getRandomValues', { value: Cripto.getRandomValues });
  }
  if (!globalThis.crypto.subtle?.digest) {
    Object.defineProperty(globalThis.crypto, 'subtle', {
      value: {
        digest(algoritmo: string | { name: string }, datos: BufferSource) {
          const nombre = typeof algoritmo === 'string' ? algoritmo : algoritmo.name;
          if (nombre !== 'SHA-256') return Promise.reject(new Error('Algoritmo no disponible.'));
          return Cripto.digest(Cripto.CryptoDigestAlgorithm.SHA256, datos);
        },
      },
    });
  }
  if (!globalThis.TextEncoder) {
    Object.defineProperty(globalThis, 'TextEncoder', {
      value: class {
        encode(texto = '') {
          const valido = texto.replace(/[\uD800-\uDBFF][\uDC00-\uDFFF]|[\uD800-\uDFFF]/g,
            (par) => par.length === 2 ? par : '\uFFFD');
          const codificado = encodeURIComponent(valido);
          const bytes: number[] = [];
          for (let i = 0; i < codificado.length; i++) {
            if (codificado[i] === '%') {
              bytes.push(Number.parseInt(codificado.slice(i + 1, i + 3), 16));
              i += 2;
            } else bytes.push(codificado.charCodeAt(i));
          }
          return Uint8Array.from(bytes);
        }
      },
    });
  }
}
