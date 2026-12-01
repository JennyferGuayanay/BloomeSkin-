import type { Mensaje } from '../dominio/conversacion';
import { crearAdjuntosSimulados, crearEnvioConRed } from './red-simulada';

const mensaje: Mensaje = {
  id: 'm-1', conversacionId: 'c-1', autorId: 'cliente-1', creadoEn: '2026-11-30T10:00:00.000Z',
  contenido: { tipo: 'texto', texto: 'Hola' },
};

describe('Red simulada del chat', () => {
  it('envía con conexión y falla sin conexión o con fallo simulado, sin tocar el repositorio', async () => {
    const enviarMensaje = jest.fn(async (m: Mensaje) => m);
    let conectado = true;
    let fallo = false;
    const envio = crearEnvioConRed(
      { enviarMensaje },
      { estaConectado: async () => conectado },
      { falloEnvioActivo: () => fallo },
      0,
    );

    await expect(envio.enviarMensaje(mensaje)).resolves.toEqual(mensaje);
    conectado = false;
    await expect(envio.enviarMensaje(mensaje)).rejects.toThrow('Sin conexión');
    conectado = true;
    fallo = true;
    await expect(envio.enviarMensaje(mensaje)).rejects.toThrow('simulado');
    expect(enviarMensaje).toHaveBeenCalledTimes(1);
  });

  it('devuelve la URI local como referencia simulada de imagen', async () => {
    const adjuntos = crearAdjuntosSimulados({ estaConectado: async () => true }, 0);
    const referencia = await adjuntos.subirImagen('c-1', { uri: 'file:///foto.jpg', ancho: 10, alto: 10 });
    expect(referencia).toBe('file:///foto.jpg');
    expect(adjuntos.resolverImagen(referencia)).toBe('file:///foto.jpg');
  });
});
