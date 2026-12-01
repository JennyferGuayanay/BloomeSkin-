import { QueryClient, QueryClientProvider, useQueryClient } from '@tanstack/react-query';
import { createContext, type PropsWithChildren, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { consumirPasoIntroduccion } from '@/compartido/presentacion/paso-introduccion';
import { clavesConsulta } from '@/compartido/presentacion/claves-consulta';
import type { Mensaje } from '@/funcionalidades/chat/dominio/conversacion';
import type { Sesion } from '@/funcionalidades/autenticacion/aplicacion/repositorio-autenticacion';
import { crearDependencias, type Dependencias } from './crear-dependencias';

const ContextoDependencias = createContext<Dependencias | null>(null);
type EstadoSesion = {
  sesion: Sesion | null;
  restaurando: boolean;
  guardarSesion: (sesion: Sesion) => void;
  cerrarSesion: () => Promise<void>;
};
const ContextoSesion = createContext<EstadoSesion | null>(null);

function ProveedorSesion({ children }: PropsWithChildren) {
  const [sesion, cambiarSesion] = useState<Sesion | null>(null);
  const { autenticacionPersistente, chat, conexion } = useDependencias();
  const [restaurando, cambiarRestaurando] = useState(!!autenticacionPersistente);
  const consultas = useQueryClient();
  const participanteActual = useRef<string | null>(null);

  const aplicarSesion = useCallback((actual: Sesion | null) => {
    const participante = actual?.id ?? null;
    if (participanteActual.current && participanteActual.current !== participante) consultas.clear();
    participanteActual.current = participante;
    cambiarSesion(actual);
  }, [consultas]);

  const guardarSesion = useCallback((nuevaSesion: Sesion) => {
    consumirPasoIntroduccion();
    aplicarSesion(nuevaSesion);
  }, [aplicarSesion]);

  async function cerrarSesion() {
    await autenticacionPersistente?.cerrarSesion();
    aplicarSesion(null);
  }

  useEffect(() => {
    if (!autenticacionPersistente) return;
    let vigente = true;
    let cambios = 0;
    const observar = autenticacionPersistente.observarSesion((actual) => {
      if (!vigente) return;
      cambios++;
      aplicarSesion(actual);
    });
    const restaurar = () => {
      const turno = cambios;
      return autenticacionPersistente.restaurarSesion().then((actual) => {
        if (vigente && turno === cambios && !participanteActual.current) aplicarSesion(actual);
      }).catch(() => {});
    };
    void restaurar().finally(() => { if (vigente) cambiarRestaurando(false); });
    const cancelarConexion = conexion.observar((conectado) => {
      if (conectado && !participanteActual.current) void restaurar();
    });
    return () => { vigente = false; observar(); cancelarConexion(); };
  }, [aplicarSesion, autenticacionPersistente, conexion]);

  const id = sesion?.id;
  useEffect(() => {
    if (!id) return;
    const actualizar = () => void consultas.invalidateQueries({ queryKey: clavesConsulta.conversaciones(id) });
    const cancelarBandeja = chat.observarBandeja?.(actualizar);
    const cancelarCola = chat.cola?.activar(id, (mensaje) => {
      consultas.setQueryData<readonly Mensaje[]>(clavesConsulta.mensajes(mensaje.conversacionId, id), (actual) =>
        actual?.some(({ id }) => id === mensaje.id) ? actual : [...(actual ?? []), mensaje]);
      actualizar();
    });
    return () => { cancelarBandeja?.(); cancelarCola?.(); };
  }, [chat, consultas, id]);

  return (
    <ContextoSesion.Provider value={{ sesion, guardarSesion, cerrarSesion, restaurando }}>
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
