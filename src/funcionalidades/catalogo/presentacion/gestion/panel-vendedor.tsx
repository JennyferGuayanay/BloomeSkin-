import { useQuery } from '@tanstack/react-query';
import { router, useIsFocused } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import Animated, { useReducedMotion } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { colores } from '@/compartido/diseno/colores';
import { tipografias } from '@/compartido/diseno/tipografias';
import { anchoMaximo, espacios, movimiento, radios } from '@/compartido/diseno/tokens';
import { AuraFloral } from '@/compartido/presentacion/aura-floral';
import { Avatar } from '@/compartido/presentacion/avatar';
import { Boton } from '@/compartido/presentacion/boton';
import { clavesConsulta } from '@/compartido/presentacion/claves-consulta';
import { formatearMomento } from '@/compartido/presentacion/formatear-fecha';
import { formatearPrecio } from '@/compartido/presentacion/formatear-precio';
import { Icono, type NombreIcono } from '@/compartido/presentacion/icono';
import { useEntrada, useEscalaPresion } from '@/compartido/presentacion/movimiento';
import { altoNavegacion } from '@/compartido/presentacion/navegacion-inferior';
import { FranjaEstado } from '@/compartido/presentacion/pantalla';
import { EstadoError, Esqueleto } from '@/compartido/presentacion/superficies';
import { Texto } from '@/compartido/presentacion/texto';
import { useDependencias } from '@/composicion/proveedores';
import { tiposPiel } from '@/funcionalidades/cuestionario/dominio/tipo-piel';
import { usePerfil } from '@/funcionalidades/perfil/presentacion/usar-perfil';
import type { Producto } from '../../dominio/producto';
import { categorias, etiquetasPiel, ordenCategorias } from '../apariencia-producto';
import { useGestion } from './usar-gestion';

// Estadísticas derivadas solo del inventario simulado y de las conversaciones.
function calcularEstadisticas(productos: readonly Producto[]) {
  const publicados = productos.filter(({ activo }) => activo).length;
  const precios = productos.map(({ precioCentavos }) => precioCentavos);
  const promedio = precios.length ? Math.round(precios.reduce((a, b) => a + b, 0) / precios.length) : 0;
  const porCategoria = ordenCategorias.map((categoria) => ({
    categoria,
    total: productos.filter((producto) => producto.categoria === categoria).length,
  }));
  const porPiel = tiposPiel.map((tipo) => ({ tipo, total: productos.filter(({ tiposPiel: lista }) => lista.includes(tipo)).length }));
  return {
    total: productos.length,
    publicados,
    ocultos: productos.length - publicados,
    promedio,
    minimo: precios.length ? Math.min(...precios) : 0,
    maximo: precios.length ? Math.max(...precios) : 0,
    porCategoria,
    porPiel,
  };
}

function Metrica({ valor, etiqueta, icono, fondo }: { valor: string; etiqueta: string; icono: NombreIcono; fondo: string }) {
  return (
    <View style={[estilos.metrica, { backgroundColor: fondo }]} accessible accessibilityLabel={`${etiqueta}: ${valor}`}>
      <Icono nombre={icono} tamano={20} />
      <Texto variante="portada" estilo={estilos.valor}>{valor}</Texto>
      <Texto variante="pequeno" color={colores.textoSuave}>{etiqueta}</Texto>
    </View>
  );
}

function Barra({ etiqueta, total, maximo, orden }: { etiqueta: string; total: number; maximo: number; orden: number }) {
  const reducido = useReducedMotion();
  const proporcion = Math.max(maximo ? total / maximo : 0, 0.02);
  return (
    <View style={estilos.barraFila} accessible accessibilityLabel={`${etiqueta}: ${total} productos`}>
      <Texto variante="secundario" estilo={estilos.barraEtiqueta}>{etiqueta}</Texto>
      <View style={estilos.barraPista}>
        {/* La barra crece con scaleX desde la izquierda al montar, escalonada por orden. */}
        <Animated.View
          style={[
            estilos.barraRelleno,
            { transform: [{ scaleX: proporcion }] },
            !reducido && {
              animationName: { from: { transform: [{ scaleX: 0 }] }, to: { transform: [{ scaleX: proporcion }] } },
              animationDuration: 700,
              animationDelay: 200 + orden * 90,
              animationFillMode: 'both',
              animationTimingFunction: movimiento.salidaCss,
            },
          ]}
        />
      </View>
      <Texto variante="cuerpoEnfasis" estilo={estilos.barraValor}>{total}</Texto>
    </View>
  );
}

function AccesoPanel({ titulo, detalle, icono, fondo, alPresionar }: {
  titulo: string; detalle: string; icono: NombreIcono; fondo: string; alPresionar: () => void;
}) {
  const presion = useEscalaPresion();
  return (
    <Animated.View style={[estilos.flex, presion.estilo]}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${titulo}. ${detalle}`}
        onPress={alPresionar}
        onPressIn={presion.alPresionar}
        onPressOut={presion.alSoltar}
        style={[estilos.acceso, { backgroundColor: fondo }]}>
        <Icono nombre={icono} />
        <Texto variante="titulo3">{titulo}</Texto>
        <Texto variante="pequeno" color={colores.textoSuave}>{detalle}</Texto>
      </Pressable>
    </Animated.View>
  );
}

export function PanelVendedor() {
  const { chat } = useDependencias();
  const { vendedorId, productos } = useGestion();
  const { nombre } = usePerfil();
  const { top } = useSafeAreaInsets();
  const entrada = useEntrada();
  const enFoco = useIsFocused();
  const resumenes = useQuery({
    queryKey: clavesConsulta.resumenes(vendedorId),
    queryFn: () => chat.resumenes.listar(vendedorId),
    enabled: !!vendedorId,
  });

  const datos = productos.data ? calcularEstadisticas(productos.data) : null;
  const sinLeer = resumenes.data?.reduce((total, { noLeidos }) => total + noLeidos, 0) ?? 0;
  const maximoCategoria = Math.max(1, ...(datos?.porCategoria.map(({ total }) => total) ?? [1]));

  return (
    <View style={estilos.pantalla}>
    <ScrollView
      style={estilos.pantalla}
      contentContainerStyle={{ paddingTop: top + espacios.md, paddingBottom: altoNavegacion + espacios.xxl }}
      showsVerticalScrollIndicator={false}>
      <View style={estilos.contenido}>
        <Animated.View entering={entrada(0)} style={estilos.saludo}>
          <Avatar nombre={nombre} tamano={52} />
          <View style={estilos.flex}>
            <Texto variante="etiqueta" color={colores.textoSuave}>Panel del vendedor</Texto>
            <Texto variante="titulo2" numberOfLines={1}>{nombre}</Texto>
          </View>
        </Animated.View>

        <Animated.View entering={entrada(1)} style={estilos.portada}>
          <AuraFloral activo={enFoco} opacidad={0.5} desenfoque={36} manchas={[
            { color: colores.salvia, x: 0.1, y: 0.1, radio: 0.5, fase: 0 },
            { color: colores.melocoton, x: 0.95, y: 0.9, radio: 0.5, fase: 2.5 },
          ]} />
          <Texto variante="etiqueta" color={colores.salvia}>Tu vitrina hoy</Texto>
          {datos ? (
            <Texto variante="portada" color={colores.crema}>
              {datos.publicados} de {datos.total}{'\n'}
              <Texto variante="portada" color={colores.melocoton} estilo={{ fontFamily: tipografias.tituloItalica }}>productos visibles.</Texto>
            </Texto>
          ) : <Esqueleto alto={88} estilo={{ opacity: 0.3 }} />}
          <View style={estilos.portadaAcciones}>
            <Boton etiqueta="Nuevo producto" icono="mas" variante="suave" compacto alPresionar={() => router.push('/vendedor/producto/nuevo')} />
          </View>
        </Animated.View>

        {productos.isError && <EstadoError mensaje="No pudimos cargar tu inventario." reintentar={() => void productos.refetch()} />}

        {datos && (
          <>
            <Animated.View entering={entrada(2)} style={estilos.metricas}>
              <Metrica valor={String(datos.publicados)} etiqueta="Publicados" icono="ojo" fondo={colores.salviaClara} />
              <Metrica valor={String(datos.ocultos)} etiqueta="Ocultos" icono="ojoCerrado" fondo={colores.cremaProfunda} />
              <Metrica valor={String(sinLeer)} etiqueta="Mensajes sin leer" icono="chat" fondo={colores.petalo} />
            </Animated.View>

            <Animated.View entering={entrada(3)} style={estilos.tarjeta}>
              <View style={estilos.tarjetaCabecera}>
                <Texto variante="titulo3">Precios</Texto>
                <Icono nombre="etiqueta" tamano={20} color={colores.textoSuave} />
              </View>
              <View style={estilos.precios}>
                <View style={estilos.flex}>
                  <Texto variante="pequeno" color={colores.textoSuave}>Promedio</Texto>
                  <Texto variante="titulo2">{formatearPrecio(datos.promedio)}</Texto>
                </View>
                <View style={estilos.flex}>
                  <Texto variante="pequeno" color={colores.textoSuave}>Rango</Texto>
                  <Texto variante="cuerpoEnfasis">{formatearPrecio(datos.minimo)} – {formatearPrecio(datos.maximo)}</Texto>
                </View>
              </View>
            </Animated.View>

            <Animated.View entering={entrada(4)} style={estilos.tarjeta}>
              <View style={estilos.tarjetaCabecera}>
                <Texto variante="titulo3">Inventario por categoría</Texto>
                <Icono nombre="grafico" tamano={20} color={colores.textoSuave} />
              </View>
              {datos.porCategoria.map(({ categoria, total }, orden) => (
                <Barra key={categoria} etiqueta={categorias[categoria].etiqueta} total={total} maximo={maximoCategoria} orden={orden} />
              ))}
            </Animated.View>

            <Animated.View entering={entrada(5)} style={estilos.tarjeta}>
              <Texto variante="titulo3">Cobertura por tipo de piel</Texto>
              <View style={estilos.pieles}>
                {datos.porPiel.map(({ tipo, total }) => (
                  <View key={tipo} style={estilos.piel}>
                    <Texto variante="titulo2">{total}</Texto>
                    <Texto variante="pequeno" color={colores.textoSuave}>{etiquetasPiel[tipo].replace('Piel ', '')}</Texto>
                  </View>
                ))}
              </View>
            </Animated.View>
          </>
        )}

        <Animated.View entering={entrada(6)} style={estilos.accesos}>
          <AccesoPanel titulo="Productos" detalle="Buscar, editar y publicar" icono="inventario" fondo={colores.melocoton}
            alPresionar={() => router.navigate('/vendedor/productos')} />
          <AccesoPanel titulo="Bandeja" detalle={sinLeer ? `${sinLeer} sin leer` : 'Al día'} icono="chat" fondo={colores.salviaClara}
            alPresionar={() => router.push('/chat')} />
        </Animated.View>

        {resumenes.data && resumenes.data.length > 0 && (
          <Animated.View entering={entrada(7)} style={estilos.tarjeta}>
            <Texto variante="titulo3">Consultas recientes</Texto>
            {resumenes.data.slice(0, 3).map((resumen) => (
              <Pressable
                key={resumen.conversacion.id}
                accessibilityRole="link"
                accessibilityLabel={`Consulta de ${resumen.contraparte.nombre} sobre ${resumen.producto?.nombre ?? 'un producto'}`}
                onPress={() => router.push({ pathname: '/chat/[conversacionId]', params: { conversacionId: resumen.conversacion.id } })}
                style={estilos.consulta}>
                <Avatar nombre={resumen.contraparte.nombre} tamano={40} />
                <View style={estilos.flex}>
                  <Texto variante="cuerpoEnfasis" numberOfLines={1}>{resumen.contraparte.nombre}</Texto>
                  <Texto variante="pequeno" color={colores.textoSuave} numberOfLines={1}>{resumen.producto?.nombre ?? 'Producto retirado'}</Texto>
                </View>
                {resumen.ultimoMensaje && <Texto variante="pequeno" color={colores.textoSuave}>{formatearMomento(resumen.ultimoMensaje.creadoEn)}</Texto>}
                {resumen.noLeidos > 0 && <View style={estilos.punto} />}
              </Pressable>
            ))}
          </Animated.View>
        )}

        <View style={estilos.nota}>
          <Icono nombre="info" tamano={16} color={colores.textoSuave} />
          <Texto variante="pequeno" color={colores.textoSuave} estilo={estilos.flex}>
            Datos simulados. Las ventas y el stock por vendedor necesitan contratos de pedidos e inventario aún no definidos.
          </Texto>
        </View>
      </View>
    </ScrollView>
      <FranjaEstado />
    </View>
  );
}

const estilos = StyleSheet.create({
  pantalla: { flex: 1, backgroundColor: colores.crema },
  contenido: { width: '100%', maxWidth: anchoMaximo, alignSelf: 'center', paddingHorizontal: espacios.xl, gap: espacios.lg },
  flex: { flex: 1 },
  saludo: { flexDirection: 'row', alignItems: 'center', gap: espacios.sm },
  portada: { borderRadius: radios.xl, backgroundColor: colores.verdeProfundo, padding: espacios.xl, gap: espacios.xs, overflow: 'hidden' },
  portadaAcciones: { flexDirection: 'row', marginTop: espacios.sm },
  metricas: { flexDirection: 'row', gap: espacios.sm },
  metrica: { flex: 1, borderRadius: radios.lg, padding: espacios.md, gap: 2 },
  valor: { fontSize: 32, lineHeight: 38 },
  tarjeta: { borderRadius: radios.lg, backgroundColor: colores.blanco, padding: espacios.lg, gap: espacios.sm },
  tarjetaCabecera: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  precios: { flexDirection: 'row', gap: espacios.md },
  barraFila: { flexDirection: 'row', alignItems: 'center', gap: espacios.sm },
  barraEtiqueta: { width: 92 },
  barraPista: { flex: 1, height: 12, borderRadius: 6, backgroundColor: colores.cremaProfunda, overflow: 'hidden' },
  barraRelleno: { flex: 1, borderRadius: 6, backgroundColor: colores.verdeProfundo, transformOrigin: 'left' },
  barraValor: { width: 24, textAlign: 'right' },
  pieles: { flexDirection: 'row', justifyContent: 'space-between' },
  piel: { alignItems: 'center', gap: 2 },
  accesos: { flexDirection: 'row', gap: espacios.md },
  acceso: { borderRadius: radios.lg, padding: espacios.lg, gap: espacios.xs, minHeight: 128 },
  consulta: { flexDirection: 'row', alignItems: 'center', gap: espacios.sm, minHeight: 56 },
  punto: { width: 10, height: 10, borderRadius: 5, backgroundColor: colores.rosaProfundo },
  nota: { flexDirection: 'row', gap: espacios.xs, alignItems: 'flex-start' },
});
