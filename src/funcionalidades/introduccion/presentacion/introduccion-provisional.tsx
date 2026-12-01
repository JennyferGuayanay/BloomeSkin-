import { useState } from 'react';

import { Accion, Enlace, PantallaProvisional, Texto } from '@/compartido/presentacion/controles';

const pasos = [
  { titulo: 'Bloomé Skin', descripcion: 'Explora skincare asiático e internacional.' },
  { titulo: 'Conoce tu piel', descripcion: 'Responde el cuestionario y encuentra productos para tu rutina.' },
  { titulo: 'Resuelve tus dudas', descripcion: 'Consulta al vendedor desde el producto que te interesa.' },
] as const;

export function IntroduccionProvisional() {
  const [indice, cambiarPaso] = useState(0);
  const paso = pasos[indice] ?? pasos[0];
  const ultimo = indice === pasos.length - 1;

  return (
    <PantallaProvisional titulo={paso.titulo}>
      <Texto>{paso.descripcion}</Texto>
      <Texto>Paso {indice + 1} de {pasos.length}</Texto>
      {ultimo ? <Enlace ruta="/acceso" etiqueta="Continuar al acceso" /> :
        <Accion etiqueta="Siguiente" ejecutar={() => cambiarPaso(indice + 1)} />}
      {indice > 0 && <Accion etiqueta="Anterior" ejecutar={() => cambiarPaso(indice - 1)} />}
      <Enlace ruta="/" etiqueta="Volver al inicio" />
    </PantallaProvisional>
  );
}
