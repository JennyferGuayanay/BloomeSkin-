import type { ConsultaFichaProducto, GestionFichaProducto } from '../aplicacion/repositorio-catalogo';
import type { FichaProducto } from '../dominio/ficha-producto';

type FilaFicha = readonly [descripcion: string, ingredientes: readonly string[], modoUso: string, contenido: string];

// Textos ficticios alineados con los 12 productos de catalogo-simulado.ts (producto-1 a producto-12).
const fichasIniciales: readonly FilaFicha[] = [
  ['Gel espumoso de pH suave que retira el exceso de sebo sin dejar tirantez. El té verde aporta una sensación fresca para empezar el día.',
    ['Extracto de té verde', 'Glicerina', 'Pantenol', 'Ácido cítrico'], 'Masajea sobre el rostro húmedo durante 30 segundos y enjuaga con agua tibia.', '150 ml'],
  ['Bálsamo que se funde en aceite y luego en leche para disolver protector solar y maquillaje. Deja la piel suave y nutrida.',
    ['Agua de arroz', 'Aceite de jojoba', 'Manteca de karité', 'Vitamina E'], 'Aplica sobre la piel seca, masajea y emulsiona con un poco de agua antes de enjuagar.', '100 ml'],
  ['Limpiador en gel sin fragancia para pieles reactivas. Calma visualmente el enrojecimiento y respeta la barrera cutánea.',
    ['Centella asiática', 'Alantoína', 'Betaína', 'Pantenol'], 'Úsalo mañana y noche con movimientos suaves. Seca con toques ligeros.', '200 ml'],
  ['Esencia ligera de absorción rápida que acompaña la reparación de la piel después de la limpieza.',
    ['Extracto de centella asiática', 'Madecasósido', 'Ácido hialurónico', 'Niacinamida'], 'Presiona unas gotas con las palmas después del tónico.', '100 ml'],
  ['Sérum de textura acuosa que ayuda a unificar el tono y a mantener los poros con apariencia más fina.',
    ['Niacinamida al 5 %', 'Zinc PCA', 'Pantenol', 'Agua de bambú'], 'Aplica dos o tres gotas por la noche antes de la crema hidratante.', '30 ml'],
  ['Sérum con varios pesos moleculares de ácido hialurónico para una hidratación por capas y un acabado jugoso.',
    ['Ácido hialurónico', 'Hialuronato de sodio', 'Glicerina', 'Trehalosa'], 'Aplica sobre la piel aún húmeda y sella con crema.', '30 ml'],
  ['Crema rica que refuerza la barrera cutánea durante la noche. Textura untuosa que no se siente pesada.',
    ['Ceramidas NP, AP y EOP', 'Escualano', 'Colesterol', 'Manteca de karité'], 'Usa una capa generosa como último paso de tu rutina nocturna.', '50 ml'],
  ['Gel hidratante fresco y ligero que se absorbe al instante. Ideal para climas cálidos y pieles con brillo.',
    ['Extracto de bambú', 'Ácido hialurónico', 'Aloe vera', 'Pantenol'], 'Aplica una capa fina por la mañana y por la noche.', '80 ml'],
  ['Loción ligera de avena coloidal que reconforta la piel tirante y aporta suavidad durante todo el día.',
    ['Avena coloidal', 'Glicerina', 'Alantoína', 'Aceite de girasol'], 'Extiende sobre rostro y cuello después del sérum.', '120 ml'],
  ['Protector solar fluido de acabado invisible. Se siente como una hidratante ligera y no deja residuo blanco.',
    ['Filtros UVA y UVB', 'Niacinamida', 'Extracto de té verde', 'Ácido hialurónico'], 'Aplica como último paso de la mañana y renueva cada dos horas al sol.', '50 ml'],
  ['Protector mineral con óxido de zinc pensado para pieles sensibles. Textura cremosa y acabado satinado.',
    ['Óxido de zinc', 'Escualano', 'Centella asiática', 'Vitamina E'], 'Extiende en capas finas al final de la rutina de día.', '50 ml'],
  ['Protector solar en crema con acabado luminoso que hidrata mientras protege. Gran base para el maquillaje.',
    ['Filtros UVA y UVB', 'Ceramidas', 'Glicerina', 'Extracto de rosa'], 'Aplica dos dedos de producto en rostro y cuello cada mañana.', '50 ml'],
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
