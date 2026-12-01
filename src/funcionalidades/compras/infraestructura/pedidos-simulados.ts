import type { Pedido, RepositorioPedidos } from '../aplicacion/repositorio-pedidos';

function copiarPedido(pedido: Pedido): Pedido {
  return { ...pedido, lineas: pedido.lineas.map((linea) => ({ ...linea })) };
}

export function crearPedidosSimulados(): RepositorioPedidos {
  const pedidos: Pedido[] = [];
  return {
    async listar(clienteId) {
      return pedidos.filter((pedido) => pedido.clienteId === clienteId).map(copiarPedido);
    },
    async crear(clienteId, lineas) {
      if (!lineas.length || lineas.some(({ cantidad, precioCentavos, subtotalCentavos }) =>
        !Number.isSafeInteger(cantidad) || cantidad < 1 ||
        !Number.isSafeInteger(precioCentavos) || precioCentavos < 0 ||
        !Number.isSafeInteger(subtotalCentavos) || cantidad * precioCentavos !== subtotalCentavos)) {
        throw new Error('El pedido requiere productos con cantidades válidas.');
      }
      const pedido: Pedido = {
        id: `pedido-${pedidos.length + 1}`,
        clienteId,
        lineas: lineas.map((linea) => ({ ...linea })),
        totalCentavos: lineas.reduce((total, linea) => total + linea.subtotalCentavos, 0),
        estado: 'simulado',
      };
      pedidos.push(pedido);
      return copiarPedido(pedido);
    },
  };
}
