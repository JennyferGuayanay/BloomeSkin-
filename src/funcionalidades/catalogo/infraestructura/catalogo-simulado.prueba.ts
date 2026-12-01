import { crearCatalogoSimulado } from './catalogo-simulado';

describe('Catálogo simulado', () => {
  it('devuelve 12 productos distintos con precios positivos', async () => {
    const productos = await crearCatalogoSimulado().listar();
    expect(productos).toHaveLength(12);
    expect(new Set(productos.map(({ id }) => id)).size).toBe(12);
    expect(productos.every(({ precioCentavos }) => precioCentavos > 0)).toBe(true);
  });

  it('permite cambiar la publicación de un producto', async () => {
    const repositorio = crearCatalogoSimulado();
    const [producto] = await repositorio.listar();
    await repositorio.guardar({ ...producto, activo: false });
    expect((await repositorio.listar()).find(({ id }) => id === producto.id)?.activo).toBe(false);
  });
});
