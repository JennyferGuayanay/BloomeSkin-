import type { TipoPiel } from '../dominio/tipo-piel';

export type OpcionPregunta = Readonly<{ texto: string; tipo: TipoPiel }>;
export type PreguntaPiel = Readonly<{ id: string; enunciado: string; ayuda: string; opciones: readonly OpcionPregunta[] }>;

// Contenido orientativo del prototipo. Cada opción suma un punto al tipo de piel que describe;
// la evaluación (evaluarPiel) decide el resultado y las recomendaciones.
export const preguntasPiel: readonly PreguntaPiel[] = [
  {
    id: 'despues-limpieza',
    enunciado: '¿Cómo se siente tu piel una hora después de lavarla, sin aplicar nada?',
    ayuda: 'Piensa en un día normal, sin maquillaje.',
    opciones: [
      { texto: 'Tirante o áspera', tipo: 'seca' },
      { texto: 'Brillante en todo el rostro', tipo: 'grasa' },
      { texto: 'Brillante solo en frente, nariz y mentón', tipo: 'mixta' },
      { texto: 'Cómoda y equilibrada', tipo: 'normal' },
      { texto: 'Enrojecida o con picor', tipo: 'sensible' },
    ],
  },
  {
    id: 'mediodia',
    enunciado: 'A mediodía, ¿cómo luce tu rostro?',
    ayuda: 'Observa tu piel con luz natural.',
    opciones: [
      { texto: 'Opaco, con zonas que se descaman', tipo: 'seca' },
      { texto: 'Con brillo evidente', tipo: 'grasa' },
      { texto: 'Brillo en la zona T y mejillas normales', tipo: 'mixta' },
      { texto: 'Casi igual que por la mañana', tipo: 'normal' },
      { texto: 'Con rojeces que aparecen y desaparecen', tipo: 'sensible' },
    ],
  },
  {
    id: 'poros',
    enunciado: '¿Cómo describirías tus poros?',
    ayuda: 'Mírate en un espejo a un brazo de distancia.',
    opciones: [
      { texto: 'Casi invisibles', tipo: 'seca' },
      { texto: 'Visibles en todo el rostro', tipo: 'grasa' },
      { texto: 'Visibles en nariz y frente', tipo: 'mixta' },
      { texto: 'Pequeños y uniformes', tipo: 'normal' },
      { texto: 'Me preocupa más la irritación que los poros', tipo: 'sensible' },
    ],
  },
  {
    id: 'productos-nuevos',
    enunciado: '¿Cómo reacciona tu piel a un producto nuevo?',
    ayuda: 'Recuerda la última vez que cambiaste de crema.',
    opciones: [
      { texto: 'Siempre pide más hidratación', tipo: 'seca' },
      { texto: 'Le salen granitos con texturas densas', tipo: 'grasa' },
      { texto: 'Depende de la zona del rostro', tipo: 'mixta' },
      { texto: 'Rara vez reacciona', tipo: 'normal' },
      { texto: 'Arde, pica o se enrojece con facilidad', tipo: 'sensible' },
    ],
  },
  {
    id: 'objetivo',
    enunciado: 'Al final del día, ¿qué te gustaría sentir?',
    ayuda: 'Elige lo que más se parezca a tu objetivo.',
    opciones: [
      { texto: 'Confort y nutrición', tipo: 'seca' },
      { texto: 'Frescura sin brillo', tipo: 'grasa' },
      { texto: 'Equilibrio entre zonas', tipo: 'mixta' },
      { texto: 'Mantener lo que ya funciona', tipo: 'normal' },
      { texto: 'Calma y menos rojeces', tipo: 'sensible' },
    ],
  },
];

// Orientación cosmética general. No sustituye la valoración de un profesional de la salud.
export const descripcionesPiel: Record<TipoPiel, Readonly<{ titulo: string; texto: string; consejo: string }>> = {
  seca: {
    titulo: 'Tiende a ser seca',
    texto: 'Tu piel parece pedir más confort e hidratación a lo largo del día.',
    consejo: 'Prioriza limpiadores suaves y capas hidratantes con ceramidas o ácido hialurónico.',
  },
  grasa: {
    titulo: 'Tiende a ser grasa',
    texto: 'Tu piel parece producir brillo con facilidad en todo el rostro.',
    consejo: 'Busca texturas ligeras en gel y no olvides hidratar aunque haya brillo.',
  },
  mixta: {
    titulo: 'Tiende a ser mixta',
    texto: 'Tu zona T y tus mejillas parecen comportarse de forma distinta.',
    consejo: 'Combina texturas ligeras en la zona T con más hidratación en las mejillas.',
  },
  normal: {
    titulo: 'Tiende a estar equilibrada',
    texto: 'Tu piel parece sentirse cómoda la mayor parte del tiempo.',
    consejo: 'Mantén una rutina sencilla: limpieza suave, hidratación y protección solar.',
  },
  sensible: {
    titulo: 'Tiende a ser sensible',
    texto: 'Tu piel parece reaccionar con facilidad a cambios o productos nuevos.',
    consejo: 'Introduce un producto a la vez y elige fórmulas calmantes y sin fragancia.',
  },
};
