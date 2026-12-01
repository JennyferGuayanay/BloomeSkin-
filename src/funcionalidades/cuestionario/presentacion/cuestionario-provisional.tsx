import { useState } from 'react';

import { Accion, PantallaProvisional, Texto } from '@/compartido/presentacion/controles';
import { tiposPiel, type TipoPiel } from '../dominio/tipo-piel';

export function CuestionarioProvisional() {
  const [seleccion, elegir] = useState<TipoPiel>();
  return (
    <PantallaProvisional titulo="Cuestionario de piel">
      <Texto>¿Cómo describirías tu piel?</Texto>
      {tiposPiel.map((tipo) => <Accion key={tipo} etiqueta={tipo} ejecutar={() => elegir(tipo)} />)}
      {seleccion && <Texto>Tipo de piel seleccionado: {seleccion}.</Texto>}
    </PantallaProvisional>
  );
}
