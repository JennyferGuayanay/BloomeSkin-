import { crearCatalogoSimulado } from '@/funcionalidades/catalogo/infraestructura/catalogo-simulado';

import type { Mensaje } from '../dominio/conversacion';
import { crearChatSimulado } from '../infraestructura/chat-simulado';
import { crearTiempoRealSimulado } from '../infraestructura/tiempo-real-simulado';
import { contarNoLeidos, crearResumenConversaciones } from './resumir-conversaciones';

const cliente = 'cliente-demo';
const vendedor = 'vendedor-demo';

function mensaje(id: string, conversacionId: string, autorId: string, creadoEn: string): Mensaje {
  return { id, conversacionId, autorId, creadoEn, contenido: { tipo: 'texto', texto: id } };
}

async function preparar() {
  const chat = crearChatSimulado();
  const catalogo = crearCatalogoSimulado();
  const { lecturas } = crearTiempoRealSimulado(chat);
  const resumenes = crearResumenConversaciones({
    conversaciones: chat,
    mensajes: chat,
    lecturas,
    catalogo,
    nombreDe: async (id) => (id === vendedor ? 'Tienda demo' : ''),
  });
  return { chat, catalogo, lecturas, resumenes };
}

describe('Resumen de conversaciones', () => {
  it('ordena por último mensaje, cuenta no leídos y nombra a la contraparte', async () => {
    const { chat, lecturas, resumenes } = await preparar();
    const primera = await chat.abrirConversacion({ productoId: 'producto-1', clienteId: cliente, vendedorId: vendedor });
    const segunda = await chat.abrirConversacion({ productoId: 'producto-2', clienteId: cliente, vendedorId: vendedor });
    await chat.enviarMensaje(mensaje('a', primera.id, cliente, '2026-11-30T10:00:00.000Z'));
    await chat.enviarMensaje(mensaje('b', primera.id, vendedor, '2026-11-30T10:05:00.000Z'));
    await chat.enviarMensaje(mensaje('c', primera.id, vendedor, '2026-11-30T10:06:00.000Z'));
    await chat.enviarMensaje(mensaje('d', segunda.id, cliente, '2026-11-30T09:00:00.000Z'));
    await lecturas.marcarLeida(primera.id, cliente, '2026-11-30T10:05:00.000Z');

    const delCliente = await resumenes.listar(cliente);
    expect(delCliente.map(({ conversacion }) => conversacion.id)).toEqual([primera.id, segunda.id]);
    expect(delCliente[0]).toMatchObject({
      producto: { id: 'producto-1' },
      contraparte: { id: vendedor, nombre: 'Tienda demo' },
      ultimoMensaje: { id: 'c' },
      noLeidos: 1,
    });

    const delVendedor = await resumenes.obtener(primera.id, vendedor);
    expect(delVendedor).toMatchObject({ contraparte: { id: cliente, nombre: 'Cliente demo' }, noLeidos: 1 });
  });

  it('conserva el producto despublicado y rechaza conversaciones ajenas', async () => {
    const { chat, catalogo, resumenes } = await preparar();
    const conversacion = await chat.abrirConversacion({ productoId: 'producto-3', clienteId: cliente, vendedorId: vendedor });
    const producto = (await catalogo.listar()).find(({ id }) => id === 'producto-3');
    if (!producto) throw new Error('Falta el producto de prueba.');
    await catalogo.guardar({ ...producto, activo: false });

    await expect(resumenes.obtener(conversacion.id, cliente)).resolves.toMatchObject({ producto: { id: 'producto-3', activo: false } });
    await expect(resumenes.obtener(conversacion.id, 'otro')).rejects.toThrow('no disponible');
  });

  it('cuenta como no leídos solo los mensajes ajenos posteriores a la lectura', () => {
    const lista = [
      mensaje('1', 'c', cliente, '2026-11-30T10:00:00.000Z'),
      mensaje('2', 'c', vendedor, '2026-11-30T10:01:00.000Z'),
      mensaje('3', 'c', vendedor, '2026-11-30T10:02:00.000Z'),
    ];
    expect(contarNoLeidos(lista, cliente, undefined)).toBe(2);
    expect(contarNoLeidos(lista, cliente, '2026-11-30T10:01:00.000Z')).toBe(1);
    expect(contarNoLeidos(lista, vendedor, undefined)).toBe(1);
  });
});
