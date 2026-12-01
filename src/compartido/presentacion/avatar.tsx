import { Image } from 'expo-image';
import { StyleSheet, View } from 'react-native';

import { colores } from '@/compartido/diseno/colores';
import { Texto } from './texto';

const fondos = [colores.petalo, colores.salvia, colores.melocoton, colores.salviaClara] as const;

// Inicial sobre un color estable por persona. Sustituye a la foto de perfil mientras no existan.
export function Avatar({ nombre, tamano = 48, conectado, foto }: { nombre: string; tamano?: number; conectado?: boolean; foto?: string }) {
  const inicial = nombre.trim().charAt(0).toUpperCase() || '·';
  const indice = Array.from(nombre).reduce((suma, letra) => suma + letra.charCodeAt(0), 0) % fondos.length;
  return (
    <View
      importantForAccessibility="no-hide-descendants"
      style={[estilos.base, { width: tamano, height: tamano, borderRadius: tamano / 2, backgroundColor: fondos[indice] }]}>
      {foto ? <Image source={foto} cachePolicy="memory" style={{ width: tamano, height: tamano, borderRadius: tamano / 2 }} />
        : <Texto variante="titulo3" allowFontScaling={false} estilo={{ fontSize: tamano * 0.42, lineHeight: tamano * 0.5 }}>{inicial}</Texto>}
      {conectado !== undefined && (
        <View style={[estilos.punto, { backgroundColor: conectado ? colores.exito : colores.borde }]} />
      )}
    </View>
  );
}

const estilos = StyleSheet.create({
  base: { alignItems: 'center', justifyContent: 'center' },
  punto: {
    position: 'absolute',
    right: 0,
    bottom: 0,
    width: 14,
    height: 14,
    borderRadius: 7,
    borderWidth: 2.5,
    borderColor: colores.crema,
  },
});
