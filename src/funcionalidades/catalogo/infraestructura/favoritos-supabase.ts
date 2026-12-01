import { type ClienteSupabase, comprobar } from '@/compartido/infraestructura/cliente-supabase';

import type { RepositorioFavoritos } from '../aplicacion/favoritos';

export function crearFavoritosSupabase(cliente: ClienteSupabase): RepositorioFavoritos {
  return {
    async listar(clienteId) {
      const { data, error } = await cliente.from('favoritos').select('producto_id').eq('cliente_id', clienteId);
      comprobar(error);
      return (data ?? []).map(({ producto_id }) => producto_id as string);
    },
    async guardar(clienteId, productoId, marcado) {
      const tabla = cliente.from('favoritos');
      const { error } = marcado
        ? await tabla.upsert({ cliente_id: clienteId, producto_id: productoId }, { ignoreDuplicates: true })
        : await tabla.delete().eq('cliente_id', clienteId).eq('producto_id', productoId);
      comprobar(error);
    },
  };
}
