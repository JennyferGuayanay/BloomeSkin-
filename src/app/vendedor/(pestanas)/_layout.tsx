import { router } from 'expo-router';
import { Tabs } from 'expo-router/js-tabs';

import { colores } from '@/compartido/diseno/colores';
import { type ElementoNavegacion, NavegacionInferior } from '@/compartido/presentacion/navegacion-inferior';
import { useNoLeidos } from '@/funcionalidades/chat/presentacion/usar-no-leidos';

export default function PestanasVendedor() {
  const sinLeer = useNoLeidos();
  const elementos: readonly ElementoNavegacion[] = [
    { tipo: 'pestana', ruta: 'index', etiqueta: 'Panel', icono: 'grafico' },
    { tipo: 'pestana', ruta: 'productos', etiqueta: 'Productos', icono: 'inventario' },
    { tipo: 'accion', etiqueta: 'Bandeja', icono: 'chat', insignia: sinLeer, ejecutar: () => router.push('/chat') },
    { tipo: 'pestana', ruta: 'perfil', etiqueta: 'Perfil', icono: 'persona' },
  ];

  return (
    <Tabs
      tabBar={(props) => <NavegacionInferior {...props} elementos={elementos} />}
      screenOptions={{ headerShown: false, sceneStyle: { backgroundColor: colores.crema } }}>
      <Tabs.Screen name="index" options={{ title: 'Panel' }} />
      <Tabs.Screen name="productos" options={{ title: 'Productos' }} />
      <Tabs.Screen name="perfil" options={{ title: 'Perfil' }} />
    </Tabs>
  );
}
