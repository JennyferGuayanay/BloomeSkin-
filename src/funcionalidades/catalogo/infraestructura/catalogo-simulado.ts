import type { ConsultaCatalogo, GestionCatalogo } from '../aplicacion/repositorio-catalogo';
import type { Producto } from '../dominio/producto';

type FilaProducto = readonly [
  nombre: string, marca: string, categoria: Producto['categoria'], precioCentavos: number,
  tiposPiel: Producto['tiposPiel'],
];

const productosIniciales: readonly FilaProducto[] = [
  ['Low pH Good Morning Gel Cleanser', 'COSRX', 'limpieza', 1600, ['mixta', 'grasa']],
  ['Heartleaf Pore Control Cleansing Oil', 'Anua', 'limpieza', 1900, ['seca', 'normal', 'mixta']],
  ['Heartleaf 77 Soothing Toner', 'Anua', 'hidratacion', 1500, ['sensible', 'mixta']],
  ['Madagascar Centella Ampoule', 'SKIN1004', 'tratamiento', 2200, ['sensible', 'grasa']],
  ['Niacinamide 10% + Zinc 1%', 'The Ordinary', 'tratamiento', 2400, ['grasa', 'mixta']],
  ['Hyaluronic Acid 2% + B5', 'The Ordinary', 'tratamiento', 2500, ['seca', 'normal']],
  ['Ceramic Milk Ampoule', 'TIRTIR', 'hidratacion', 2700, ['seca', 'normal']],
  ['Glow Serum', 'Beauty of Joseon', 'tratamiento', 2100, ['grasa', 'mixta']],
  ['Advanced Snail 96 Mucin Power Essence', 'COSRX', 'hidratacion', 2000, ['normal', 'seca']],
  ['Hyalu-Cica Water-Fit Sun Serum', 'SKIN1004', 'proteccion', 2600, ['grasa', 'mixta']],
  ['Relief Sun', 'Beauty of Joseon', 'proteccion', 2900, ['seca', 'normal']],
  ['Milk Skin Toner', 'TIRTIR', 'hidratacion', 2800, ['normal', 'seca']],
];

function copiarProducto(producto: Producto): Producto {
  return { ...producto, tiposPiel: [...producto.tiposPiel] };
}

export function crearCatalogoSimulado(): ConsultaCatalogo & GestionCatalogo {
  const productos = new Map(productosIniciales.map(([nombre, marca, categoria, precioCentavos, tiposPiel], indice) => {
    const id = `producto-${indice + 1}`;
    return [id, { id, nombre, marca, vendedorId: 'vendedor-demo', categoria, precioCentavos, tiposPiel, activo: true }];
  }));

  return {
    async listar() {
      return Array.from(productos.values(), copiarProducto);
    },
    async guardar(producto) {
      const existente = productos.get(producto.id);
      if (existente && existente.vendedorId !== producto.vendedorId) throw new Error('El identificador ya está en uso.');
      productos.set(producto.id, copiarProducto(producto));
    },
  };
}
