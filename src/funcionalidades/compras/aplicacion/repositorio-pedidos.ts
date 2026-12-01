export type LineaPedido = Readonly<{ productoId: string; cantidad: number }>;
export type Pedido = Readonly<{
  id: string;
  clienteId: string;
  lineas: readonly LineaPedido[];
  estado: 'simulado';
}>;

export interface RepositorioPedidos {
  listar(clienteId: string): Promise<readonly Pedido[]>;
  crear(clienteId: string, lineas: readonly LineaPedido[]): Promise<Pedido>;
}
