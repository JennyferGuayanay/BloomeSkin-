const hora = new Intl.DateTimeFormat('es', { hour: '2-digit', minute: '2-digit' });
const dia = new Intl.DateTimeFormat('es', { day: 'numeric', month: 'short' });

function mismoDia(a: Date, b: Date) {
  return a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
}

export function formatearHora(iso: string) {
  return hora.format(new Date(iso));
}

// Hora si es de hoy, «Ayer» o día y mes en otro caso. Para listas de conversaciones.
export function formatearMomento(iso: string, ahora = new Date()) {
  const fecha = new Date(iso);
  if (mismoDia(fecha, ahora)) return hora.format(fecha);
  const ayer = new Date(ahora);
  ayer.setDate(ahora.getDate() - 1);
  if (mismoDia(fecha, ayer)) return 'Ayer';
  return dia.format(fecha);
}

// Separador del historial: «Hoy», «Ayer» o fecha.
export function formatearDia(iso: string, ahora = new Date()) {
  const fecha = new Date(iso);
  if (mismoDia(fecha, ahora)) return 'Hoy';
  const ayer = new Date(ahora);
  ayer.setDate(ahora.getDate() - 1);
  if (mismoDia(fecha, ayer)) return 'Ayer';
  return dia.format(fecha);
}
