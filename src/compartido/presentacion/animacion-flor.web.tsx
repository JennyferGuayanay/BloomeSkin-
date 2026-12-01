import { View } from 'react-native';

import { colores } from '@/compartido/diseno/colores';

// La web no incluye el reproductor Lottie (@lottiefiles/dotlottie-react).
// Se dibuja la misma flor de forma estática para validar la composición.
export function AnimacionFlor({ tamano = 160 }: { tamano?: number; bucle?: boolean; activo?: boolean }) {
  const escala = tamano / 200;
  const petalo = (angulo: number, distancia: number, ancho: number, alto: number, color: string) => (
    <View
      key={`${angulo}-${distancia}`}
      style={{
        position: 'absolute',
        left: 100 * escala - (ancho * escala) / 2,
        top: 100 * escala - (alto * escala) / 2,
        width: ancho * escala,
        height: alto * escala,
        borderRadius: 999,
        backgroundColor: color,
        transform: [{ rotate: `${angulo}deg` }, { translateY: -distancia * escala }],
      }}
    />
  );
  return (
    <View importantForAccessibility="no-hide-descendants" style={{ width: tamano, height: tamano }}>
      <View style={{ position: 'absolute', inset: 8 * escala, borderRadius: 999, backgroundColor: colores.petalo, opacity: 0.55 }} />
      {[0, 72, 144, 216, 288].map((a) => petalo(a, 44, 44, 72, colores.petaloIntenso))}
      {[36, 108, 180, 252, 324].map((a) => petalo(a, 26, 26, 42, colores.melocoton))}
      <View style={{ position: 'absolute', left: 85 * escala, top: 85 * escala, width: 30 * escala, height: 30 * escala, borderRadius: 999, backgroundColor: colores.verdeProfundo }} />
    </View>
  );
}
