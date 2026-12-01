import { Redirect } from 'expo-router';

import { useSesion } from '@/composicion/proveedores';

export default function Inicio() {
  const { sesion, restaurando } = useSesion();
  if (restaurando) return null;
  if (!sesion) return <Redirect href="/introduccion" />;
  return <Redirect href={sesion.rol === 'cliente' ? '/cliente' : '/vendedor'} />;
}
