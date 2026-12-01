import type { ConsultaPublica } from '@/funcionalidades/catalogo/aplicacion/publicacion-catalogo';

import { tiposPiel, type TipoPiel } from '../dominio/tipo-piel';

export type RespuestaPiel = Readonly<{ preguntaId: string; tipo: TipoPiel }>;

export function crearEvaluacionPiel(catalogo: Pick<ConsultaPublica, 'listar'>) {
  return async function evaluar(respuestas: readonly RespuestaPiel[]) {
    if (!respuestas.length) throw new Error('Responde al menos una pregunta.');
    const porPregunta = new Map(respuestas.map(({ preguntaId, tipo }) => [preguntaId, tipo]));
    const puntuacion = tiposPiel.map((tipo) => ({
      tipo,
      puntos: Array.from(porPregunta.values()).filter((respuesta) => respuesta === tipo).length,
    }));
    const maxima = Math.max(...puntuacion.map(({ puntos }) => puntos));
    const tipos = puntuacion.filter(({ puntos }) => puntos === maxima).map(({ tipo }) => tipo);
    const recomendaciones = (await catalogo.listar()).filter(({ tiposPiel }) => tiposPiel.some((tipo) => tipos.includes(tipo)));
    return { tipos, recomendaciones };
  };
}
