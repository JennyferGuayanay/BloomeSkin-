import type { ConsultaFichaProducto, GestionFichaProducto } from '../aplicacion/repositorio-catalogo';
import type { FichaProducto } from '../dominio/ficha-producto';

type FilaFicha = readonly [descripcion: string, ingredientes: readonly string[], modoUso: string, contenido: string];

// Fichas alineadas con los identificadores de catalogo-simulado.ts.
const fichasIniciales: readonly FilaFicha[] = [
  ['Gel limpiador de pH bajo que retira las impurezas de la limpieza diaria.',
    ['Aceite de árbol de té', 'Betaína salicilato', 'Alantoína'],
    'Masajea sobre la piel húmeda y enjuaga con agua tibia.', '150 ml'],
  ['Aceite limpiador que emulsiona con agua y ayuda a retirar maquillaje y protector solar.',
    ['Houttuynia cordata', 'Aceite de jojoba'],
    'Masajea sobre la piel seca, emulsiona con agua y enjuaga.', '200 ml'],
  ['Tónico acuoso con 77 % de heartleaf para una hidratación ligera tras la limpieza.',
    ['Houttuynia cordata', 'Glicerina', 'Pantenol', 'Ácido hialurónico'],
    'Aplica con las yemas de los dedos o un disco de algodón tras la limpieza.', '250 ml'],
  ['Ampolla ligera de centella de Madagascar para hidratar y reconfortar la piel.',
    ['Extracto de Centella asiatica'],
    'Reparte unas gotas sobre el rostro y da toques suaves hasta que se absorban.', '100 ml'],
  ['Sérum acuoso que ayuda a reducir el aspecto del brillo y a mejorar la apariencia de la textura.',
    ['Niacinamida al 10 %', 'Zinc PCA al 1 %'],
    'Aplica unas gotas sobre el rostro por la mañana y por la noche.', '30 ml'],
  ['Sérum hidratante con formas de ácido hialurónico de distintos pesos moleculares y ceramidas.',
    ['Ácido hialurónico', 'Pantenol (provitamina B5)', 'Ceramidas'],
    'Aplica unas gotas antes de la crema por la mañana o por la noche.', '30 ml'],
  ['Ampolla de textura lechosa con emolientes que ayudan a mantener la hidratación.',
    ['Fermento de leche de soja', 'Escualano', 'Aceite de salvado de arroz', 'Ceramidas'],
    'Después del tónico, distribuye unas gotas y aplica tu hidratante.', '40 ml'],
  ['Sérum de textura ligera con propóleo y niacinamida para un acabado luminoso.',
    ['Extracto de propóleo al 60 %', 'Niacinamida al 2 %', 'Betaína salicilato'],
    'Aplica unas gotas y da toques suaves para favorecer la absorción.', '30 ml'],
  ['Esencia ligera con filtrado de secreción de caracol para hidratar y suavizar la piel.',
    ['Filtrado de secreción de caracol', 'Hialuronato de sodio', 'Pantenol'],
    'Después de limpiar y tonificar, extiende una pequeña cantidad con toques suaves.', '100 ml'],
  ['Protector solar facial SPF50+ PA++++ de textura ligera, con centella y ácido hialurónico.',
    ['Filtros UV', 'Extracto de Centella asiatica', 'Ácido hialurónico'],
    'Distribuye uniformemente como último paso de la rutina de día y reaplica según el envase.', '50 ml'],
  ['Protector solar en crema SPF50+ PA++++ con extracto de arroz y acabado hidratante.',
    ['Filtros UV', 'Extracto de arroz', 'Niacinamida'],
    'Distribuye uniformemente en las zonas expuestas como último paso de la rutina de día.', '50 ml'],
  ['Tónico lechoso hidratante con salvado de arroz, niacinamida y ceramida.',
    ['Extracto de salvado de arroz', 'Niacinamida al 2 %', 'Pantenol', 'Ceramida NP'],
    'Tras la limpieza, aplica un poco de tónico con las palmas y da toques suaves.', '150 ml'],
];

function copiarFicha(ficha: FichaProducto): FichaProducto {
  return { ...ficha, ingredientes: [...ficha.ingredientes] };
}

export function crearFichasSimuladas(): ConsultaFichaProducto & GestionFichaProducto {
  const fichas = new Map<string, FichaProducto>(fichasIniciales.map(([descripcion, ingredientes, modoUso, contenido], indice) => {
    const productoId = `producto-${indice + 1}`;
    return [productoId, { productoId, descripcion, ingredientes, modoUso, contenido }];
  }));

  return {
    async guardarFicha(ficha) {
      fichas.set(ficha.productoId, copiarFicha(ficha));
    },
    async obtenerFicha(productoId) {
      const ficha = fichas.get(productoId);
      if (!ficha) throw new Error('No encontramos la ficha de este producto.');
      return copiarFicha(ficha);
    },
  };
}
