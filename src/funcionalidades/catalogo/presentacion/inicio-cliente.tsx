import { useQuery } from '@tanstack/react-query';
import { Image } from 'expo-image';
import { router, useIsFocused } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, TextInput, useWindowDimensions, View } from 'react-native';
import Animated from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { colores } from '@/compartido/diseno/colores';
import { tipografias } from '@/compartido/diseno/tipografias';
import { anchoMaximo, espacios, movimiento, objetivoTactil, radios, sombras } from '@/compartido/diseno/tokens';
import { Avatar } from '@/compartido/presentacion/avatar';
import { Boton, BotonIcono } from '@/compartido/presentacion/boton';
import { Degradado } from '@/compartido/presentacion/degradado';
import { clavesConsulta } from '@/compartido/presentacion/claves-consulta';
import { Destello, Flotante, Sticker } from '@/compartido/presentacion/decoracion';
import { hapticos } from '@/compartido/presentacion/hapticos';
import { Icono, type NombreIcono } from '@/compartido/presentacion/icono';
import { useEntrada, useEscalaPresion } from '@/compartido/presentacion/movimiento';
import { altoNavegacion } from '@/compartido/presentacion/navegacion-inferior';
import { Encabezado, EstadoError, EstadoVacio, Esqueleto } from '@/compartido/presentacion/superficies';
import { Texto } from '@/compartido/presentacion/texto';
import { useDependencias } from '@/composicion/proveedores';
import { usePerfil } from '@/funcionalidades/perfil/presentacion/usar-perfil';
import { useCarrito } from '@/funcionalidades/compras/presentacion/carrito';
import type { Producto } from '../dominio/producto';
import { categorias, imagenesInicio, ordenCategorias } from './apariencia-producto';
import { IlustracionProducto } from './ilustracion-producto';
import { TarjetaProducto } from './tarjeta-producto';

type Filtro = Producto['categoria'] | 'todo';

function ChipCategoria({ etiqueta, icono, activo, alPresionar }: {
  etiqueta: string;
  icono: NombreIcono;
  activo: boolean;
  alPresionar: () => void;
}) {
  const presion = useEscalaPresion(0.95);
  const color = activo ? colores.blanco : colores.verdeProfundo;
  return (
    <Animated.View style={presion.estilo}>
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ selected: activo }}
        aria-pressed={activo}
        accessibilityLabel={etiqueta}
        onPress={alPresionar}
        onPressIn={presion.alPresionar}
        onPressOut={presion.alSoltar}>
        <Animated.View
          style={[
            estilos.chip,
            {
              backgroundColor: activo ? colores.morado : colores.tarjeta,
              borderColor: activo ? colores.morado : colores.borde,
              transitionProperty: ['backgroundColor', 'borderColor'],
              transitionDuration: movimiento.cambioEstado,
              transitionTimingFunction: movimiento.salidaCss,
            },
          ]}>
          <Icono nombre={icono} tamano={18} color={color} />
          <Texto variante="cuerpoEnfasis" color={color} estilo={estilos.textoChip}>{etiqueta}</Texto>
        </Animated.View>
      </Pressable>
    </Animated.View>
  );
}

function AccesoRapido({ titulo, detalle, icono, fondo, alPresionar }: {
  titulo: string;
  detalle: string;
  icono: NombreIcono;
  fondo: string;
  alPresionar: () => void;
}) {
  const presion = useEscalaPresion();
  return (
    <Animated.View style={[estilos.acceso, presion.estilo]}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${titulo}. ${detalle}`}
        onPress={alPresionar}
        onPressIn={presion.alPresionar}
        onPressOut={presion.alSoltar}
        style={[estilos.accesoInterior, { backgroundColor: fondo }]}>
        <View style={estilos.accesoIcono}>
          <Icono nombre={icono} tamano={20} />
        </View>
        <Texto variante="titulo3" estilo={estilos.accesoTitulo}>{titulo}</Texto>
        <View style={estilos.accesoPie}>
          <Texto variante="pequeno" color={colores.textoSuave} estilo={estilos.flex}>{detalle}</Texto>
          <Icono nombre="adelante" tamano={18} />
        </View>
      </Pressable>
    </Animated.View>
  );
}

export function InicioCliente() {
  const { catalogo } = useDependencias();
  const { nombre } = usePerfil();
  const { totalArticulos } = useCarrito();
  const { top, bottom } = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const enFoco = useIsFocused();
  const entrada = useEntrada();
  const [filtro, cambiarFiltro] = useState<Filtro>('todo');
  const [busqueda, cambiarBusqueda] = useState('');

  const productos = useQuery({ queryKey: clavesConsulta.catalogo, queryFn: catalogo.listar });
  const anchoContenido = Math.min(width, anchoMaximo) - espacios.xl * 2;
  const anchoTarjeta = (anchoContenido - espacios.md) / 2;
  const termino = busqueda.trim().toLocaleLowerCase('es');
  const visibles = (productos.data ?? []).filter((producto) =>
    (filtro === 'todo' || producto.categoria === filtro)
    && (!termino || `${producto.nombre} ${producto.marca}`.toLocaleLowerCase('es').includes(termino)));
  const destacado = productos.data?.find((producto) => producto.id === 'producto-5') ?? productos.data?.[0];

  function elegirFiltro(siguiente: Filtro) {
    if (siguiente === filtro) return;
    hapticos.seleccion();
    cambiarFiltro(siguiente);
  }

  return (
    <View style={estilos.pantalla}>
    <ScrollView
      style={estilos.pantalla}
      contentContainerStyle={{ paddingTop: top + espacios.sm, paddingBottom: bottom + altoNavegacion + espacios.xl }}
      keyboardShouldPersistTaps="handled"
      showsVerticalScrollIndicator={false}>
      <View style={estilos.contenido}>
        {/* Saludo */}
        <Animated.View entering={entrada(0)} style={estilos.saludo}>
          <Pressable accessibilityRole="link" accessibilityLabel="Abrir tu perfil" onPress={() => router.navigate('/cliente/perfil')}>
            <Avatar nombre={nombre} tamano={objetivoTactil} />
          </Pressable>
          <View style={estilos.flex}>
            <Texto variante="titulo2" numberOfLines={1}>Hola, {nombre.split(' ')[0]}</Texto>
            <Texto variante="secundario" color={colores.textoSuave} estilo={estilos.eslogan}>Florece a tu propio ritmo</Texto>
          </View>
          <BotonIcono icono="corazon" etiqueta="Favoritos" fondo="transparent" alPresionar={() => router.push('/cliente/favoritos')} />
          <BotonIcono icono="bolsa" etiqueta="Carrito" insignia={totalArticulos} alPresionar={() => router.push('/cliente/carrito')} />
        </Animated.View>

        {/* Búsqueda */}
        <Animated.View entering={entrada(1)} style={estilos.busqueda}>
          <Icono nombre="buscar" tamano={20} color={colores.textoSuave} />
          <TextInput
            accessibilityLabel="Buscar productos"
            placeholder="Busca sérums, limpiadores, marcas…"
            placeholderTextColor={colores.textoTenue}
            value={busqueda}
            onChangeText={cambiarBusqueda}
            returnKeyType="search"
            style={estilos.entradaBusqueda}
            cursorColor={colores.morado}
            selectionColor={colores.morado}
          />
          {busqueda !== '' && (
            <Pressable accessibilityRole="button" accessibilityLabel="Borrar búsqueda" hitSlop={8} onPress={() => cambiarBusqueda('')} style={estilos.borrar}>
              <Icono nombre="cerrar" tamano={18} color={colores.textoSuave} />
            </Pressable>
          )}
        </Animated.View>

        {/* Banner editorial */}
        <Animated.View entering={entrada(2)} style={estilos.banner}>
          <Degradado colores={[colores.rosaPastel, colores.lavanda]} angulo={135} estilo={StyleSheet.absoluteFill} />
          <Image source={imagenesInicio.agua} contentFit="cover" style={estilos.bannerAgua} accessible={false} />
          <View style={estilos.bannerTexto}>
            <Texto variante="etiqueta" color={colores.morado}>Edición de temporada</Texto>
            <Texto variante="titulo1" estilo={estilos.bannerTitulo}>
              Glass skin,{'\n'}
              <Texto variante="titulo1" color={colores.morado} estilo={{ fontFamily: tipografias.tituloItalica }}>sin prisa.</Texto>
            </Texto>
            <Texto variante="secundario" color={colores.textoSuave}>Rituales de hidratación por capas para el frío.</Texto>
            <Boton
              etiqueta="Descubre tu rutina"
              compacto
              iconoFinal="adelante"
              alPresionar={() => router.push('/cliente/cuestionario')}
              estilo={estilos.bannerBoton}
            />
          </View>
          {destacado && (
            <View style={estilos.bannerProducto} pointerEvents="none">
              <Flotante amplitud={6} giro={6} activo={enFoco}>
                <View style={[estilos.bannerFoto, sombras.suave]}>
                  <IlustracionProducto producto={destacado} alto={150} ancho={112} cubrir />
                </View>
              </Flotante>
              <Sticker texto="K-beauty" tono="petalo" giro={-12} estilo={estilos.bannerSticker} />
              <Destello tamano={16} color={colores.moradoClaro} estilo={estilos.bannerDestello} />
            </View>
          )}
        </Animated.View>

        {/* Accesos rápidos */}
        <Animated.View entering={entrada(3)} style={estilos.accesos}>
          <AccesoRapido
            titulo="Test de piel"
            detalle="2 minutos"
            icono="destellos"
            fondo={colores.petalo}
            alPresionar={() => router.push('/cliente/cuestionario')}
          />
          <AccesoRapido
            titulo="Habla con una asesora"
            detalle="Chat de producto"
            icono="chat"
            fondo={colores.lavanda}
            alPresionar={() => router.push('/chat')}
          />
        </Animated.View>

        {/* Categorías */}
        <Animated.View entering={entrada(4)} style={estilos.seccion}>
          <Encabezado antetitulo="Tu rutina en cuatro pasos" titulo="Explora por categoría" />
        </Animated.View>
      </View>

      <Animated.View entering={entrada(5)}>
        <ScrollView
          horizontal
          role="group"
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={estilos.chips}>
          <ChipCategoria etiqueta="Todo" icono="hoja" activo={filtro === 'todo'} alPresionar={() => elegirFiltro('todo')} />
          {ordenCategorias.map((clave) => (
            <ChipCategoria
              key={clave}
              etiqueta={categorias[clave].etiqueta}
              icono={categorias[clave].icono}
              activo={filtro === clave}
              alPresionar={() => elegirFiltro(clave)}
            />
          ))}
        </ScrollView>
      </Animated.View>

      {/* Productos destacados */}
      <View style={[estilos.contenido, estilos.seccionProductos]}>
        <Encabezado
          antetitulo="Selección Bloomé"
          titulo="Destacados"
          accion={productos.isSuccess ? <Texto variante="pequeno" color={colores.textoSuave}>{visibles.length} productos</Texto> : undefined}
        />

        {productos.isPending && (
          <View style={estilos.rejilla}>
            {[0, 1, 2, 3].map((indice) => (
              <View key={indice} style={{ width: anchoTarjeta, gap: espacios.sm }}>
                <Esqueleto alto={anchoTarjeta * 1.12} radio={radios.lg} />
                <Esqueleto alto={12} ancho="50%" />
                <Esqueleto alto={16} ancho="85%" />
              </View>
            ))}
          </View>
        )}

        {productos.isError && (
          <EstadoError mensaje="No pudimos cargar el catálogo." reintentar={() => void productos.refetch()} />
        )}

        {productos.isSuccess && visibles.length === 0 && (
          <EstadoVacio
            titulo="Nada por aquí todavía"
            mensaje="Prueba con otra categoría o busca por marca."
            icono="buscar"
            accion={<Boton etiqueta="Ver todo" variante="contorno" compacto alPresionar={() => { cambiarFiltro('todo'); cambiarBusqueda(''); }} />}
          />
        )}

        {productos.isSuccess && visibles.length > 0 && (
          // La rejilla se remonta al cambiar de categoría para reproducir la entrada escalonada.
          // Combinar entering y layout en el mismo nodo dejaba tarjetas congeladas en Android.
          <View key={filtro} style={estilos.rejilla}>
            {visibles.map((producto, indice) => (
              <Animated.View key={producto.id} entering={entrada(Math.min(indice, 6), 60)}>
                <TarjetaProducto producto={producto} ancho={anchoTarjeta} />
              </Animated.View>
            ))}
          </View>
        )}
      </View>
    </ScrollView>
      {/* Franja bajo la barra de estado para que el contenido no compita con la hora. */}
      <View pointerEvents="none" style={[estilos.franjaEstado, { height: top }]} />
    </View>
  );
}

const estilos = StyleSheet.create({
  pantalla: { flex: 1, backgroundColor: colores.crema },
  franjaEstado: { position: 'absolute', top: 0, left: 0, right: 0, backgroundColor: colores.crema, opacity: 0.94 },
  flex: { flex: 1 },
  contenido: { width: '100%', maxWidth: anchoMaximo, alignSelf: 'center', paddingHorizontal: espacios.xl, gap: espacios.lg },
  saludo: { flexDirection: 'row', alignItems: 'center', gap: espacios.sm },
  avatar: {
    width: objetivoTactil,
    height: objetivoTactil,
    borderRadius: radios.pildora,
    backgroundColor: colores.petalo,
    alignItems: 'center',
    justifyContent: 'center',
  },
  eslogan: { fontFamily: tipografias.tituloItalica },
  busqueda: {
    minHeight: 52,
    borderRadius: radios.pildora,
    backgroundColor: colores.tarjeta,
    borderWidth: 1,
    borderColor: colores.borde,
    flexDirection: 'row',
    alignItems: 'center',
    paddingLeft: espacios.md,
    gap: espacios.xs,
  },
  entradaBusqueda: { flex: 1, minHeight: objetivoTactil, fontFamily: tipografias.texto, fontSize: 15, color: colores.verdeProfundo },
  borrar: { width: objetivoTactil, height: objetivoTactil, alignItems: 'center', justifyContent: 'center' },
  banner: {
    minHeight: 236,
    borderRadius: radios.xl,
    backgroundColor: colores.lavanda,
    overflow: 'hidden',
    flexDirection: 'row',
  },
  bannerTexto: { flex: 1, padding: espacios.xl, paddingRight: 0, gap: espacios.xs, justifyContent: 'center', zIndex: 1 },
  bannerTitulo: { marginTop: espacios.xxs },
  bannerBoton: { alignSelf: 'flex-start', marginTop: espacios.sm },
  bannerAgua: { position: 'absolute', right: -40, top: 0, bottom: 0, width: '62%', opacity: 0.35 },
  bannerFoto: { borderRadius: radios.md, overflow: 'hidden', backgroundColor: colores.blanco, borderWidth: 3, borderColor: colores.blanco },
  bannerProducto: { width: 132, alignItems: 'center', justifyContent: 'flex-end', paddingBottom: espacios.lg },
  bannerSticker: { position: 'absolute', top: espacios.xl, right: espacios.sm },
  bannerDestello: { position: 'absolute', top: 78, left: 6 },
  accesos: { flexDirection: 'row', gap: espacios.md },
  acceso: { flex: 1 },
  accesoInterior: { flex: 1, borderRadius: radios.lg, padding: espacios.md, gap: espacios.xs, minHeight: 132 },
  accesoIcono: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: 'rgba(255,255,255,0.7)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  accesoTitulo: { fontSize: 17, lineHeight: 22, flex: 1 },
  accesoPie: { flexDirection: 'row', alignItems: 'center', gap: espacios.xxs },
  seccion: { marginTop: espacios.xs },
  chips: { gap: espacios.xs, paddingHorizontal: espacios.xl, paddingVertical: espacios.md },
  chip: {
    minHeight: objetivoTactil,
    flexDirection: 'row',
    alignItems: 'center',
    gap: espacios.xs,
    paddingHorizontal: espacios.md,
    borderRadius: radios.pildora,
    borderWidth: 1,
  },
  textoChip: { fontSize: 14 },
  seccionProductos: { gap: espacios.md },
  rejilla: { flexDirection: 'row', flexWrap: 'wrap', gap: espacios.md, rowGap: espacios.xl },
});
