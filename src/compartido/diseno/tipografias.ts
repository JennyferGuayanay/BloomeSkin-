export const tipografias = {
  titulo: 'PlayfairDisplay_600SemiBold',
  tituloItalica: 'PlayfairDisplay_500Medium_Italic',
  texto: 'DMSans_400Regular',
  medio: 'DMSans_500Medium',
  enfasis: 'DMSans_600SemiBold',
} as const;

// Escala tipográfica. Los títulos editoriales usan interlineado ajustado.
export const escalaTipografica = {
  portada: { fontFamily: tipografias.titulo, fontSize: 40, lineHeight: 44, letterSpacing: -0.6 },
  titulo1: { fontFamily: tipografias.titulo, fontSize: 32, lineHeight: 37, letterSpacing: -0.4 },
  titulo2: { fontFamily: tipografias.titulo, fontSize: 24, lineHeight: 30, letterSpacing: -0.2 },
  titulo3: { fontFamily: tipografias.titulo, fontSize: 19, lineHeight: 24 },
  cuerpo: { fontFamily: tipografias.texto, fontSize: 16, lineHeight: 24 },
  cuerpoEnfasis: { fontFamily: tipografias.enfasis, fontSize: 16, lineHeight: 24 },
  secundario: { fontFamily: tipografias.texto, fontSize: 14, lineHeight: 20 },
  etiqueta: { fontFamily: tipografias.enfasis, fontSize: 12, lineHeight: 16, letterSpacing: 1.4 },
  pequeno: { fontFamily: tipografias.medio, fontSize: 12, lineHeight: 16 },
} as const;

export type VarianteTexto = keyof typeof escalaTipografica;
