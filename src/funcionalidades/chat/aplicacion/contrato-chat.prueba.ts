import type { Conversacion, Mensaje } from '../dominio/conversacion';
import { crearChatSimulado } from '../infraestructura/chat-simulado';
import type { ObservadorMensajes, RepositorioConversaciones, RepositorioMensajes } from './repositorio-chat';

type Chat = ObservadorMensajes & RepositorioConversaciones & RepositorioMensajes;
const datos = { productoId: 'producto-1', clienteId: 'cliente-1', vendedorId: 'vendedor-1' };

function probarContratoChat(nombre: string, crear: () => Chat | Promise<Chat>) {
  describe(`Contrato del chat: ${nombre}`, () => {
    let chat: Chat;
    let conversacion: Conversacion;
    let mensaje: Mensaje;

    beforeEach(async () => {
      chat = await crear();
      conversacion = await chat.abrirConversacion(datos);
      mensaje = {
        id: 'mensaje-1',
        conversacionId: conversacion.id,
        autorId: datos.clienteId,
        creadoEn: '2026-11-30T15:00:00.000Z',
        contenido: { tipo: 'texto', texto: '¿Es adecuado para piel seca? 🌿' },
      };
    });

    it('reutiliza la conversación para el mismo producto y participantes', async () => {
      await expect(chat.abrirConversacion(datos)).resolves.toEqual(conversacion);
      await expect(chat.abrirConversacion({ ...datos, productoId: 'producto-2' })).resolves.not.toEqual(conversacion);
    });

    it('comparte historial entre participantes y protege el acceso de terceros', async () => {
      await chat.enviarMensaje(mensaje);
      await expect(chat.listarMensajes(conversacion.id, datos.vendedorId)).resolves.toEqual([mensaje]);
      await expect(chat.listarMensajes(conversacion.id, 'otro')).rejects.toThrow();
      await expect(chat.enviarMensaje({ ...mensaje, autorId: 'otro' })).rejects.toThrow();
      await expect(chat.listarConversaciones('otro')).resolves.toEqual([]);
      expect(() => chat.observarMensajes(conversacion.id, 'otro', jest.fn())).toThrow();
    });

    it('acepta una referencia de imagen', async () => {
      const imagen: Mensaje = { ...mensaje, contenido: { tipo: 'imagen', referencia: 'imagenes/producto-1.png' } };
      await expect(chat.enviarMensaje(imagen)).resolves.toEqual(imagen);
      await expect(chat.listarMensajes(conversacion.id, datos.vendedorId)).resolves.toEqual([imagen]);
    });

    it('entrega eventos una vez por mensaje y permite cancelar la suscripción', async () => {
      const recibir = jest.fn();
      const cancelar = chat.observarMensajes(conversacion.id, datos.vendedorId, recibir);
      await chat.enviarMensaje(mensaje);
      await expect(chat.enviarMensaje(mensaje)).resolves.toEqual(mensaje);
      expect(recibir).toHaveBeenCalledTimes(1);
      cancelar();
      await chat.enviarMensaje({ ...mensaje, id: 'mensaje-2' });
      expect(recibir).toHaveBeenCalledTimes(1);
      await expect(chat.listarMensajes(conversacion.id, datos.vendedorId)).resolves.toHaveLength(2);
    });
  });
}

probarContratoChat('repositorio simulado', crearChatSimulado);
