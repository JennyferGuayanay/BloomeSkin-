import { Stack } from 'expo-router';
import { useReducedMotion } from 'react-native-reanimated';

import { colores } from '@/compartido/diseno/colores';

export default function RutasCliente() {
  const reducido = useReducedMotion();
  return (
    <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colores.crema } }}>
      <Stack.Screen name="(pestanas)" />
      <Stack.Screen
        name="producto/[productoId]"
        options={{ title: 'Producto', animation: reducido ? 'fade' : 'slide_from_bottom' }}
      />
    </Stack>
  );
}
