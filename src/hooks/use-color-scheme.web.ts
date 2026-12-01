import { useSyncExternalStore } from 'react';
import { useColorScheme as useRNColorScheme } from 'react-native';

const suscribir = () => () => {};
const instantaneaCliente = () => true;
const instantaneaServidor = () => false;

export function useColorScheme() {
  const hidratado = useSyncExternalStore(suscribir, instantaneaCliente, instantaneaServidor);
  const esquema = useRNColorScheme();
  return hidratado ? esquema : 'light';
}
