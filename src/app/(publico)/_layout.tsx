import { Stack } from 'expo-router';

export default function RutasPublicas() {
  return <Stack>
    <Stack.Screen name="introduccion" options={{ title: 'Introducción' }} />
    <Stack.Screen name="acceso" options={{ title: 'Acceso' }} />
    <Stack.Screen name="registro" options={{ title: 'Registro' }} />
    <Stack.Screen name="recuperacion" options={{ title: 'Recuperación' }} />
  </Stack>;
}
