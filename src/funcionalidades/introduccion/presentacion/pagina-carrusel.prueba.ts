import { limitarPagina, paginaDesdeDesplazamiento, paginaDesdeParametro } from './pagina-carrusel';

describe('Introducción de tres pasos', () => {
  it('avanza y vuelve sin salir del intervalo', () => {
    expect([0, 1, 2, 3].map((indice) => limitarPagina(indice, 3))).toEqual([0, 1, 2, 2]);
    expect(limitarPagina(-1, 3)).toBe(0);
  });

  it('elige la página más cercana al arrastrar y limita el rebote', () => {
    expect([-500, 0, 159, 160, 480, 900].map((x) => paginaDesdeDesplazamiento(x, 320, 3)))
      .toEqual([0, 0, 0, 1, 2, 2]);
  });

  it('restaura un paso guardado válido y limita valores anteriores', () => {
    expect([undefined, 'texto', '1', '3', '99'].map((paso) => paginaDesdeParametro(paso, 3)))
      .toEqual([0, 0, 0, 2, 2]);
  });
});
