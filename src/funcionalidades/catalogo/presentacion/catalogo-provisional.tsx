import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { View } from 'react-native';

import { clavesConsulta } from '@/compartido/presentacion/claves-consulta';
import { Accion, Enlace, PantallaProvisional, Texto } from '@/compartido/presentacion/controles';
import { formatearPrecio } from '@/compartido/presentacion/formatear-precio';
import { useDependencias, useSesion } from '@/composicion/proveedores';

export function CatalogoProvisional() {
  const { gestionVendedor } = useDependencias();
  const { sesion, cerrarSesion } = useSesion();
  const consultas = useQueryClient();
  const vendedorId = sesion?.rol === 'vendedor' ? sesion.id : '';
  const clave = clavesConsulta.gestion(vendedorId);
  const productos = useQuery({ queryKey: clave, queryFn: () => gestionVendedor.listar(vendedorId), enabled: !!vendedorId });
  const guardar = useMutation({
    mutationFn: ({ id, activo }: { id: string; activo: boolean }) =>
      gestionVendedor.cambiarPublicacion(vendedorId, id, activo),
    onSuccess: (_, { id }) => Promise.all([
      consultas.invalidateQueries({ queryKey: clave }),
      consultas.invalidateQueries({ queryKey: clavesConsulta.catalogo }),
      consultas.invalidateQueries({ queryKey: clavesConsulta.ficha(id) }),
      consultas.invalidateQueries({ queryKey: clavesConsulta.carritos }),
    ]),
  });

  return (
    <PantallaProvisional titulo="Gestión de productos">
      {sesion && <Texto>{sesion.correo}</Texto>}
      <Enlace ruta="/chat" etiqueta="Conversaciones" />
      <Accion etiqueta="Cerrar sesión" ejecutar={cerrarSesion} />
      {productos.isPending && <Texto>Cargando catálogo…</Texto>}
      {productos.isError && <Accion etiqueta="Reintentar catálogo" ejecutar={() => void productos.refetch()} />}
      {guardar.isError && <Texto>No se pudo cambiar la publicación.</Texto>}
      {productos.data?.map((producto) => (
        <View key={producto.id} className="gap-2 rounded-lg border border-salvia p-3">
          <Texto>{producto.nombre} · {producto.marca}</Texto>
          <Texto>{formatearPrecio(producto.precioCentavos)}</Texto>
          <Accion etiqueta={producto.activo ? 'Desactivar' : 'Activar'} deshabilitada={guardar.isPending}
            ejecutar={() => guardar.mutate({ id: producto.id, activo: !producto.activo })} />
        </View>
      ))}
    </PantallaProvisional>
  );
}
