import { Image } from 'expo-image';
import type { ReactNode } from 'react';
import { StyleSheet, View, type ViewStyle } from 'react-native';

import { colores } from '@/compartido/diseno/colores';
import { Icono } from '@/compartido/presentacion/icono';
import { Texto } from '@/compartido/presentacion/texto';
import type { Producto } from '../dominio/producto';
import { categorias, fotografias, type PaletaEnvase, paletaDe } from './apariencia-producto';

function Brillo({ alto }: { alto: number }) {
  return <View style={[estilos.brillo, { width: alto * 0.035, borderRadius: alto }]} />;
}

function Etiqueta({ producto, paleta, alto, ancho }: { producto: Producto; paleta: PaletaEnvase; alto: number; ancho: number }) {
  const iniciales = producto.marca.split(' ').filter((p) => p.length > 2).map((p) => p[0]).join('').slice(0, 2);
  return (
    <View style={[estilos.etiqueta, { width: ancho, gap: alto * 0.012 }]}>
      <Texto
        variante="titulo3"
        color={paleta.tinta}
        allowFontScaling={false}
        estilo={{ fontSize: alto * 0.085, lineHeight: alto * 0.1 }}>
        {iniciales}
      </Texto>
      <View style={{ width: ancho * 0.4, height: Math.max(1, alto * 0.006), backgroundColor: paleta.tinta, opacity: 0.5 }} />
    </View>
  );
}

export function IlustracionProducto({ producto, alto, ancho, cubrir = false, decorativa = false }: {
  producto: Producto; alto: number; ancho?: number; cubrir?: boolean; decorativa?: boolean;
}) {
  const foto = producto.fotoUri ?? fotografias[producto.id];
  if (foto) {
    return <Image source={foto} contentFit={cubrir ? 'cover' : 'contain'} cachePolicy="memory-disk" recyclingKey={producto.id}
      transition={180} accessibilityLabel={`Fotografía de ${producto.nombre}`}
      style={{ width: ancho ?? alto * 0.9, height: alto }} accessibilityIgnoresInvertColors />;
  }
  if (!decorativa) {
    return (
      <View style={[estilos.sinFoto, { width: alto * 0.9, height: alto }]}>
        <Icono nombre={categorias[producto.categoria].icono} tamano={alto * 0.33} color={colores.textoSuave} />
      </View>
    );
  }

  const paleta = paletaDe(producto);
  const h = alto;
  const caja = (estilo: ViewStyle) => estilo;
  let envase: ReactNode;

  switch (producto.categoria) {
    case 'limpieza':
      envase = (
        <>
          <View style={caja({ width: h * 0.4, height: h * 0.045, borderRadius: 2, backgroundColor: paleta.tapa, opacity: 0.85 })} />
          <View style={caja({ width: h * 0.38, height: h * 0.6, backgroundColor: paleta.cuerpo, borderTopLeftRadius: h * 0.02, borderTopRightRadius: h * 0.02, borderBottomLeftRadius: h * 0.09, borderBottomRightRadius: h * 0.09, alignItems: 'center', justifyContent: 'center' })}>
            <Brillo alto={h * 0.5} />
            <Etiqueta producto={producto} paleta={paleta} alto={h} ancho={h * 0.3} />
          </View>
          <View style={caja({ width: h * 0.24, height: h * 0.15, marginTop: -h * 0.01, borderBottomLeftRadius: h * 0.04, borderBottomRightRadius: h * 0.04, borderTopLeftRadius: h * 0.01, borderTopRightRadius: h * 0.01, backgroundColor: paleta.tapa })} />
        </>
      );
      break;
    case 'tratamiento':
      envase = (
        <>
          <View style={caja({ width: h * 0.11, height: h * 0.15, borderTopLeftRadius: h, borderTopRightRadius: h, borderBottomLeftRadius: h * 0.02, borderBottomRightRadius: h * 0.02, backgroundColor: paleta.tapa })} />
          <View style={caja({ width: h * 0.2, height: h * 0.12, borderRadius: h * 0.025, backgroundColor: colores.verdeNoche, opacity: 0.9 })} />
          <View style={caja({ width: h * 0.36, height: h * 0.5, marginTop: -h * 0.01, borderRadius: h * 0.07, borderTopLeftRadius: h * 0.05, borderTopRightRadius: h * 0.05, backgroundColor: paleta.cuerpo, alignItems: 'center', justifyContent: 'center' })}>
            <Brillo alto={h * 0.4} />
            <Etiqueta producto={producto} paleta={paleta} alto={h} ancho={h * 0.28} />
          </View>
        </>
      );
      break;
    case 'hidratacion':
      envase = (
        <>
          <View style={caja({ width: h * 0.6, height: h * 0.18, borderRadius: h * 0.045, backgroundColor: paleta.tapa })} />
          <View style={caja({ width: h * 0.56, height: h * 0.36, marginTop: -h * 0.01, borderTopLeftRadius: h * 0.02, borderTopRightRadius: h * 0.02, borderBottomLeftRadius: h * 0.12, borderBottomRightRadius: h * 0.12, backgroundColor: paleta.cuerpo, alignItems: 'center', justifyContent: 'center' })}>
            <Brillo alto={h * 0.26} />
            <Etiqueta producto={producto} paleta={paleta} alto={h} ancho={h * 0.4} />
          </View>
        </>
      );
      break;
    case 'proteccion':
      envase = (
        <>
          <View style={estilos.fila}>
            <View style={caja({ width: h * 0.13, height: h * 0.1, borderRadius: h * 0.02, backgroundColor: paleta.tapa })} />
            <View style={caja({ width: h * 0.1, height: h * 0.04, borderRadius: h * 0.01, backgroundColor: paleta.tapa, marginTop: h * 0.015 })} />
          </View>
          <View style={caja({ width: h * 0.2, height: h * 0.06, backgroundColor: paleta.tapa, opacity: 0.8 })} />
          <View style={caja({ width: h * 0.32, height: h * 0.6, borderRadius: h * 0.15, backgroundColor: paleta.cuerpo, alignItems: 'center', justifyContent: 'center' })}>
            <Brillo alto={h * 0.46} />
            <Etiqueta producto={producto} paleta={paleta} alto={h} ancho={h * 0.24} />
          </View>
        </>
      );
      break;
  }

  return (
    <View
      accessible
      accessibilityRole="image"
      accessibilityLabel={`Envase ilustrado de ${producto.nombre}`}
      style={{ height: h, alignItems: 'center', justifyContent: 'flex-end' }}>
      {envase}
      <View style={{ width: h * 0.5, height: h * 0.04, marginTop: h * 0.02, borderRadius: h, backgroundColor: colores.verdeNoche, opacity: 0.08 }} />
    </View>
  );
}

const estilos = StyleSheet.create({
  sinFoto: { alignItems: 'center', justifyContent: 'center' },
  brillo: { position: 'absolute', left: '14%', top: '12%', bottom: '12%', backgroundColor: '#FFFFFF', opacity: 0.38 },
  etiqueta: { alignItems: 'center' },
  fila: { flexDirection: 'row', alignItems: 'flex-start', marginLeft: '10%' },
});
