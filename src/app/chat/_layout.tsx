import { Stack } from 'expo-router';

export default function RutasChat() {
  return <Stack>
    <Stack.Screen name="index" options={{ title: 'Bandeja' }} />
    <Stack.Screen name="[conversacionId]" options={{ title: 'Chat' }} />
  </Stack>;
}
