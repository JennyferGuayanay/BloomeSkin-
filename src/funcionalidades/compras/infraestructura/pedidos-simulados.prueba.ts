import { crearPedidosSimulados } from './pedidos-simulados';

describe('Pedidos simulados', () => {
  it('separa pedidos por cliente y preserva una copia de las líneas', async () => {
    const repositorio = crearPedidosSimulados();
    const lineas = [{ productoId: 'producto-1', cantidad: 2, nombre: 'Limpiador', precioCentavos: 1600, subtotalCentavos: 3200 }];
    const pedido = await repositorio.crear('cliente-1', lineas);
    lineas[0].cantidad = 3;
    await expect(repositorio.listar('cliente-1')).resolves.toEqual([pedido]);
    await expect(repositorio.listar('cliente-2')).resolves.toEqual([]);
  });

  it('rechaza pedidos vacíos y cantidades inválidas', async () => {
    const repositorio = crearPedidosSimulados();
    await expect(repositorio.crear('cliente-1', [])).rejects.toThrow();
    await expect(repositorio.crear('cliente-1', [
      { productoId: 'producto-1', cantidad: 0, nombre: 'Limpiador', precioCentavos: 1600, subtotalCentavos: 0 },
    ])).rejects.toThrow();
  });
});
