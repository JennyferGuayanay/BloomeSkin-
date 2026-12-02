import type { Conversacion, Mensaje } from '../dominio/conversacion';
import type { ObservadorMensajes, RepositorioConversaciones, RepositorioMensajes } from './repositorio-chat';

export type ChatContrato = ObservadorMensajes & RepositorioConversaciones & RepositorioMensajes;

export type EscenarioContratoChat = {
  cliente: ChatContrato;
  vendedor: ChatContrato;
  tercero: ChatContrato;
  datos: Parameters<RepositorioConversaciones['abrirConversacion']>[0];
  otroProducto: string;
  terceroId: string;
  idMensaje: (orden: number) => string;
  prepararImagen: (mensaje: Mensaje) => Promise<string>;
  verificarAdjuntoPrivado?: (mensaje: Mensaje, referencia: string) => Promise<void>;
  esperaEventoMs?: number;
  cerrar?: () => void | Promise<void>;
};

async function esperarMensaje(pendiente: Promise<Mensaje>, espera = 3000) {
  let temporizador: ReturnType<typeof setTimeout> | undefined;
  try {
    return await Promise.race([
      pendiente,
      new Promise<never>((_, rechazar) => {
        temporizador = setTimeout(() => rechazar(new Error('No se recibió el evento Realtime.')), espera);
      }),
    ]);
  } finally { clearTimeout(temporizador); }
}

export function probarContratoChat(nombre: string, preparar: () => EscenarioContratoChat | Promise<EscenarioContratoChat>) {
  describe(`Contrato del chat: ${nombre}`, () => {
    let escenario: EscenarioContratoChat;
    let conversacion: Conversacion;
    let mensaje: Mensaje;

    beforeEach(async () => {
      escenario = await preparar();
      conversacion = await escenario.cliente.abrirConversacion(escenario.datos);
      mensaje = {
        id: escenario.idMensaje(1), conversacionId: conversacion.id, autorId: escenario.datos.clienteId,
        creadoEn: '2026-12-01T05:00:00.000Z',
        contenido: { tipo: 'texto', texto: '¿Es adecuado para piel seca? 🌿' },
      };
    });
    afterEach(async () => { await escenario?.cerrar?.(); });

    it('reutiliza la conversación para el mismo producto y participantes', async () => {
      await expect(escenario.cliente.abrirConversacion(escenario.datos)).resolves.toEqual(conversacion);
      await expect(escenario.cliente.abrirConversacion({ ...escenario.datos, productoId: escenario.otroProducto }))
        .resolves.not.toEqual(conversacion);
    });

    it('comparte la consulta general con el vendedor, separada del historial del producto', async () => {
      const { clienteId, vendedorId } = escenario.datos;
      const [general, repetida] = await Promise.all([
        escenario.cliente.abrirConversacionGeneral(clienteId),
        escenario.cliente.abrirConversacionGeneral(clienteId),
      ]);
      expect(general).toEqual(repetida);
      expect(general).toMatchObject({ productoId: null, clienteId, vendedorId });
      expect(general.id).not.toBe(conversacion.id);
      const guardado = await escenario.cliente.enviarMensaje({ ...mensaje, conversacionId: general.id });
      await expect(escenario.vendedor.listarMensajes(general.id, vendedorId)).resolves.toEqual([guardado]);
      await expect(escenario.cliente.listarMensajes(conversacion.id, clienteId)).resolves.toEqual([]);
      await expect(escenario.tercero.listarMensajes(general.id, escenario.terceroId)).rejects.toThrow();
    });

    it('comparte el historial y restringe el acceso de terceros', async () => {
      const guardado = await escenario.cliente.enviarMensaje(mensaje);
      expect(guardado).toMatchObject({ id: mensaje.id, contenido: mensaje.contenido, autorId: mensaje.autorId });
      await expect(escenario.vendedor.listarMensajes(conversacion.id, escenario.datos.vendedorId)).resolves.toEqual([guardado]);
      await expect(escenario.tercero.listarMensajes(conversacion.id, escenario.terceroId)).rejects.toThrow();
      await expect(escenario.tercero.enviarMensaje({ ...mensaje, autorId: escenario.terceroId })).rejects.toThrow();
      await expect(escenario.tercero.listarConversaciones(escenario.terceroId)).resolves.toEqual([]);
    });

    it('acepta una referencia de imagen disponible en el proveedor', async () => {
      const referencia = await escenario.prepararImagen(mensaje);
      const imagen: Mensaje = { ...mensaje, contenido: { tipo: 'imagen', referencia } };
      const guardada = await escenario.cliente.enviarMensaje(imagen);
      expect(guardada.contenido).toMatchObject(imagen.contenido);
      await expect(escenario.vendedor.listarMensajes(conversacion.id, escenario.datos.vendedorId))
        .resolves.toEqual([guardada]);
      await escenario.verificarAdjuntoPrivado?.(guardada, referencia);
    });

    it('entrega eventos, reintenta por ID y permite cancelar', async () => {
      let resolver: (valor: Mensaje) => void = () => {};
      const evento = new Promise<Mensaje>((resolve) => { resolver = resolve; });
      const recibir = jest.fn(resolver);
      const cancelar = escenario.vendedor.observarMensajes(conversacion.id, escenario.datos.vendedorId, recibir);
      try {
        const guardado = await escenario.cliente.enviarMensaje(mensaje);
        await expect(esperarMensaje(evento, escenario.esperaEventoMs)).resolves.toEqual(guardado);
        await expect(escenario.cliente.enviarMensaje(mensaje)).resolves.toEqual(guardado);
        expect(recibir).toHaveBeenCalledTimes(1);
      } finally { cancelar(); }
      await escenario.cliente.enviarMensaje({ ...mensaje, id: escenario.idMensaje(2) });
      expect(recibir).toHaveBeenCalledTimes(1);
      await expect(escenario.vendedor.listarMensajes(conversacion.id, escenario.datos.vendedorId)).resolves.toHaveLength(2);
    });
  });
}
