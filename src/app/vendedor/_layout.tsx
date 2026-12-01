import { Stack } from 'expo-router';
import { useReducedMotion } from 'react-native-reanimated';

import { colores } from '@/compartido/diseno/colores';

export default function RutasVendedor() {
  const reducido = useReducedMotion();
  return (
    <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colores.crema }, animation: reducido ? 'fade' : 'default' }}>
      <Stack.Screen name="(pestanas)" />
      <Stack.Screen name="producto/[productoId]" options={{ title: 'Producto', animation: reducido ? 'fade' : 'slide_from_bottom' }} />
      <Stack.Screen name="editar-perfil" options={{ title: 'Editar perfil' }} />
    </Stack>
  );
}
