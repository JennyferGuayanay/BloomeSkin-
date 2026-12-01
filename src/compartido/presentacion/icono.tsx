import { SymbolView } from 'expo-symbols';
import type { ComponentProps } from 'react';
import { View, type StyleProp, type ViewStyle } from 'react-native';

import { colores } from '@/compartido/diseno/colores';

type NombreSimbolo = Exclude<ComponentProps<typeof SymbolView>['name'], string>;

// SF Symbols en iOS y Material Symbols en Android y web, con el mismo nombre semántico.
const simbolos = {
  inicio: { ios: 'house', android: 'home', web: 'home' },
  buscar: { ios: 'magnifyingglass', android: 'search', web: 'search' },
  corazon: { ios: 'heart', android: 'favorite', web: 'favorite' },
  bolsa: { ios: 'bag', android: 'shopping_bag', web: 'shopping_bag' },
  chat: { ios: 'bubble.left.and.bubble.right', android: 'forum', web: 'forum' },
  destellos: { ios: 'sparkles', android: 'auto_awesome', web: 'auto_awesome' },
  pedidos: { ios: 'shippingbox', android: 'package_2', web: 'package_2' },
  atras: { ios: 'chevron.left', android: 'arrow_back', web: 'arrow_back' },
  adelante: { ios: 'arrow.right', android: 'arrow_forward', web: 'arrow_forward' },
  cerrar: { ios: 'xmark', android: 'close', web: 'close' },
  ojo: { ios: 'eye', android: 'visibility', web: 'visibility' },
  ojoCerrado: { ios: 'eye.slash', android: 'visibility_off', web: 'visibility_off' },
  correo: { ios: 'envelope', android: 'mail', web: 'mail' },
  candado: { ios: 'lock', android: 'lock', web: 'lock' },
  check: { ios: 'checkmark', android: 'check', web: 'check' },
  alerta: { ios: 'exclamationmark.circle', android: 'error', web: 'error' },
  hoja: { ios: 'leaf', android: 'eco', web: 'eco' },
  gota: { ios: 'drop', android: 'water_drop', web: 'water_drop' },
  sol: { ios: 'sun.max', android: 'light_mode', web: 'light_mode' },
  espuma: { ios: 'bubbles.and.sparkles', android: 'soap', web: 'soap' },
  ciencia: { ios: 'flask', android: 'science', web: 'science' },
  salir: { ios: 'rectangle.portrait.and.arrow.right', android: 'logout', web: 'logout' },
  mas: { ios: 'plus', android: 'add', web: 'add' },
  persona: { ios: 'person', android: 'person', web: 'person' },
  tienda: { ios: 'storefront', android: 'storefront', web: 'storefront' },
  basura: { ios: 'trash', android: 'delete', web: 'delete' },
  menos: { ios: 'minus', android: 'remove', web: 'remove' },
  imagen: { ios: 'photo.badge.plus', android: 'add_photo_alternate', web: 'add_photo_alternate' },
  enviar: { ios: 'arrow.up', android: 'arrow_upward', web: 'arrow_upward' },
  emoji: { ios: 'face.smiling', android: 'mood', web: 'mood' },
  sinConexion: { ios: 'wifi.slash', android: 'wifi_off', web: 'wifi_off' },
  reloj: { ios: 'clock', android: 'schedule', web: 'schedule' },
  leido: { ios: 'checkmark.circle.fill', android: 'done_all', web: 'done_all' },
  reintentar: { ios: 'arrow.clockwise', android: 'refresh', web: 'refresh' },
  editar: { ios: 'pencil', android: 'edit', web: 'edit' },
  filtro: { ios: 'line.3.horizontal.decrease', android: 'tune', web: 'tune' },
  grafico: { ios: 'chart.bar', android: 'bar_chart', web: 'bar_chart' },
  etiqueta: { ios: 'tag', android: 'sell', web: 'sell' },
  info: { ios: 'info.circle', android: 'info', web: 'info' },
  inventario: { ios: 'archivebox', android: 'inventory_2', web: 'inventory_2' },
  recibo: { ios: 'list.bullet.rectangle', android: 'receipt_long', web: 'receipt_long' },
} as const satisfies Record<string, NombreSimbolo>;

export type NombreIcono = keyof typeof simbolos;

export function Icono({ nombre, tamano = 22, color = colores.verdeProfundo, estilo }: {
  nombre: NombreIcono;
  tamano?: number;
  color?: string;
  estilo?: StyleProp<ViewStyle>;
}) {
  return (
    <View style={estilo} importantForAccessibility="no-hide-descendants" accessibilityElementsHidden aria-hidden>
      <SymbolView name={simbolos[nombre]} size={tamano} tintColor={color} />
    </View>
  );
}
