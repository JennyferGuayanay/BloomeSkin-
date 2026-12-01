import { Directory, File, Paths } from 'expo-file-system';
import { openDatabaseAsync } from 'expo-sqlite';

import type { PendienteChat, PersistenciaColaChat } from '../aplicacion/cola-chat';

export function crearPersistenciaCola(): PersistenciaColaChat {
  let apertura: ReturnType<typeof abrir> | undefined;
  async function abrir() {
    const base = await openDatabaseAsync('bloome-chat.db');
    try {
      await base.execAsync(`PRAGMA journal_mode = WAL;
        CREATE TABLE IF NOT EXISTS pendientes (
          autor TEXT NOT NULL, id TEXT NOT NULL, datos TEXT NOT NULL, PRIMARY KEY(autor,id)
        );`);
      return base;
    } catch (error) {
      await base.closeAsync();
      throw error;
    }
  }
  function base() {
    return apertura ??= abrir().catch((causa) => { apertura = undefined; throw causa; });
  }

  return {
    async listar(autorId) {
      const filas = await (await base()).getAllAsync<{ datos: string }>('SELECT datos FROM pendientes WHERE autor=? ORDER BY rowid', autorId);
      return filas.map(({ datos }) => JSON.parse(datos) as PendienteChat);
    },
    async guardar(pendiente) {
      await (await base()).runAsync(`INSERT INTO pendientes VALUES(?,?,?)
        ON CONFLICT(autor,id) DO UPDATE SET datos=excluded.datos`,
      pendiente.mensaje.autorId, pendiente.mensaje.id, JSON.stringify(pendiente));
    },
    async quitar(autorId, id) {
      await (await base()).runAsync('DELETE FROM pendientes WHERE autor=? AND id=?', autorId, id);
    },
    async conservarImagen(imagen, id) {
      const origen = new File(imagen.uri);
      if (origen.size > 8 * 1024 * 1024) throw new Error('La imagen supera 8 MB.');
      const carpeta = new Directory(Paths.document, 'adjuntos-pendientes');
      carpeta.create({ idempotent: true, intermediates: true });
      const extension = /^\.[a-z0-9]{1,8}$/i.test(origen.extension) ? origen.extension : '';
      const copia = new File(carpeta, `${id}${extension}`);
      if (!copia.exists) origen.copy(copia);
      return { ...imagen, uri: copia.uri, mime: imagen.mime ?? origen.type };
    },
    async borrarImagen(imagen) {
      const archivo = new File(imagen.uri);
      if (archivo.exists) archivo.delete();
    },
  };
}
