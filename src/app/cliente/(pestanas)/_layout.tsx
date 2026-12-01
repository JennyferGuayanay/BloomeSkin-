import { router } from 'expo-router';
import { Tabs } from 'expo-router/js-tabs';

import { colores } from '@/compartido/diseno/colores';
import { tipografias } from '@/compartido/diseno/tipografias';
import {
  altoNavegacion,
  type ElementoNavegacion,
  NavegacionInferior,
} from '@/compartido/presentacion/navegacion-inferior';

const elementos: readonly ElementoNavegacion[] = [
  { tipo: 'pestana', ruta: 'index', etiqueta: 'Inicio', icono: 'inicio' },
  { tipo: 'pestana', ruta: 'cuestionario', etiqueta: 'Mi piel', icono: 'destellos' },
  { tipo: 'accion', etiqueta: 'Chat', icono: 'chat', ejecutar: () => router.push('/chat') },
  { tipo: 'pestana', ruta: 'compras', etiqueta: 'Pedidos', icono: 'pedidos' },
];

const conCabecera = {
  headerShown: true,
  headerStyle: { backgroundColor: colores.crema },
  headerShadowVisible: false,
  headerTitleStyle: { fontFamily: tipografias.titulo, fontSize: 22, color: colores.verdeProfundo },
  sceneStyle: { backgroundColor: colores.crema, paddingBottom: altoNavegacion },
} as const;

export default function PestanasCliente() {
  return (
    <Tabs
      tabBar={(props) => <NavegacionInferior {...props} elementos={elementos} />}
      screenOptions={{ headerShown: false, sceneStyle: { backgroundColor: colores.crema } }}>
      <Tabs.Screen name="index" options={{ title: 'Inicio' }} />
      <Tabs.Screen name="cuestionario" options={{ title: 'Mi piel', ...conCabecera }} />
      <Tabs.Screen name="compras" options={{ title: 'Pedidos', ...conCabecera }} />
    </Tabs>
  );
}
