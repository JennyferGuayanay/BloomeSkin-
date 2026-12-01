import { crearCatalogoSimulado } from './catalogo-simulado';
import { crearFichasSimuladas } from './fichas-simuladas';

describe('Fichas simuladas', () => {
  it('ofrece una ficha completa para cada producto del catálogo inicial', async () => {
    const productos = await crearCatalogoSimulado().listar();
    const fichas = crearFichasSimuladas();

    for (const producto of productos) {
      const ficha = await fichas.obtenerFicha(producto.id);
      expect(ficha.productoId).toBe(producto.id);
      expect(ficha.descripcion.length).toBeGreaterThan(0);
      expect(ficha.ingredientes.length).toBeGreaterThan(0);
      expect(ficha.modoUso.length).toBeGreaterThan(0);
    }
  });

  it('rechaza productos sin ficha', async () => {
    await expect(crearFichasSimuladas().obtenerFicha('inexistente')).rejects.toThrow();
  });

  it('entrega copias que no alteran los datos internos', async () => {
    const fichas = crearFichasSimuladas();
    const ficha = await fichas.obtenerFicha('producto-1');
    (ficha.ingredientes as string[]).push('alterado');
    expect((await fichas.obtenerFicha('producto-1')).ingredientes).not.toContain('alterado');
  });
});
