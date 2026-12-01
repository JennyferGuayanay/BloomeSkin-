import { Stack } from 'expo-router';

export default function RutasCliente() {
  return <Stack>
    <Stack.Screen name="index" options={{ title: 'Cliente' }} />
    <Stack.Screen name="cuestionario" options={{ title: 'Tipo de piel' }} />
    <Stack.Screen name="compras" options={{ title: 'Compras' }} />
  </Stack>;
}
