import { type ClienteSupabase, comprobar } from '@/compartido/infraestructura/cliente-supabase';

import type { RepositorioResultadosPiel } from '../aplicacion/resultados-piel';

export function crearResultadosSupabase(cliente: ClienteSupabase): RepositorioResultadosPiel {
  return {
    async guardar(clienteId, tipos, principal) {
      const { error } = await cliente.rpc('guardar_resultado_piel', {
        p_cliente: clienteId, p_tipos: tipos, p_principal: principal,
      });
      comprobar(error);
    },
  };
}
