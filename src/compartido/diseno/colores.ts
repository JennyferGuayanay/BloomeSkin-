// Valores del tema nativo. Los mismos colores están disponibles en global.css.
// La paleta base es la identidad de marca. Los tonos derivados resuelven contraste,
// estados y superficies sin introducir colores ajenos a la marca.
export const colores = {
  crema: '#FFF9F2',
  salvia: '#C5D9C2',
  petalo: '#F4DCE5',
  verdeProfundo: '#354D40',
  melocoton: '#F5D5BE',

  // Derivados de la paleta base.
  blanco: '#FFFFFF',
  cremaProfunda: '#F6EDE1',
  salviaClara: '#E3EDE1',
  petaloIntenso: '#E7B6C8',
  rosaProfundo: '#B9587C',
  melocotonIntenso: '#EDB894',
  verdeNoche: '#22342B',
  textoSuave: '#5C7065',
  textoTenue: '#7E8F85',
  borde: '#E6DCCD',
  error: '#A8433F',
  errorFondo: '#FBE9E6',
  exito: '#3E6B4F',
} as const;

export type Color = (typeof colores)[keyof typeof colores];
