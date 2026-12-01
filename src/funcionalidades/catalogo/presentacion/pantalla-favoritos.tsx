import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { router } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';
import Animated, { FadeOutLeft } from 'react-native-reanimated';

import { colores } from '@/compartido/diseno/colores';
import { tipografias } from '@/compartido/diseno/tipografias';
import { espacios, radios } from '@/compartido/diseno/tokens';
import { AnimacionFlor } from '@/compartido/presentacion/animacion-flor';
import { Boton, BotonIcono } from '@/compartido/presentacion/boton';
import { clavesConsulta } from '@/compartido/presentacion/claves-consulta';
import { formatearPrecio } from '@/compartido/presentacion/formatear-precio';
import { hapticos } from '@/compartido/presentacion/hapticos';
import { useEntrada, useEscalaPresion } from '@/compartido/presentacion/movimiento';
import { PantallaSeccion } from '@/compartido/presentacion/pantalla';
import { EstadoError, Esqueleto, Aviso } from '@/compartido/presentacion/superficies';
import { Texto } from '@/compartido/presentacion/texto';
import { useDependencias, useSesion } from '@/composicion/proveedores';
import { useCarrito } from '@/funcionalidades/compras/presentacion/carrito';
import type { Producto } from '../dominio/producto';
import { categorias, etiquetasPiel } from './apariencia-producto';
import { IlustracionProducto } from './ilustracion-producto';

function FilaFavorito({ producto, alQuitar, quitando }: { producto: Producto; alQuitar: () => void; quitando: boolean }) {
  const presion = useEscalaPresion(0.98);
  const carrito = useCarrito();
  const agregar = useMutation({ mutationFn: () => carrito.agregar(producto.id), onSuccess: hapticos.exito, onError: hapticos.error });
  const categoria = categorias[producto.categoria];
  return (
    <Animated.View style={[estilos.fila, presion.estilo]}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${producto.nombre}, ${formatearPrecio(producto.precioCentavos)}`}
        accessibilityHint="Abre el detalle del producto"
        onPress={() => router.push({ pathname: '/cliente/producto/[productoId]', params: { productoId: producto.id } })}
        onPressIn={presion.alPresionar}
        onPressOut={presion.alSoltar}
        style={estilos.filaToque}>
        <View style={[estilos.miniatura, { backgroundColor: categoria.fondo }]}>
          <IlustracionProducto producto={producto} alto={84} />
        </View>
        <View style={estilos.filaTexto}>
          <Texto variante="etiqueta" color={colores.textoSuave} numberOfLines={1} estilo={estilos.marca}>{producto.marca}</Texto>
          <Texto variante="cuerpoEnfasis" numberOfLines={2}>{producto.nombre}</Texto>
          <Texto variante="pequeno" color={colores.textoSuave} numberOfLines={1}>
            {producto.tiposPiel.map((tipo) => etiquetasPiel[tipo].replace('Piel ', '')).join(' · ')}
          </Texto>
          <Texto variante="titulo3">{formatearPrecio(producto.precioCentavos)}</Texto>
        </View>
      </Pressable>
      <View style={estilos.filaAcciones}>
        <BotonIcono icono="basura" etiqueta={`Quitar ${producto.nombre} de favoritos`} fondo={colores.cremaProfunda} alPresionar={alQuitar} />
        <BotonIcono
          icono={agregar.isSuccess ? 'check' : 'bolsa'}
          etiqueta={`Añadir ${producto.nombre} al carrito`}
          fondo={colores.verdeProfundo}
          color={colores.crema}
          alPresionar={() => agregar.mutate()}
        />
      </View>
      {quitando && <View style={estilos.velo} />}
    </Animated.View>
  );
}

export function PantallaFavoritos() {
  const { catalogo, favoritos } = useDependencias();
  const { sesion } = useSesion();
  const clienteId = sesion?.rol === 'cliente' ? sesion.id : '';
  const consultas = useQueryClient();
  const entrada = useEntrada();
  const claveFavoritos = clavesConsulta.favoritos(clienteId);
  const productos = useQuery({ queryKey: clavesConsulta.catalogo, queryFn: catalogo.listar });
  const marcados = useQuery({ queryKey: claveFavoritos, queryFn: () => favoritos.listar(clienteId), enabled: !!clienteId });
  const quitar = useMutation({
    mutationFn: (productoId: string) => favoritos.marcar(clienteId, productoId, false),
    onSuccess: (ids) => {
      hapticos.ligero();
      consultas.setQueryData(claveFavoritos, ids);
    },
    onError: hapticos.error,
  });

  const ids = new Set(marcados.data ?? []);
  const lista = (productos.data ?? []).filter(({ id }) => ids.has(id));
  const cargando = productos.isPending || marcados.isPending;
  const error = productos.isError || marcados.isError;

  return (
    <PantallaSeccion titulo="Favoritos">
      <Animated.View entering={entrada(0)} style={estilos.encabezado}>
        <Texto variante="titulo1">Lo que te{'\n'}hizo <Texto variante="titulo1" color={colores.rosaProfundo} estilo={estilos.italica}>suspirar.</Texto></Texto>
        {lista.length > 0 && (
          <Texto variante="secundario" color={colores.textoSuave}>
            {lista.length === 1 ? '1 producto guardado' : `${lista.length} productos guardados`}
          </Texto>
        )}
      </Animated.View>

      {cargando && [0, 1, 2].map((indice) => <Esqueleto key={indice} alto={116} radio={radios.lg} />)}
      {error && (
        <EstadoError mensaje="No pudimos cargar tus favoritos." reintentar={() => { void productos.refetch(); void marcados.refetch(); }} />
      )}
      {quitar.isError && <Aviso mensaje={quitar.error.message} />}

      {!cargando && !error && lista.length === 0 && (
        <Animated.View entering={entrada(1)} style={estilos.vacio}>
          <AnimacionFlor tamano={150} />
          <Texto variante="titulo2" estilo={estilos.centrado}>Aún no guardas nada</Texto>
          <Texto variante="cuerpo" color={colores.textoSuave} estilo={estilos.centrado}>
            Toca el corazón de un producto para tenerlo a mano cuando armes tu rutina.
          </Texto>
          <Boton etiqueta="Explorar el catálogo" iconoFinal="adelante" alPresionar={() => router.navigate('/cliente')} />
        </Animated.View>
      )}

      {lista.map((producto, indice) => (
        <Animated.View key={producto.id} entering={entrada(Math.min(indice, 6), 80)} exiting={FadeOutLeft.duration(220)}>
          <FilaFavorito
            producto={producto}
            quitando={quitar.isPending && quitar.variables === producto.id}
            alQuitar={() => quitar.mutate(producto.id)}
          />
        </Animated.View>
      ))}
    </PantallaSeccion>
  );
}

const estilos = StyleSheet.create({
  encabezado: { gap: espacios.xs, marginBottom: espacios.xs },
  italica: { fontFamily: tipografias.tituloItalica },
  fila: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: espacios.sm,
    padding: espacios.sm,
    borderRadius: radios.lg,
    backgroundColor: colores.blanco,
  },
  filaToque: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: espacios.md },
  miniatura: { width: 92, height: 104, borderRadius: radios.md, alignItems: 'center', justifyContent: 'flex-end', paddingBottom: 4, overflow: 'hidden' },
  filaTexto: { flex: 1, gap: 2 },
  marca: { fontSize: 10 },
  filaAcciones: { gap: espacios.xs },
  velo: { ...StyleSheet.absoluteFill, borderRadius: radios.lg, backgroundColor: 'rgba(255,249,242,0.6)' },
  vacio: { alignItems: 'center', gap: espacios.sm, paddingVertical: espacios.xl },
  centrado: { textAlign: 'center' },
});
