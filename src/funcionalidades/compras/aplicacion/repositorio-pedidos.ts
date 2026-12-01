import type { LineaPedido } from '../dominio/carrito';

export type Pedido = Readonly<{
  id: string;
  clienteId: string;
  lineas: readonly LineaPedido[];
  totalCentavos: number;
  estado: 'simulado';
}>;

export interface RepositorioPedidos {
  listar(clienteId: string): Promise<readonly Pedido[]>;
  crear(clienteId: string, lineas: readonly LineaPedido[]): Promise<Pedido>;
}
