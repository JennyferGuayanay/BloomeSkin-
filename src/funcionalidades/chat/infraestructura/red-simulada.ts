import type { MonitorConexion } from '@/compartido/aplicacion/monitor-conexion';

import type { AlmacenAdjuntos, RepositorioMensajes } from '../aplicacion/repositorio-chat';
import type { SimulacionChat } from '../aplicacion/simulacion-chat';

const esperar = (milisegundos: number) => new Promise((resolver) => setTimeout(resolver, milisegundos));

// Decorador del envío simulado: añade latencia y falla sin conexión real o con el fallo
// forzado del panel de simulación. Así la interfaz recorre pendiente, enviado y error.
export function crearEnvioConRed(
  mensajes: Pick<RepositorioMensajes, 'enviarMensaje'>,
  conexion: Pick<MonitorConexion, 'estaConectado'>,
  simulacion: Pick<SimulacionChat, 'falloEnvioActivo'>,
  latencia = 650,
): Pick<RepositorioMensajes, 'enviarMensaje'> {
  return {
    async enviarMensaje(mensaje) {
      await esperar(latencia);
      if (!(await conexion.estaConectado())) throw new Error('Sin conexión. El mensaje no se envió.');
      if (simulacion.falloEnvioActivo()) throw new Error('Fallo de envío simulado.');
      return mensajes.enviarMensaje(mensaje);
    },
  };
}

// La referencia simulada es la URI local del dispositivo: solo existe en esta ejecución.
export function crearAdjuntosSimulados(conexion: Pick<MonitorConexion, 'estaConectado'>, latencia = 900): AlmacenAdjuntos {
  return {
    async subirImagen(_conversacionId, imagen) {
      await esperar(latencia);
      if (!(await conexion.estaConectado())) throw new Error('Sin conexión. La imagen no se envió.');
      return imagen.uri;
    },
    resolverImagen: (referencia) => referencia,
  };
}
