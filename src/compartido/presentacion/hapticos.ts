import * as Haptics from 'expo-haptics';

// Un háptico por acción del usuario, siempre acompañado de una señal visual.
// Los errores se ignoran porque muchos dispositivos Android no tienen motor háptico.
function ejecutar(accion: () => Promise<void>) {
  accion().catch(() => {});
}

export const hapticos = {
  seleccion: () => ejecutar(() => Haptics.selectionAsync()),
  ligero: () => ejecutar(() => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light)),
  medio: () => ejecutar(() => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium)),
  exito: () => ejecutar(() => Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success)),
  error: () => ejecutar(() => Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error)),
};
