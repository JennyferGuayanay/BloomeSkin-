import type { TipoPiel } from '../dominio/tipo-piel';

export interface RepositorioResultadosPiel {
  guardar(clienteId: string, tipos: readonly TipoPiel[], principal: TipoPiel): Promise<void>;
}
