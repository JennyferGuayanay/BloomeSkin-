import type { ConsultaCatalogo, GestionCatalogo } from '../aplicacion/repositorio-catalogo';
import type { Producto } from '../dominio/producto';

type FilaProducto = readonly [
  nombre: string, marca: string, categoria: Producto['categoria'], precioCentavos: number,
  tiposPiel: Producto['tiposPiel'],
];

const productosIniciales: readonly FilaProducto[] = [
  ['Limpiador suave de té verde', 'Bruma de Seúl', 'limpieza', 1600, ['mixta', 'grasa']],
  ['Bálsamo limpiador de arroz', 'Bruma de Seúl', 'limpieza', 1900, ['seca', 'normal']],
  ['Gel limpiador calmante', 'Ritual de Kioto', 'limpieza', 1500, ['sensible', 'mixta']],
  ['Esencia de centella', 'Bruma de Seúl', 'tratamiento', 2200, ['sensible', 'grasa']],
  ['Sérum de niacinamida', 'Jardín de París', 'tratamiento', 2400, ['grasa', 'mixta']],
  ['Sérum de ácido hialurónico', 'Jardín de París', 'tratamiento', 2500, ['seca', 'normal']],
  ['Crema de ceramidas', 'Ritual de Kioto', 'hidratacion', 2700, ['seca', 'sensible']],
  ['Gel hidratante de bambú', 'Ritual de Kioto', 'hidratacion', 2100, ['grasa', 'mixta']],
  ['Loción de avena', 'Alba de Montreal', 'hidratacion', 2000, ['normal', 'sensible']],
  ['Protector solar ligero', 'Bruma de Seúl', 'proteccion', 2600, ['grasa', 'mixta']],
  ['Protector solar mineral', 'Alba de Montreal', 'proteccion', 2900, ['seca', 'sensible']],
  ['Protector solar hidratante', 'Jardín de París', 'proteccion', 2800, ['normal', 'seca']],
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
