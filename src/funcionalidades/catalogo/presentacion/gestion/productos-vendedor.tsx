import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import Animated from 'react-native-reanimated';

import { colores } from '@/compartido/diseno/colores';
import { tipografias } from '@/compartido/diseno/tipografias';
import { espacios, objetivoTactil, radios } from '@/compartido/diseno/tokens';
import { BotonIcono } from '@/compartido/presentacion/boton';
import { ChipOpcion, Interruptor } from '@/compartido/presentacion/controles-formulario';
import { DialogoConfirmacion } from '@/compartido/presentacion/dialogo';
import { formatearPrecio } from '@/compartido/presentacion/formatear-precio';
import { Icono } from '@/compartido/presentacion/icono';
import { useEntrada, useEscalaPresion } from '@/compartido/presentacion/movimiento';
import { altoNavegacion } from '@/compartido/presentacion/navegacion-inferior';
import { PantallaSeccion } from '@/compartido/presentacion/pantalla';
import { Aviso, Chip, EstadoError, EstadoVacio, Esqueleto } from '@/compartido/presentacion/superficies';
import { Texto } from '@/compartido/presentacion/texto';
import type { Producto } from '../../dominio/producto';
import { categorias, ordenCategorias } from '../apariencia-producto';
import { IlustracionProducto } from '../ilustracion-producto';
import { useGestion } from './usar-gestion';

type Estado = 'todos' | 'publicados' | 'ocultos';
type Categoria = Producto['categoria'] | 'todas';

function FilaProducto({ producto, alCambiarPublicacion }: { producto: Producto; alCambiarPublicacion: () => void }) {
  const presion = useEscalaPresion(0.98);
  const categoria = categorias[producto.categoria];
  return (
    <Animated.View style={[estilos.fila, !producto.activo && estilos.filaOculta, presion.estilo]}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`Editar ${producto.nombre}`}
        onPress={() => router.push({ pathname: '/vendedor/producto/[productoId]', params: { productoId: producto.id } })}
        onPressIn={presion.alPresionar}
        onPressOut={presion.alSoltar}
        style={estilos.filaToque}>
        <View style={[estilos.miniatura, { backgroundColor: colores.blanco }]}>
          <IlustracionProducto producto={producto} alto={64} />
        </View>
        <View style={estilos.flex}>
          <Texto variante="cuerpoEnfasis" numberOfLines={2}>{producto.nombre}</Texto>
          <Texto variante="pequeno" color={colores.textoSuave} numberOfLines={1}>{producto.marca}</Texto>
          <View style={estilos.filaDatos}>
            <Texto variante="cuerpoEnfasis">{formatearPrecio(producto.precioCentavos)}</Texto>
            <Chip etiqueta={categoria.etiqueta} icono={categoria.icono} fondo={colores.lavanda} color={colores.morado} />
          </View>
        </View>
      </Pressable>
      <View style={estilos.publicacion}>
        <Interruptor
          activo={producto.activo}
          etiqueta={`${producto.activo ? 'Ocultar' : 'Publicar'} ${producto.nombre}`}
          alCambiar={alCambiarPublicacion}
        />
        <Texto variante="pequeno" color={producto.activo ? colores.exito : colores.textoSuave}>{producto.activo ? 'Visible' : 'Oculto'}</Texto>
      </View>
    </Animated.View>
  );
}

export function ProductosVendedor() {
  const { productos, publicacion } = useGestion();
  const entrada = useEntrada();
  const [busqueda, cambiarBusqueda] = useState('');
  const [estado, cambiarEstado] = useState<Estado>('todos');
  const [categoria, cambiarCategoria] = useState<Categoria>('todas');
  const [pendiente, cambiarPendiente] = useState<Producto | null>(null);

  const termino = busqueda.trim().toLocaleLowerCase('es');
  const lista = (productos.data ?? []).filter((producto) =>
    (estado === 'todos' || (estado === 'publicados' ? producto.activo : !producto.activo))
    && (categoria === 'todas' || producto.categoria === categoria)
    && (!termino || `${producto.nombre} ${producto.marca}`.toLocaleLowerCase('es').includes(termino)));
  const publicados = productos.data?.filter(({ activo }) => activo).length ?? 0;

  function confirmar() {
    if (!pendiente) return;
    publicacion.mutate(
      { productoId: pendiente.id, activo: !pendiente.activo },
      { onSettled: () => cambiarPendiente(null) },
    );
  }

  return (
    <PantallaSeccion
      titulo="Productos"
      sinVolver
      inferior={altoNavegacion}
      derecha={<BotonIcono icono="mas" etiqueta="Nuevo producto" fondo={colores.morado} color={colores.blanco}
        alPresionar={() => router.push('/vendedor/producto/nuevo')} />}>
      {productos.data && (
        <Animated.View entering={entrada(0)} style={estilos.resumen}>
          <Icono nombre="inventario" />
          <Texto variante="secundario" estilo={estilos.flex}>
            Inventario: {productos.data.length} productos · {publicados} visibles · {productos.data.length - publicados} ocultos
          </Texto>
        </Animated.View>
      )}

      <View style={estilos.busqueda}>
        <Icono nombre="buscar" tamano={20} color={colores.textoSuave} />
        <TextInput
          accessibilityLabel="Buscar en tus productos"
          placeholder="Buscar por nombre o marca"
          placeholderTextColor={colores.textoTenue}
          value={busqueda}
          onChangeText={cambiarBusqueda}
          style={estilos.entrada}
          cursorColor={colores.morado}
          selectionColor={colores.morado}
          returnKeyType="search"
        />
        {busqueda !== '' && (
          <Pressable accessibilityRole="button" accessibilityLabel="Borrar búsqueda" hitSlop={8} onPress={() => cambiarBusqueda('')} style={estilos.borrar}>
            <Icono nombre="cerrar" tamano={18} color={colores.textoSuave} />
          </Pressable>
        )}
      </View>

      <View style={estilos.filtros}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={estilos.chips}>
          {(['todos', 'publicados', 'ocultos'] as const).map((opcion) => (
            <ChipOpcion key={opcion} etiqueta={opcion.charAt(0).toUpperCase() + opcion.slice(1)} activo={estado === opcion}
              alPresionar={() => cambiarEstado(opcion)} />
          ))}
        </ScrollView>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={estilos.chips}>
          <ChipOpcion etiqueta="Todas" icono="filtro" activo={categoria === 'todas'} alPresionar={() => cambiarCategoria('todas')} />
          {ordenCategorias.map((clave) => (
            <ChipOpcion key={clave} etiqueta={categorias[clave].etiqueta} icono={categorias[clave].icono}
              activo={categoria === clave} alPresionar={() => cambiarCategoria(clave)} />
          ))}
        </ScrollView>
      </View>

      {publicacion.isError && <Aviso mensaje={publicacion.error.message} />}
      {productos.isPending && [0, 1, 2].map((i) => <Esqueleto key={i} alto={96} radio={radios.lg} />)}
      {productos.isError && <EstadoError mensaje="No pudimos cargar tus productos." reintentar={() => void productos.refetch()} />}
      {productos.isSuccess && lista.length === 0 && (
        <EstadoVacio titulo="Sin resultados" mensaje="Ajusta la búsqueda o los filtros para ver más productos." icono="buscar" />
      )}

      <View key={`${estado}-${categoria}`} style={estilos.lista}>
        {lista.map((producto, indice) => (
          <Animated.View key={producto.id} entering={entrada(Math.min(indice, 6))}>
            <FilaProducto producto={producto} alCambiarPublicacion={() => cambiarPendiente(producto)} />
          </Animated.View>
        ))}
      </View>

      <DialogoConfirmacion
        visible={!!pendiente}
        titulo={pendiente?.activo ? '¿Ocultar este producto?' : '¿Publicar este producto?'}
        mensaje={pendiente?.activo
          ? `«${pendiente.nombre}» dejará de aparecer en el catálogo y no podrá añadirse al carrito. Las conversaciones existentes se conservan.`
          : `«${pendiente?.nombre ?? ''}» volverá a mostrarse en el catálogo para todos los clientes.`}
        confirmar={pendiente?.activo ? 'Ocultar' : 'Publicar'}
        icono={pendiente?.activo ? 'ojoCerrado' : 'ojo'}
        destructivo={pendiente?.activo}
        cargando={publicacion.isPending}
        alCerrar={() => cambiarPendiente(null)}
        alConfirmar={confirmar}
      />
    </PantallaSeccion>
  );
}

const estilos = StyleSheet.create({
  flex: { flex: 1 },
  resumen: { flexDirection: 'row', alignItems: 'center', gap: espacios.sm, padding: espacios.md, borderRadius: radios.md, backgroundColor: colores.salviaClara },
  busqueda: {
    minHeight: 52,
    borderRadius: radios.pildora,
    backgroundColor: colores.blanco,
    borderWidth: 1,
    borderColor: colores.borde,
    flexDirection: 'row',
    alignItems: 'center',
    paddingLeft: espacios.md,
    gap: espacios.xs,
  },
  entrada: { flex: 1, minHeight: objetivoTactil, fontFamily: tipografias.texto, fontSize: 15, color: colores.verdeProfundo },
  borrar: { width: objetivoTactil, height: objetivoTactil, alignItems: 'center', justifyContent: 'center' },
  filtros: { gap: espacios.xs, marginHorizontal: -espacios.xl },
  chips: { gap: espacios.xs, paddingHorizontal: espacios.xl },
  lista: { gap: espacios.sm },
  fila: { flexDirection: 'row', alignItems: 'center', gap: espacios.sm, padding: espacios.sm, borderRadius: radios.lg, backgroundColor: colores.blanco },
  filaOculta: { backgroundColor: colores.cremaProfunda },
  filaToque: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: espacios.md },
  miniatura: { width: 68, height: 80, borderRadius: radios.md, alignItems: 'center', justifyContent: 'flex-end', overflow: 'hidden' },
  filaDatos: { flexDirection: 'row', alignItems: 'center', gap: espacios.xs, marginTop: espacios.xxs, flexWrap: 'wrap' },
  publicacion: { alignItems: 'center', minWidth: 60 },
});
