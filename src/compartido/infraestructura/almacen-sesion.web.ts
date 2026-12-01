// Solo se conserva el verificador PKCE en el navegador. Los tokens viven en memoria.
const memoria = new Map<string, string>();

export const almacenSesion = {
  getItem(clave: string) {
    if (!clave.endsWith('-code-verifier') || typeof window === 'undefined') return memoria.get(clave) ?? null;
    return window.localStorage.getItem(clave);
  },
  setItem(clave: string, valor: string) {
    if (!clave.endsWith('-code-verifier') || typeof window === 'undefined') memoria.set(clave, valor);
    else window.localStorage.setItem(clave, valor);
  },
  removeItem(clave: string) {
    memoria.delete(clave);
    if (clave.endsWith('-code-verifier') && typeof window !== 'undefined') window.localStorage.removeItem(clave);
  },
};
