import { type Href, router } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Animated from 'react-native-reanimated';

import { colores } from '@/compartido/diseno/colores';
import { espacios, radios } from '@/compartido/diseno/tokens';
import { Avatar } from '@/compartido/presentacion/avatar';
import { Boton } from '@/compartido/presentacion/boton';
import { DialogoConfirmacion } from '@/compartido/presentacion/dialogo';
import { Icono, type NombreIcono } from '@/compartido/presentacion/icono';
import { useEntrada, useEscalaPresion } from '@/compartido/presentacion/movimiento';
import { altoNavegacion } from '@/compartido/presentacion/navegacion-inferior';
import { PantallaSeccion } from '@/compartido/presentacion/pantalla';
import { Aviso, Chip, Esqueleto } from '@/compartido/presentacion/superficies';
import { Texto } from '@/compartido/presentacion/texto';
import { useDependencias, useSesion } from '@/composicion/proveedores';
import { etiquetasPiel } from '@/funcionalidades/catalogo/presentacion/apariencia-producto';
import { usePerfil } from './usar-perfil';

type Atajo = Readonly<{ etiqueta: string; detalle: string; icono: NombreIcono; ruta: Href }>;

const atajosCliente: readonly Atajo[] = [
  { etiqueta: 'Favoritos', detalle: 'Lo que guardaste', icono: 'corazon', ruta: '/cliente/favoritos' },
  { etiqueta: 'Carrito', detalle: 'Cantidades y total', icono: 'bolsa', ruta: '/cliente/carrito' },
  { etiqueta: 'Pedidos', detalle: 'Historial simulado', icono: 'recibo', ruta: '/cliente/compras' },
  { etiqueta: 'Conversaciones', detalle: 'Chats con vendedores', icono: 'chat', ruta: '/chat' },
];

const atajosVendedor: readonly Atajo[] = [
  { etiqueta: 'Productos', detalle: 'Inventario y precios', icono: 'inventario', ruta: '/vendedor/productos' },
  { etiqueta: 'Nuevo producto', detalle: 'Publicar en el catálogo', icono: 'mas', ruta: '/vendedor/producto/nuevo' },
  { etiqueta: 'Bandeja', detalle: 'Consultas de clientes', icono: 'chat', ruta: '/chat' },
];

function FilaAtajo({ atajo }: { atajo: Atajo }) {
  const presion = useEscalaPresion(0.98);
  return (
    <Animated.View style={presion.estilo}>
      <Pressable
        accessibilityRole="link"
        accessibilityLabel={`${atajo.etiqueta}. ${atajo.detalle}`}
        onPress={() => router.push(atajo.ruta)}
        onPressIn={presion.alPresionar}
        onPressOut={presion.alSoltar}
        style={estilos.atajo}>
        <View style={estilos.atajoIcono}><Icono nombre={atajo.icono} tamano={20} /></View>
        <View style={estilos.flex}>
          <Texto variante="cuerpoEnfasis">{atajo.etiqueta}</Texto>
          <Texto variante="pequeno" color={colores.textoSuave}>{atajo.detalle}</Texto>
        </View>
        <Icono nombre="adelante" tamano={18} color={colores.textoSuave} />
      </Pressable>
    </Animated.View>
  );
}

export function PantallaPerfil() {
  const { cerrarSesion } = useSesion();
  const { autenticacionPersistente } = useDependencias();
  const [errorSalida, cambiarErrorSalida] = useState(false);
  const { consulta, perfil, nombre, sesion } = usePerfil();
  const entrada = useEntrada();
  const [confirmandoSalida, cambiarConfirmandoSalida] = useState(false);
  const esCliente = sesion?.rol === 'cliente';
  const raiz = esCliente ? '/cliente' : '/vendedor';

  return (
    <PantallaSeccion titulo="Perfil" sinVolver inferior={altoNavegacion}>
      <Animated.View entering={entrada(0)} style={[estilos.cabecera, { backgroundColor: esCliente ? colores.petalo : colores.salviaClara }]}>
        <View style={estilos.arco} />
        <Avatar nombre={nombre} tamano={76} foto={perfil?.avatarUri} />
        {consulta.isPending ? <Esqueleto alto={30} ancho="60%" /> : <Texto variante="titulo1" estilo={estilos.centrado}>{nombre}</Texto>}
        <Texto variante="secundario" color={colores.textoSuave}>{sesion?.correo}</Texto>
        <View style={estilos.centrar}>
          <Chip etiqueta={esCliente ? 'Cliente' : 'Vendedor'} icono={esCliente ? 'persona' : 'tienda'} fondo={colores.crema} />
        </View>
      </Animated.View>

      {esCliente ? (
        <Animated.View entering={entrada(1)} style={estilos.piel}>
          <View style={estilos.flex}>
            <Texto variante="etiqueta" color={colores.textoSuave}>Tu piel</Texto>
            <Texto variante="titulo3">{perfil?.tipoPiel ? etiquetasPiel[perfil.tipoPiel] : 'Sin definir'}</Texto>
            <Texto variante="pequeno" color={colores.textoSuave}>
              {perfil?.tipoPiel ? 'Resultado orientativo guardado desde el test.' : 'Haz el test para recibir recomendaciones.'}
            </Texto>
          </View>
          <Boton etiqueta={perfil?.tipoPiel ? 'Repetir' : 'Hacer test'} variante="secundario" compacto alPresionar={() => router.navigate('/cliente/cuestionario')} />
        </Animated.View>
      ) : perfil?.biografia ? (
        <Animated.View entering={entrada(1)} style={estilos.piel}>
          <Texto variante="cuerpo" estilo={estilos.flex}>{perfil.biografia}</Texto>
        </Animated.View>
      ) : null}

      {perfil?.telefono ? (
        <View style={estilos.dato}>
          <Icono nombre="info" tamano={18} color={colores.textoSuave} />
          <Texto variante="secundario">Teléfono de contacto: {perfil.telefono}</Texto>
        </View>
      ) : null}

      <Animated.View entering={entrada(2)} style={estilos.atajos}>
        {(esCliente ? atajosCliente : atajosVendedor).map((atajo) => <FilaAtajo key={atajo.etiqueta} atajo={atajo} />)}
      </Animated.View>

      <Animated.View entering={entrada(3)} style={estilos.acciones}>
        <Boton etiqueta="Editar perfil" icono="editar" variante="contorno" alPresionar={() => router.push(`${raiz}/editar-perfil`)} />
        <Boton etiqueta="Cerrar sesión" icono="salir" variante="fantasma" alPresionar={() => cambiarConfirmandoSalida(true)} />
      </Animated.View>

      <Texto variante="pequeno" color={colores.textoSuave} estilo={estilos.centrado}>
        {autenticacionPersistente ? 'Tu perfil está vinculado a tu cuenta.' : 'Prototipo: la cuenta y el perfil viven en memoria durante esta ejecución.'}
      </Texto>

      <DialogoConfirmacion
        visible={confirmandoSalida}
        titulo="¿Cerrar sesión?"
        mensaje={autenticacionPersistente ? 'Puedes volver a entrar con tu correo y contraseña.' : 'Tus datos simulados se conservan mientras la app siga abierta.'}
        confirmar="Salir"
        icono="salir"
        alCerrar={() => cambiarConfirmandoSalida(false)}
        alConfirmar={() => {
          cambiarConfirmandoSalida(false);
          cambiarErrorSalida(false);
          void cerrarSesion().catch(() => cambiarErrorSalida(true));
        }}
      />
      {errorSalida && <Aviso mensaje="No se pudo cerrar la sesión. Inténtalo nuevamente." />}
    </PantallaSeccion>
  );
}

const estilos = StyleSheet.create({
  flex: { flex: 1 },
  centrado: { textAlign: 'center' },
  centrar: { alignSelf: 'center' },
  cabecera: { alignItems: 'center', gap: espacios.xs, padding: espacios.xl, borderRadius: radios.xl, overflow: 'hidden' },
  arco: {
    position: 'absolute',
    top: -120,
    width: 260,
    height: 260,
    borderRadius: 130,
    backgroundColor: colores.crema,
    opacity: 0.55,
  },
  piel: { flexDirection: 'row', alignItems: 'center', gap: espacios.md, padding: espacios.lg, borderRadius: radios.lg, backgroundColor: colores.blanco },
  dato: { flexDirection: 'row', gap: espacios.xs, alignItems: 'center' },
  atajos: { borderRadius: radios.lg, backgroundColor: colores.blanco, overflow: 'hidden' },
  atajo: {
    minHeight: 64,
    flexDirection: 'row',
    alignItems: 'center',
    gap: espacios.md,
    paddingHorizontal: espacios.lg,
    paddingVertical: espacios.sm,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colores.borde,
  },
  atajoIcono: { width: 40, height: 40, borderRadius: 20, backgroundColor: colores.cremaProfunda, alignItems: 'center', justifyContent: 'center' },
  acciones: { gap: espacios.xs },
});
