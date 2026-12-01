import { revalidateLogic, useForm } from '@tanstack/react-form';
import { useMutation, useQuery } from '@tanstack/react-query';
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { z } from 'zod';

import { colores } from '@/compartido/diseno/colores';
import { espacios, radios } from '@/compartido/diseno/tokens';
import { Boton } from '@/compartido/presentacion/boton';
import { CampoTexto } from '@/compartido/presentacion/campo-texto';
import { clavesConsulta } from '@/compartido/presentacion/claves-consulta';
import { ChipOpcion, Interruptor } from '@/compartido/presentacion/controles-formulario';
import { formatearPrecio } from '@/compartido/presentacion/formatear-precio';
import { hapticos } from '@/compartido/presentacion/hapticos';
import { PantallaSeccion } from '@/compartido/presentacion/pantalla';
import { Aviso, EstadoVacio, Esqueleto } from '@/compartido/presentacion/superficies';
import { Texto } from '@/compartido/presentacion/texto';
import { useDependencias } from '@/composicion/proveedores';
import { tiposPiel, type TipoPiel } from '@/funcionalidades/cuestionario/dominio/tipo-piel';
import type { FichaProducto } from '../../dominio/ficha-producto';
import type { Producto } from '../../dominio/producto';
import { categorias, etiquetasPiel, ordenCategorias } from '../apariencia-producto';
import { IlustracionProducto } from '../ilustracion-producto';
import { useGestion } from './usar-gestion';

// Acepta «24», «24.5» o «24,50» y devuelve centavos enteros.
export function aCentavos(texto: string) {
  const limpio = texto.trim().replace(',', '.');
  if (!/^\d{1,6}(\.\d{1,2})?$/.test(limpio)) return null;
  return Math.round(Number(limpio) * 100);
}

function separarIngredientes(texto: string) {
  return texto.split(/[\n,]/).map((parte) => parte.trim()).filter(Boolean);
}

const esquema = z.object({
  nombre: z.string().trim().min(3, 'Escribe al menos tres caracteres.').max(80, 'Máximo 80 caracteres.'),
  marca: z.string().trim().min(2, 'Escribe la marca.').max(60, 'Máximo 60 caracteres.'),
  precio: z.string().refine((valor) => aCentavos(valor) !== null, 'Usa un importe como 24.90.'),
  contenido: z.string().trim().min(1, 'Indica el contenido, por ejemplo 50 ml.').max(20, 'Máximo 20 caracteres.'),
  descripcion: z.string().trim().min(20, 'Describe el producto en al menos 20 caracteres.').max(600, 'Máximo 600 caracteres.'),
  ingredientes: z.string().refine((valor) => separarIngredientes(valor).length > 0, 'Añade al menos un ingrediente.'),
  modoUso: z.string().trim().min(10, 'Explica brevemente cómo se usa.').max(300, 'Máximo 300 caracteres.'),
});

type Inicial = Readonly<{ producto: Producto | null; ficha: FichaProducto | null }>;

function Formulario({ inicial, vendedorId }: { inicial: Inicial; vendedorId: string }) {
  const { gestionVendedor, multimedia, chat } = useDependencias();
  const { invalidar } = useGestion();
  const { producto, ficha } = inicial;
  const [categoria, cambiarCategoria] = useState<Producto['categoria']>(producto?.categoria ?? 'tratamiento');
  const [pieles, cambiarPieles] = useState<readonly TipoPiel[]>(producto?.tiposPiel ?? []);
  const [activo, cambiarActivo] = useState(producto?.activo ?? false);
  const [errorPieles, cambiarErrorPieles] = useState('');
  const [error, cambiarError] = useState('');
  // Identificador estable para el borrador; la gestión comprueba la propiedad al guardar.
  const [id] = useState(() => producto?.id ?? `producto-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`);
  const foto = useMutation({
    async mutationFn() {
      const imagen = await chat.selectorImagenes.elegirImagen();
      if (imagen && multimedia) await multimedia.guardarFotoProducto(vendedorId, id, imagen);
    },
    onSuccess: () => invalidar(id),
    onError: (causa) => cambiarError(causa instanceof Error ? causa.message : 'No se pudo guardar la foto.'),
  });

  const formulario = useForm({
    defaultValues: {
      nombre: producto?.nombre ?? '',
      marca: producto?.marca ?? '',
      precio: producto ? (producto.precioCentavos / 100).toFixed(2) : '',
      contenido: ficha?.contenido ?? '',
      descripcion: ficha?.descripcion ?? '',
      ingredientes: ficha?.ingredientes.join('\n') ?? '',
      modoUso: ficha?.modoUso ?? '',
    },
    validationLogic: revalidateLogic(),
    validators: { onDynamic: esquema },
    onSubmit: async ({ value }) => {
      cambiarError('');
      if (!pieles.length) {
        cambiarErrorPieles('Elige al menos un tipo de piel.');
        hapticos.error();
        return;
      }
      try {
        await gestionVendedor.guardarProducto(vendedorId, {
          id,
          nombre: value.nombre,
          marca: value.marca,
          categoria,
          precioCentavos: aCentavos(value.precio) ?? 0,
          tiposPiel: pieles,
          activo,
        });
        await gestionVendedor.guardarFicha(vendedorId, {
          productoId: id,
          descripcion: value.descripcion.trim(),
          ingredientes: separarIngredientes(value.ingredientes),
          modoUso: value.modoUso.trim(),
          contenido: value.contenido.trim(),
        });
        await invalidar(id);
        hapticos.exito();
        router.back();
      } catch (causa) {
        hapticos.error();
        cambiarError(causa instanceof Error ? causa.message : 'No se pudo guardar el producto.');
      }
    },
    onSubmitInvalid: () => hapticos.error(),
  });

  function alternarPiel(tipo: TipoPiel) {
    cambiarErrorPieles('');
    cambiarPieles((actuales) => actuales.includes(tipo) ? actuales.filter((t) => t !== tipo) : [...actuales, tipo]);
  }

  return (
    <PantallaSeccion
      titulo={producto ? 'Editar producto' : 'Nuevo producto'}
      pie={(
        <formulario.Subscribe selector={(estado) => estado.isSubmitting}>
          {(enviando) => (
            <Boton etiqueta={producto ? 'Guardar cambios' : 'Crear producto'} icono="check" cargando={enviando}
              alPresionar={() => void formulario.handleSubmit()} />
          )}
        </formulario.Subscribe>
      )}>
      {multimedia && producto && <Boton etiqueta="Cambiar foto" compacto variante="contorno" cargando={foto.isPending} alPresionar={() => foto.mutate()} />}
      {/* Vista previa en vivo del envase ilustrado con los datos del borrador. */}
      <formulario.Subscribe selector={(estado) => [estado.values.nombre, estado.values.marca, estado.values.precio] as const}>
        {([nombre, marca, precio]) => (
          <View style={[estilos.vista, { backgroundColor: categorias[categoria].fondo }]}>
            <IlustracionProducto
              alto={150}
              producto={{ id, nombre: nombre || 'Nuevo producto', marca: marca || 'Marca', vendedorId, categoria,
                precioCentavos: aCentavos(precio) ?? 0, tiposPiel: pieles, activo }}
            />
            <View style={estilos.vistaTexto}>
              <Texto variante="etiqueta" color={colores.textoSuave} numberOfLines={1}>{marca || 'Marca'}</Texto>
              <Texto variante="titulo3" numberOfLines={2}>{nombre || 'Nombre del producto'}</Texto>
              <Texto variante="cuerpoEnfasis">{formatearPrecio(aCentavos(precio) ?? 0)}</Texto>
              <Texto variante="pequeno" color={colores.textoSuave}>Vista previa</Texto>
            </View>
          </View>
        )}
      </formulario.Subscribe>

      <Texto variante="etiqueta" color={colores.textoSuave}>Datos de venta</Texto>
      <formulario.Field name="nombre">
        {(campo) => (
          <CampoTexto etiqueta="Nombre" icono="etiqueta" placeholder="Ej.: Sérum de vitamina C" value={campo.state.value}
            onChangeText={campo.handleChange} onBlur={campo.handleBlur} maxLength={80} error={campo.state.meta.errors[0]?.message} />
        )}
      </formulario.Field>
      <formulario.Field name="marca">
        {(campo) => (
          <CampoTexto etiqueta="Marca" icono="tienda" placeholder="Ej.: Bruma de Seúl" value={campo.state.value}
            onChangeText={campo.handleChange} onBlur={campo.handleBlur} maxLength={60} error={campo.state.meta.errors[0]?.message} />
        )}
      </formulario.Field>
      <View style={estilos.fila}>
        <View style={estilos.flex}>
          <formulario.Field name="precio">
            {(campo) => (
              <CampoTexto etiqueta="Precio (USD)" placeholder="24.90" keyboardType="decimal-pad" value={campo.state.value}
                onChangeText={campo.handleChange} onBlur={campo.handleBlur} error={campo.state.meta.errors[0]?.message} />
            )}
          </formulario.Field>
        </View>
        <View style={estilos.flex}>
          <formulario.Field name="contenido">
            {(campo) => (
              <CampoTexto etiqueta="Contenido" placeholder="50 ml" value={campo.state.value} maxLength={20}
                onChangeText={campo.handleChange} onBlur={campo.handleBlur} error={campo.state.meta.errors[0]?.message} />
            )}
          </formulario.Field>
        </View>
      </View>

      <View style={estilos.grupo}>
        <Texto variante="pequeno" color={colores.textoSuave}>Categoría</Texto>
        <View style={estilos.chips}>
          {ordenCategorias.map((clave) => (
            <ChipOpcion key={clave} etiqueta={categorias[clave].etiqueta} icono={categorias[clave].icono}
              activo={categoria === clave} alPresionar={() => cambiarCategoria(clave)} />
          ))}
        </View>
      </View>

      <View style={estilos.grupo}>
        <Texto variante="pequeno" color={colores.textoSuave}>Tipos de piel recomendados</Texto>
        <View style={estilos.chips}>
          {tiposPiel.map((tipo) => (
            <ChipOpcion key={tipo} multiple etiqueta={etiquetasPiel[tipo].replace('Piel ', '')}
              activo={pieles.includes(tipo)} alPresionar={() => alternarPiel(tipo)} />
          ))}
        </View>
        {errorPieles !== '' && <Texto variante="pequeno" color={colores.error}>{errorPieles}</Texto>}
      </View>

      <Texto variante="etiqueta" color={colores.textoSuave}>Ficha</Texto>
      <formulario.Field name="descripcion">
        {(campo) => (
          <CampoTexto etiqueta="Descripción" multiline placeholder="Qué hace, textura y sensación" value={campo.state.value}
            onChangeText={campo.handleChange} onBlur={campo.handleBlur} maxLength={600}
            ayuda={`${campo.state.value.length}/600`} error={campo.state.meta.errors[0]?.message} />
        )}
      </formulario.Field>
      <formulario.Field name="ingredientes">
        {(campo) => (
          <CampoTexto etiqueta="Ingredientes clave" multiline placeholder={'Uno por línea o separados por comas'} value={campo.state.value}
            onChangeText={campo.handleChange} onBlur={campo.handleBlur}
            ayuda={`${separarIngredientes(campo.state.value).length} ingredientes`} error={campo.state.meta.errors[0]?.message} />
        )}
      </formulario.Field>
      <formulario.Field name="modoUso">
        {(campo) => (
          <CampoTexto etiqueta="Modo de uso" multiline placeholder="Cuándo y cómo aplicarlo" value={campo.state.value}
            onChangeText={campo.handleChange} onBlur={campo.handleBlur} maxLength={300} error={campo.state.meta.errors[0]?.message} />
        )}
      </formulario.Field>

      <View style={estilos.publicar}>
        <View style={estilos.flex}>
          <Texto variante="cuerpoEnfasis">Publicar en el catálogo</Texto>
          <Texto variante="pequeno" color={colores.textoSuave}>
            {activo ? 'Visible para clientes al guardar.' : 'Se guardará como borrador oculto.'}
          </Texto>
        </View>
        <Interruptor activo={activo} etiqueta="Publicar en el catálogo" alCambiar={cambiarActivo} />
      </View>

      {error !== '' && <Aviso mensaje={error} />}
    </PantallaSeccion>
  );
}

export function FormularioProducto() {
  const { productoId } = useLocalSearchParams<{ productoId: string }>();
  const { gestionVendedor } = useDependencias();
  const { vendedorId, productos } = useGestion();
  const nuevo = productoId === 'nuevo';
  const producto = nuevo ? null : productos.data?.find(({ id }) => id === productoId) ?? null;
  const ficha = useQuery({
    queryKey: [...clavesConsulta.ficha(productoId), 'gestion', vendedorId],
    queryFn: () => gestionVendedor.obtenerFicha(vendedorId, productoId),
    enabled: !nuevo && !!vendedorId,
    retry: false,
  });

  if (!nuevo && (productos.isPending || ficha.isPending)) {
    return <PantallaSeccion titulo="Editar producto"><Esqueleto alto={180} radio={radios.lg} /><Esqueleto alto={56} /><Esqueleto alto={56} /></PantallaSeccion>;
  }
  if (!nuevo && !producto) {
    return <PantallaSeccion titulo="Editar producto"><EstadoVacio titulo="Producto no encontrado" mensaje="Puede que pertenezca a otra cuenta." icono="inventario" /></PantallaSeccion>;
  }
  // Un producto sin ficha se edita con la ficha vacía.
  return <Formulario key={productoId} inicial={{ producto, ficha: ficha.data ?? null }} vendedorId={vendedorId} />;
}

const estilos = StyleSheet.create({
  flex: { flex: 1 },
  vista: { flexDirection: 'row', alignItems: 'center', gap: espacios.md, padding: espacios.lg, borderRadius: radios.xl },
  vistaTexto: { flex: 1, gap: 2 },
  fila: { flexDirection: 'row', gap: espacios.md },
  grupo: { gap: espacios.xs },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: espacios.xs },
  publicar: { flexDirection: 'row', alignItems: 'center', gap: espacios.md, padding: espacios.lg, borderRadius: radios.lg, backgroundColor: colores.salviaClara },
});
