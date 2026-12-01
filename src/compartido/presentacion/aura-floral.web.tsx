import { StyleSheet, View } from 'react-native';

import { colores } from '@/compartido/diseno/colores';

export type Mancha = Readonly<{ color: string; x: number; y: number; radio: number; fase: number }>;

const manchasPredeterminadas: readonly Mancha[] = [
  { color: colores.petalo, x: 0.2, y: 0.25, radio: 0.42, fase: 0 },
  { color: colores.melocoton, x: 0.85, y: 0.35, radio: 0.36, fase: 2.1 },
  { color: colores.salvia, x: 0.5, y: 0.9, radio: 0.46, fase: 4.2 },
];

// Versión web estática. La exportación web valida el prototipo sin cargar CanvasKit.
export function AuraFloral({ manchas = manchasPredeterminadas, opacidad = 0.9 }: {
  activo?: boolean;
  manchas?: readonly Mancha[];
  desenfoque?: number;
  opacidad?: number;
}) {
  return (
    <View pointerEvents="none" style={[StyleSheet.absoluteFill, { opacity: opacidad, overflow: 'hidden' }]}>
      {manchas.map((mancha, indice) => {
        const diametro = `${mancha.radio * 200}%` as const;
        return (
          <View
            key={indice}
            style={{
              position: 'absolute',
              left: `${(mancha.x - mancha.radio) * 100}%`,
              top: `${(mancha.y - mancha.radio) * 100}%`,
              width: diametro,
              aspectRatio: 1,
              borderRadius: 9999,
              backgroundColor: mancha.color,
              filter: 'blur(40px)',
            }}
          />
        );
      })}
    </View>
  );
}
