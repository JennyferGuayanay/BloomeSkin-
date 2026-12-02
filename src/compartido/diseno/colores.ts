// Valores del tema nativo. Los mismos colores están disponibles en global.css.
// Identidad lavanda y rosa pastel con acciones en degradado morado.
// Los nombres históricos se conservan para no tocar las pantallas que ya los consumen:
// `verdeProfundo` es ahora el ciruela del texto principal y `crema` el fondo lavanda.
export const colores = {
  crema: '#F8F2FA',
  salvia: '#EEDFF3',
  petalo: '#F7E3EC',
  verdeProfundo: '#291333',
  melocoton: '#F3DDF0',

  // Acciones y selección.
  morado: '#9945AD',
  moradoClaro: '#BE65CF',
  lavanda: '#EEDFF3',
  rosaPastel: '#F7E3EC',
  tarjeta: '#FFF9FD',

  // Derivados de la paleta base.
  blanco: '#FFFFFF',
  cremaProfunda: '#F1E6F6',
  salviaClara: '#F4EBF7',
  petaloIntenso: '#E8BFD9',
  rosaProfundo: '#9945AD',
  melocotonIntenso: '#DDB4E6',
  verdeNoche: '#3A1A47',
  textoSuave: '#6B5574',
  textoTenue: '#9A87A2',
  borde: '#EADCF0',
  error: '#B0384A',
  errorFondo: '#FBE8EC',
  exito: '#3E7B5A',
} as const;

// Degradado de los botones principales y mensajes enviados.
export const degradadoPrincipal = [colores.morado, colores.moradoClaro] as const;

export type Color = (typeof colores)[keyof typeof colores];
