import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useRef, useState } from 'react';

import { Boton } from '@/compartido/presentacion/boton';
import { CampoTexto } from '@/compartido/presentacion/campo-texto';
import { Aviso } from '@/compartido/presentacion/superficies';
import { Texto } from '@/compartido/presentacion/texto';
import { useDependencias, useSesion } from '@/composicion/proveedores';

import { MarcoAutenticacion } from './marco-autenticacion';

export function PantallaEnlace({ recuperar }: { recuperar: boolean }) {
  const { code, sb_flow_id: flujo } = useLocalSearchParams<{ code?: string; sb_flow_id?: string }>();
  const { autenticacionPersistente } = useDependencias();
  const { guardarSesion } = useSesion();
  const operacion = useRef<{ codigo: string; promesa: Promise<void> } | null>(null);
  const [estado, cambiarEstado] = useState<'inicio' | 'listo' | 'error' | 'terminado'>('inicio');
  const [clave, cambiarClave] = useState('');
  const [confirmacion, cambiarConfirmacion] = useState('');
  const [aviso, cambiarAviso] = useState('');
  const [enviando, cambiarEnviando] = useState(false);

  useEffect(() => {
    if (!code || !autenticacionPersistente) return;
    if (operacion.current?.codigo !== code) {
      const promesa = recuperar ? autenticacionPersistente.prepararRecuperacion(code, flujo)
        : autenticacionPersistente.confirmarCorreo(code, flujo).then(guardarSesion);
      operacion.current = { codigo: code, promesa };
    }
    let vigente = true;
    void operacion.current.promesa.then(() => {
      if (vigente) cambiarEstado(recuperar ? 'listo' : 'terminado');
    }).catch(() => { if (vigente) cambiarEstado('error'); });
    return () => { vigente = false; };
  }, [autenticacionPersistente, code, flujo, guardarSesion, recuperar]);

  async function guardar() {
    if (!autenticacionPersistente || enviando) return;
    if (clave.length < 8 || clave !== confirmacion) {
      cambiarAviso('Usa al menos ocho caracteres y confirma la misma contraseña.');
      return;
    }
    cambiarAviso('');
    cambiarEnviando(true);
    try {
      await autenticacionPersistente.restablecerClave(clave);
      cambiarEstado('terminado');
    } catch {
      cambiarAviso('No se pudo guardar la contraseña. Inténtalo otra vez.');
    } finally {
      cambiarEnviando(false);
    }
  }

  return (
    <MarcoAutenticacion tono="salvia" titulo={recuperar ? 'Nueva' : 'Confirma tu'}
      tituloItalica={recuperar ? 'contraseña' : 'correo'} sticker="tu cuenta"
      bajada={recuperar ? 'Actualiza la contraseña de tu cuenta.' : 'Activa tu cuenta para entrar en Bloomé Skin.'}>
      {(!code || !autenticacionPersistente || estado === 'error') && (
        <Aviso mensaje="El enlace es inválido, caducó o se abrió en otro dispositivo. Solicita uno nuevo." />
      )}
      {code && autenticacionPersistente && estado === 'inicio' && <Texto>Validando tu enlace…</Texto>}
      {estado === 'listo' && (
        <>
          <CampoTexto etiqueta="Nueva contraseña" icono="candado" secreto value={clave} onChangeText={cambiarClave} autoComplete="new-password" />
          <CampoTexto etiqueta="Confirma la contraseña" icono="candado" secreto value={confirmacion} onChangeText={cambiarConfirmacion} autoComplete="new-password" />
          {!!aviso && <Aviso mensaje={aviso} />}
          <Boton etiqueta="Guardar contraseña" cargando={enviando} alPresionar={() => void guardar()} />
          <Boton etiqueta="Cancelar" variante="contorno" deshabilitado={enviando} alPresionar={() => {
            void autenticacionPersistente?.cerrarSesion().then(() => router.replace('/')).catch(() => {
              cambiarAviso('No se pudo cerrar la recuperación. Inténtalo de nuevo.');
            });
          }} />
        </>
      )}
      {estado === 'terminado' && <Aviso tono="exito" mensaje={recuperar ? 'Contraseña actualizada.' : 'Correo confirmado.'} />}
      {estado !== 'listo' && <Boton etiqueta="Continuar" variante="contorno" alPresionar={() => router.replace('/')} />}
    </MarcoAutenticacion>
  );
}
