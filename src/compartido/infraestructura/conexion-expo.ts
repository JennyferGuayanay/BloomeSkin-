import * as Network from 'expo-network';

import type { MonitorConexion } from '../aplicacion/monitor-conexion';

// isInternetReachable puede llegar indefinido mientras el sistema valida la red.
function hayConexion(estado: Network.NetworkState) {
  return estado.isConnected !== false && estado.isInternetReachable !== false;
}

export function crearConexionExpo(): MonitorConexion {
  return {
    async estaConectado() {
      return hayConexion(await Network.getNetworkStateAsync());
    },
    observar(recibir) {
      const suscripcion = Network.addNetworkStateListener((estado) => recibir(hayConexion(estado)));
      return () => suscripcion.remove();
    },
  };
}
