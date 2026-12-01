import { Stack } from 'expo-router';
import { useReducedMotion } from 'react-native-reanimated';

import { colores } from '@/compartido/diseno/colores';

export default function RutasPublicas() {
  const reducido = useReducedMotion();
  return (
    <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colores.crema }, animation: reducido ? 'fade' : 'default' }}>
      <Stack.Screen name="introduccion" options={{ title: 'Introducción', animation: 'fade' }} />
      <Stack.Screen name="acceso" options={{ title: 'Iniciar sesión', animation: 'fade' }} />
      <Stack.Screen name="registro" options={{ title: 'Crear cuenta' }} />
      <Stack.Screen name="recuperacion" options={{ title: 'Recuperar contraseña' }} />
    </Stack>
  );
}
