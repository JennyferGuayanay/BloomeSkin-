// Controles exclusivos del prototipo. La composición los expone solo con adaptadores simulados,
// para revisar en un único dispositivo los estados que en producción genera la otra persona.
export interface SimulacionChat {
  simularContraparte(
    conversacionId: string,
    participanteId: string,
    estado: Readonly<{ conectado: boolean; escribiendo: boolean }>,
  ): void;
  cambiarFalloEnvio(activo: boolean): void;
  falloEnvioActivo(): boolean;
}
