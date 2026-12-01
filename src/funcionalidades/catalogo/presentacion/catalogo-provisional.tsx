import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { router } from 'expo-router';
import { View } from 'react-native';

import { Accion, Enlace, PantallaProvisional, Texto } from '@/compartido/presentacion/controles';
import { useDependencias, useSesion } from '@/composicion/proveedores';

export function CatalogoProvisional({ gestion }: { gestion?: boolean }) {
  const { catalogo, chat } = useDependencias();
  const { sesion, cerrarSesion } = useSesion();
  const consultas = useQueryClient();
  const claveCatalogo = ['catalogo'];
  const productos = useQuery({ queryKey: claveCatalogo, queryFn: catalogo.listar });
  const guardar = useMutation({
    mutationFn: catalogo.guardar,
    onSuccess: () => consultas.invalidateQueries({ queryKey: claveCatalogo }),
  });
  const abrirChat = useMutation({
    mutationFn: chat.abrirConversacion,
    onSuccess: ({ id }) => {
      void consultas.invalidateQueries({ queryKey: ['conversaciones'] });
      router.push({ pathname: '/chat/[conversacionId]', params: { conversacionId: id } });
    },
  });

  return (
    <PantallaProvisional titulo={gestion ? 'Gestión de productos' : 'Catálogo'}>
      {sesion && <Texto>{sesion.correo}</Texto>}
      <Enlace ruta="/chat" etiqueta="Conversaciones" />
      {!gestion && <>
        <Enlace ruta="/cliente/cuestionario" etiqueta="Cuestionario de piel" />
        <Enlace ruta="/cliente/compras" etiqueta="Pedidos simulados" />
      </>}
      <Accion etiqueta="Cerrar sesión" ejecutar={cerrarSesion} />
      {productos.isPending && <Texto>Cargando catálogo…</Texto>}
      {productos.isError && <Accion etiqueta="Reintentar catálogo" ejecutar={() => void productos.refetch()} />}
      {(guardar.isError || abrirChat.isError) && <Texto>No se pudo completar la acción.</Texto>}
      {productos.data?.filter((producto) => gestion ? producto.vendedorId === sesion?.id : producto.activo).map((producto) => (
        <View key={producto.id} className="gap-2 rounded-lg border border-salvia p-3">
          <Texto>{producto.nombre} · {producto.marca}</Texto>
          <Texto>USD {(producto.precioCentavos / 100).toFixed(2)}</Texto>
          {gestion ? (
            <Accion etiqueta={producto.activo ? 'Desactivar' : 'Activar'} deshabilitada={guardar.isPending}
              ejecutar={() => guardar.mutate({ ...producto, activo: !producto.activo })} />
          ) : sesion && (
            <Accion etiqueta="Consultar producto" deshabilitada={abrirChat.isPending}
              ejecutar={() => abrirChat.mutate({ clienteId: sesion.id, vendedorId: producto.vendedorId, productoId: producto.id })} />
          )}
        </View>
      ))}
    </PantallaProvisional>
  );
}
