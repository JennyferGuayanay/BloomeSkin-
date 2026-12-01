import { useEffect, useState } from 'react';

import { useDependencias } from '@/composicion/proveedores';

// Estado real de la red del dispositivo (expo-network) a través del contrato MonitorConexion.
export function useConexion() {
  const { conexion } = useDependencias();
  const [conectado, cambiarConectado] = useState(true);

  useEffect(() => {
    let vigente = true;
    conexion.estaConectado().then((valor) => vigente && cambiarConectado(valor)).catch(() => {});
    const cancelar = conexion.observar(cambiarConectado);
    return () => {
      vigente = false;
      cancelar();
    };
  }, [conexion]);

  return conectado;
}
