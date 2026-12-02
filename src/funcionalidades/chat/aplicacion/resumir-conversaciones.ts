import type { ConsultaCatalogo } from '@/funcionalidades/catalogo/aplicacion/repositorio-catalogo';
import type { Producto } from '@/funcionalidades/catalogo/dominio/producto';
import { nombreVisible } from '@/funcionalidades/perfil/dominio/perfil';

import type { Conversacion, Mensaje } from '../dominio/conversacion';
import type { LecturasConversacion, RepositorioConversaciones, RepositorioLecturas, RepositorioMensajes } from './repositorio-chat';

export type ResumenConversacion = Readonly<{
  conversacion: Conversacion;
  // Puede faltar si el producto se eliminó; el historial se conserva igualmente.
  producto: Producto | null;
  contraparte: Readonly<{ id: string; nombre: string }>;
  ultimoMensaje: Mensaje | null;
  noLeidos: number;
  lecturas: LecturasConversacion;
}>;

type Dependencias = Readonly<{
  conversaciones: Pick<RepositorioConversaciones, 'listarConversaciones'>;
  mensajes: Pick<RepositorioMensajes, 'listarMensajes'>;
  lecturas: Pick<RepositorioLecturas, 'listarLecturas'>;
  // Catálogo completo: las conversaciones conservan el producto aunque se despublique.
  catalogo: ConsultaCatalogo;
  nombreDe: (usuarioId: string) => Promise<string>;
}>;

export function contarNoLeidos(mensajes: readonly Mensaje[], participanteId: string, leidoHasta: string | undefined) {
  return mensajes.filter(({ autorId, creadoEn }) => autorId !== participanteId && (!leidoHasta || creadoEn > leidoHasta)).length;
}

export function crearResumenConversaciones({ conversaciones, mensajes, lecturas, catalogo, nombreDe }: Dependencias) {
  async function resumir(conversacion: Conversacion, participanteId: string, productos: readonly Producto[]): Promise<ResumenConversacion> {
    const [historial, leidas] = await Promise.all([
      mensajes.listarMensajes(conversacion.id, participanteId),
      lecturas.listarLecturas(conversacion.id, participanteId),
    ]);
    const rol = conversacion.clienteId === participanteId ? 'vendedor' : 'cliente';
    const contraparteId = rol === 'vendedor' ? conversacion.vendedorId : conversacion.clienteId;
    const nombre = await nombreDe(contraparteId).catch(() => '');
    const ordenados = [...historial].sort((a, b) => a.creadoEn.localeCompare(b.creadoEn));
    return {
      conversacion,
      producto: productos.find(({ id }) => id === conversacion.productoId) ?? null,
      contraparte: { id: contraparteId, nombre: nombreVisible(nombre, rol) },
      ultimoMensaje: ordenados.at(-1) ?? null,
      noLeidos: contarNoLeidos(ordenados, participanteId, leidas[participanteId]),
      lecturas: leidas,
    };
  }

  return {
    // Más recientes primero; las conversaciones sin mensajes van al final.
    async listar(participanteId: string) {
      const [lista, productos] = await Promise.all([conversaciones.listarConversaciones(participanteId), catalogo.listar()]);
      const resumenes = await Promise.all(lista.map((conversacion) => resumir(conversacion, participanteId, productos)));
      return resumenes.sort((a, b) => (b.ultimoMensaje?.creadoEn ?? '').localeCompare(a.ultimoMensaje?.creadoEn ?? ''));
    },
    async obtener(conversacionId: string, participanteId: string) {
      const [lista, productos] = await Promise.all([conversaciones.listarConversaciones(participanteId), catalogo.listar()]);
      const conversacion = lista.find(({ id }) => id === conversacionId);
      if (!conversacion) throw new Error('Conversación no disponible.');
      return resumir(conversacion, participanteId, productos);
    },
  };
}
