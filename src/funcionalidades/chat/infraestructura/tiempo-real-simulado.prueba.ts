import { crearChatSimulado } from './chat-simulado';
import { crearTiempoRealSimulado } from './tiempo-real-simulado';

const datos = { productoId: 'producto-1', clienteId: 'cliente-1', vendedorId: 'vendedor-1' };

async function preparar() {
  const chat = crearChatSimulado();
  const conversacion = await chat.abrirConversacion(datos);
  return { conversacion, ...crearTiempoRealSimulado(chat) };
}

describe('Tiempo real simulado', () => {
  it('anuncia presencia al observar, escritura mientras está conectado y salida al cancelar', async () => {
    const { conversacion, canal } = await preparar();
    const recibir = jest.fn();
    const cancelarVendedor = canal.observarPresencia(conversacion.id, datos.vendedorId, recibir);
    const cancelarCliente = canal.observarPresencia(conversacion.id, datos.clienteId, jest.fn());
    expect(recibir).toHaveBeenLastCalledWith(expect.arrayContaining([
      { participanteId: datos.clienteId, conectado: true, escribiendo: false },
    ]));

    canal.anunciarEscritura(conversacion.id, datos.clienteId, true);
    expect(recibir).toHaveBeenLastCalledWith(expect.arrayContaining([
      { participanteId: datos.clienteId, conectado: true, escribiendo: true },
    ]));

    cancelarCliente();
    expect(recibir.mock.lastCall?.[0]).toEqual([{ participanteId: datos.vendedorId, conectado: true, escribiendo: false }]);
    // Sin conexión no se puede anunciar escritura.
    canal.anunciarEscritura(conversacion.id, datos.clienteId, true);
    expect(recibir.mock.lastCall?.[0]).toHaveLength(1);
    cancelarVendedor();
  });

  it('guarda lecturas que solo avanzan, las notifica y protege a terceros', async () => {
    const { conversacion, lecturas } = await preparar();
    const recibir = jest.fn();
    const cancelar = lecturas.observarLecturas(conversacion.id, datos.clienteId, recibir);

    await lecturas.marcarLeida(conversacion.id, datos.vendedorId, '2026-11-30T15:00:00.000Z');
    await lecturas.marcarLeida(conversacion.id, datos.vendedorId, '2026-11-30T14:00:00.000Z');
    await expect(lecturas.listarLecturas(conversacion.id, datos.clienteId))
      .resolves.toEqual({ [datos.vendedorId]: '2026-11-30T15:00:00.000Z' });
    expect(recibir).toHaveBeenCalledTimes(1);

    await expect(lecturas.listarLecturas(conversacion.id, 'otro')).rejects.toThrow();
    await expect(lecturas.marcarLeida(conversacion.id, 'otro', '2026-11-30T16:00:00.000Z')).rejects.toThrow();
    cancelar();
  });

  it('permite simular a la otra persona y el fallo de envío solo desde los controles del prototipo', async () => {
    const { conversacion, canal, simulacion } = await preparar();
    const recibir = jest.fn();
    canal.observarPresencia(conversacion.id, datos.clienteId, recibir);
    simulacion.simularContraparte(conversacion.id, datos.vendedorId, { conectado: true, escribiendo: true });
    expect(recibir).toHaveBeenLastCalledWith(expect.arrayContaining([
      { participanteId: datos.vendedorId, conectado: true, escribiendo: true },
    ]));
    simulacion.simularContraparte(conversacion.id, datos.vendedorId, { conectado: false, escribiendo: true });
    expect(recibir.mock.lastCall?.[0]).toHaveLength(1);

    expect(simulacion.falloEnvioActivo()).toBe(false);
    simulacion.cambiarFalloEnvio(true);
    expect(simulacion.falloEnvioActivo()).toBe(true);
  });
});
