import * as Seguro from 'expo-secure-store';

const tamano = 300;
const opciones = { keychainAccessible: Seguro.WHEN_UNLOCKED_THIS_DEVICE_ONLY };
type Indice = { version: string; cantidad: number };

async function indice(clave: string): Promise<Indice | null> {
  const valor = await Seguro.getItemAsync(clave, opciones);
  return valor ? JSON.parse(valor) as Indice : null;
}

async function limpiar(clave: string, anterior: Indice | null) {
  if (!anterior) return;
  await Promise.all(Array.from({ length: anterior.cantidad }, (_, i) =>
    Seguro.deleteItemAsync(`${clave}.${anterior.version}.${i}`, opciones)));
}

export const almacenSesion = {
  async getItem(clave: string) {
    const actual = await indice(clave);
    if (!actual) return null;
    const partes = await Promise.all(Array.from({ length: actual.cantidad }, (_, i) =>
      Seguro.getItemAsync(`${clave}.${actual.version}.${i}`, opciones)));
    return partes.includes(null) ? null : partes.map((parte) => JSON.parse(parte as string) as string).join('');
  },
  async setItem(clave: string, valor: string) {
    const anterior = await indice(clave);
    const version = `${Date.now()}-${Math.random().toString(36).slice(2)}`;
    const partes = Array.from({ length: Math.ceil(valor.length / tamano) }, (_, i) => valor.slice(i * tamano, (i + 1) * tamano));
    const nuevo = { version, cantidad: partes.length };
    try {
      // El índice se publica después de guardar todos los fragmentos.
      const escrituras = await Promise.allSettled(partes.map((parte, i) => Seguro.setItemAsync(
        `${clave}.${version}.${i}`, JSON.stringify(parte), opciones)));
      const fallo = escrituras.find((operacion) => operacion.status === 'rejected');
      if (fallo?.status === 'rejected') throw fallo.reason;
      await Seguro.setItemAsync(clave, JSON.stringify(nuevo), opciones);
    } catch (error) {
      await limpiar(clave, nuevo).catch(() => {});
      throw error;
    }
    await limpiar(clave, anterior).catch(() => {});
  },
  async removeItem(clave: string) {
    const anterior = await indice(clave);
    await Seguro.deleteItemAsync(clave, opciones);
    await limpiar(clave, anterior);
  },
};
