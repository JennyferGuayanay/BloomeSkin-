import { Redirect } from 'expo-router';

import { Enlace, PantallaProvisional, Texto } from '@/compartido/presentacion/controles';
import { useSesion } from '@/composicion/proveedores';

export default function Inicio() {
  const { sesion } = useSesion();
  if (sesion) return <Redirect href={sesion.rol === 'cliente' ? '/cliente' : '/vendedor'} />;

  return (
    <PantallaProvisional titulo="Bloomé Skin">
      <Texto>Tienda académica de skincare asiático e internacional.</Texto>
      <Enlace ruta="/introduccion" etiqueta="Ver introducción" />
      <Enlace ruta="/acceso" etiqueta="Iniciar sesión" />
      <Enlace ruta="/registro" etiqueta="Crear cuenta de cliente" />
    </PantallaProvisional>
  );
}
