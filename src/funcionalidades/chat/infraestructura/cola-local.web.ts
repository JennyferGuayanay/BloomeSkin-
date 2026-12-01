import type { PendienteChat, PersistenciaColaChat } from '../aplicacion/cola-chat';

export function crearPersistenciaCola(): PersistenciaColaChat {
  let apertura: Promise<IDBDatabase> | undefined;

  function base() {
    return apertura ??= new Promise<IDBDatabase>((resolver, rechazar) => {
      const solicitud = indexedDB.open('bloome-chat', 1);
      solicitud.onupgradeneeded = () => solicitud.result.createObjectStore('pendientes');
      solicitud.onsuccess = () => resolver(solicitud.result);
      solicitud.onerror = () => rechazar(solicitud.error);
    }).catch((causa) => { apertura = undefined; throw causa; });
  }

  async function ejecutar<T>(modo: IDBTransactionMode, operar: (almacen: IDBObjectStore) => IDBRequest<T>) {
    const conexion = await base();
    return new Promise<T>((resolver, rechazar) => {
      const transaccion = conexion.transaction('pendientes', modo);
      const solicitud = operar(transaccion.objectStore('pendientes'));
      transaccion.oncomplete = () => resolver(solicitud.result);
      transaccion.onabort = () => rechazar(transaccion.error);
      transaccion.onerror = () => rechazar(transaccion.error);
    });
  }

  return {
    listar(autorId) {
      return ejecutar<PendienteChat[]>('readonly', (almacen) =>
        almacen.getAll(IDBKeyRange.bound([autorId, ''], [autorId, '\uffff'])));
    },
    async guardar(pendiente) {
      await ejecutar('readwrite', (almacen) => almacen.put(pendiente, [pendiente.mensaje.autorId, pendiente.mensaje.id]));
    },
    async quitar(autorId, id) {
      await ejecutar('readwrite', (almacen) => almacen.delete([autorId, id]));
    },
    async conservarImagen(imagen) {
      const respuesta = await fetch(imagen.uri);
      if (!respuesta.ok) throw new Error('La imagen local ya no está disponible.');
      const blob = await respuesta.blob();
      if (blob.size > 8 * 1024 * 1024) throw new Error('La imagen supera 8 MB.');
      const uri = await new Promise<string>((resolver, rechazar) => {
        const lector = new FileReader();
        lector.onload = () => resolver(String(lector.result));
        lector.onerror = () => rechazar(lector.error);
        lector.readAsDataURL(blob);
      });
      return { ...imagen, uri, mime: imagen.mime ?? blob.type };
    },
    async borrarImagen() {
      // La imagen web reside en la misma entrada de IndexedDB.
    },
  };
}
