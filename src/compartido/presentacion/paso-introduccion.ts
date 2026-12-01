const clave = 'bloome:paso-introduccion';

export function guardarPasoIntroduccion(paso: number) {
  try {
    if (typeof document !== 'undefined') globalThis.sessionStorage.setItem(clave, String(paso));
  } catch {
    // La navegación conserva su pila aunque el navegador bloquee el almacenamiento.
  }
}

export function consumirPasoIntroduccion() {
  try {
    if (typeof document === 'undefined') return undefined;
    const paso = globalThis.sessionStorage.getItem(clave);
    globalThis.sessionStorage.removeItem(clave);
    return paso ?? undefined;
  } catch {
    return undefined;
  }
}
