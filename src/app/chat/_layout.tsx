import { Stack } from 'expo-router';
import { useReducedMotion } from 'react-native-reanimated';

import { colores } from '@/compartido/diseno/colores';

export default function RutasChat() {
  const reducido = useReducedMotion();
  return (
    <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colores.crema }, animation: reducido ? 'fade' : 'default' }}>
      <Stack.Screen name="index" options={{ title: 'Conversaciones' }} />
      <Stack.Screen name="[conversacionId]" options={{ title: 'Chat' }} />
    </Stack>
  );
}
