import { router } from 'expo-router';
import { Tabs } from 'expo-router/js-tabs';

import { colores } from '@/compartido/diseno/colores';
import { type ElementoNavegacion, NavegacionInferior } from '@/compartido/presentacion/navegacion-inferior';
import { useNoLeidos } from '@/funcionalidades/chat/presentacion/usar-no-leidos';

export default function PestanasCliente() {
  const sinLeer = useNoLeidos();
  const elementos: readonly ElementoNavegacion[] = [
    { tipo: 'pestana', ruta: 'index', etiqueta: 'Inicio', icono: 'inicio' },
    { tipo: 'pestana', ruta: 'cuestionario', etiqueta: 'Mi piel', icono: 'destellos' },
    { tipo: 'accion', etiqueta: 'Chat', icono: 'chat', insignia: sinLeer, ejecutar: () => router.push('/chat') },
    { tipo: 'pestana', ruta: 'compras', etiqueta: 'Pedidos', icono: 'pedidos' },
    { tipo: 'pestana', ruta: 'perfil', etiqueta: 'Perfil', icono: 'persona' },
  ];

  return (
    <Tabs
      tabBar={(props) => <NavegacionInferior {...props} elementos={elementos} />}
      screenOptions={{ headerShown: false, sceneStyle: { backgroundColor: colores.crema } }}>
      <Tabs.Screen name="index" options={{ title: 'Inicio' }} />
      <Tabs.Screen name="cuestionario" options={{ title: 'Mi piel' }} />
      <Tabs.Screen name="compras" options={{ title: 'Pedidos' }} />
      <Tabs.Screen name="perfil" options={{ title: 'Perfil' }} />
    </Tabs>
  );
}
