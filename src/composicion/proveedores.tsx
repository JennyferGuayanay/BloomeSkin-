import { QueryClient, QueryClientProvider, useQueryClient } from '@tanstack/react-query';
import { createContext, type PropsWithChildren, useContext, useState } from 'react';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { consumirPasoIntroduccion } from '@/compartido/presentacion/paso-introduccion';
import type { Sesion } from '@/funcionalidades/autenticacion/aplicacion/repositorio-autenticacion';
import { crearDependencias, type Dependencias } from './crear-dependencias';

const ContextoDependencias = createContext<Dependencias | null>(null);
type EstadoSesion = {
  sesion: Sesion | null;
  guardarSesion: (sesion: Sesion) => void;
  cerrarSesion: () => void;
};
const ContextoSesion = createContext<EstadoSesion | null>(null);

function ProveedorSesion({ children }: PropsWithChildren) {
  const [sesion, cambiarSesion] = useState<Sesion | null>(null);
  const consultas = useQueryClient();

  function guardarSesion(nuevaSesion: Sesion) {
    consumirPasoIntroduccion();
    cambiarSesion(nuevaSesion);
  }

  function cerrarSesion() {
    cambiarSesion(null);
    consultas.clear();
  }

  return (
    <ContextoSesion.Provider value={{ sesion, guardarSesion, cerrarSesion }}>
      {children}
    </ContextoSesion.Provider>
  );
}

export function Proveedores({ children }: PropsWithChildren) {
  const [dependencias] = useState(crearDependencias);
  const [consultas] = useState(() => new QueryClient({
    defaultOptions: {
      queries: { networkMode: 'always', retry: false, staleTime: 30_000 },
      mutations: { networkMode: 'always' },
    },
  }));

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <QueryClientProvider client={consultas}>
          <ContextoDependencias.Provider value={dependencias}>
            <ProveedorSesion>{children}</ProveedorSesion>
          </ContextoDependencias.Provider>
        </QueryClientProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}

export function useDependencias() {
  const dependencias = useContext(ContextoDependencias);
  if (!dependencias) throw new Error('Falta el proveedor de dependencias.');
  return dependencias;
}

export function useSesion() {
  const estado = useContext(ContextoSesion);
  if (!estado) throw new Error('Falta el proveedor de sesión.');
  return estado;
}
