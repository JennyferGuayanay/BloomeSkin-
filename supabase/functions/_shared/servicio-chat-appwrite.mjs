import {
  ErrorRemoto, archivoId, claveConversacion, claveEstable, consulta, esParticipante, idMensajeValido, idProductoValido,
  igual, lecturaId, leerReferencia, limite, mensajeId, orden, permisosConversacion, permisosLectura,
  recursos, rutaAdjunto, rutaArchivos, rutaFilas, tiposImagen, uuid,
} from './appwrite-chat.mjs';

const errorAcceso = () => new ErrorRemoto(403, 'Conversación no disponible.');
const validarFecha = (valor) => typeof valor === 'string' && Number.isFinite(Date.parse(valor));

export function crearServicioChat(appwrite, supabase) {
  const rutaConversacion = (id) => `${rutaFilas(recursos.conversaciones)}/${id}`;

  async function exigirConversacion(id, usuario) {
    if (!uuid.test(id)) throw errorAcceso();
    const fila = await appwrite.opcional(rutaConversacion(id));
    if (!fila || !esParticipante(fila, usuario)) throw errorAcceso();
    return fila;
  }

  async function listar(tabla, ...consultas) {
    return (await appwrite.peticion(rutaFilas(tabla), { consultas })).rows;
  }

  async function guardarUnaVez(tabla, id, datos, permisos) {
    try { return await appwrite.crearFila(tabla, id, datos, permisos); }
    catch (error) {
      if (error.estado !== 409) throw error;
      const existente = await appwrite.opcional(`${rutaFilas(tabla)}/${id}`);
      if (existente) return existente;
      throw error;
    }
  }

  async function abrir(usuario, productoId) {
    if (await supabase.rol(usuario) !== 'cliente') throw new ErrorRemoto(403, 'Acceso de cliente requerido.');
    let vendedorId;
    if (productoId === null) {
      for await (const fila of appwrite.filas(recursos.conversaciones, [igual('clienteId', usuario), igual('general', true)])) {
        if (await supabase.rol(fila.vendedorId) === 'vendedor') return fila;
      }
      vendedorId = await supabase.vendedorGeneral();
    } else {
      if (typeof productoId !== 'string' || !idProductoValido.test(productoId)) throw new ErrorRemoto(400, 'Producto inválido.');
      vendedorId = await supabase.vendedorProducto(productoId);
    }
    if (!vendedorId || vendedorId === usuario || await supabase.rol(vendedorId) !== 'vendedor') {
      throw new ErrorRemoto(404, productoId === null ? 'No hay un vendedor disponible.' : 'El producto ya no está disponible.');
    }
    const clave = await claveConversacion(usuario, productoId, vendedorId);
    const buscar = () => listar(recursos.conversaciones, igual('clave', clave), limite(1));
    const [existente] = await buscar();
    if (existente) return existente;
    await Promise.all([appwrite.asegurarUsuario(usuario), appwrite.asegurarUsuario(vendedorId)]);
    const datos = { clienteId: usuario, vendedorId, productoId, general: productoId === null, clave };
    try {
      return await appwrite.crearFila(recursos.conversaciones, crypto.randomUUID(), datos, permisosConversacion(datos));
    } catch (error) {
      if (error.estado !== 409) throw error;
      const [concurrente] = await buscar();
      if (concurrente) return concurrente;
      throw error;
    }
  }

  async function enviar(usuario, datos) {
    const { conversacionId, id, tipo, texto, referencia, descripcion } = datos;
    if (typeof id !== 'string' || !idMensajeValido.test(id)) throw new ErrorRemoto(400, 'Identificador de mensaje inválido.');
    const conversacion = await exigirConversacion(conversacionId, usuario);
    const ruta = rutaAdjunto(conversacionId, usuario, id);
    leerReferencia(ruta);
    if (tipo === 'texto') {
      if (typeof texto !== 'string' || !texto.trim() || [...texto].length > 4000) throw new ErrorRemoto(400, 'Mensaje de texto inválido.');
    } else if (tipo !== 'imagen' || referencia !== ruta
      || (descripcion != null && (typeof descripcion !== 'string' || [...descripcion].length > 280))) {
      throw new ErrorRemoto(400, 'Mensaje de imagen inválido.');
    }
    const clave = await mensajeId(id);
    const anterior = await appwrite.opcional(`${rutaFilas(recursos.mensajes)}/${clave}`);
    if (anterior && (anterior.idDominio !== id || anterior.conversacionId !== conversacionId || anterior.autorId !== usuario)) {
      throw new ErrorRemoto(409, 'Identificador de mensaje en uso.');
    }
    const esImagen = (anterior?.tipo ?? tipo) === 'imagen';
    const permisos = permisosConversacion(conversacion);
    let rutaArchivo;
    if (esImagen) {
      rutaArchivo = `${rutaArchivos}/${await archivoId(ruta)}`;
      let archivo = await appwrite.opcional(rutaArchivo);
      // Compatibilidad con la cola que alcanzó a subir a Supabase antes del corte.
      if (!archivo) {
        const original = await supabase.adjuntoPropio(ruta);
        if (!original) throw new ErrorRemoto(400, 'El adjunto aún no está disponible.');
        archivo = await appwrite.subirArchivo(await archivoId(ruta), original.bytes, original.tipo, permisosLectura(usuario));
      }
      if (archivo.chunksUploaded !== archivo.chunksTotal) throw new ErrorRemoto(409, 'El adjunto aún no está disponible.');
    }
    let fila = anterior;
    for (let intento = 0; !fila; intento++) {
      const [ultimo] = await listar(recursos.mensajes, igual('conversacionId', conversacionId), orden('creadoEn', true), limite(1));
      try {
        fila = await guardarUnaVez(recursos.mensajes, clave, {
          idDominio: id, conversacionId, autorId: usuario, tipo, texto: tipo === 'texto' ? texto : null,
          referencia: esImagen ? ruta : null, descripcion: esImagen ? (descripcion ?? null) : null,
          creadoEn: new Date(Math.max(Date.now(), ultimo ? Date.parse(ultimo.creadoEn) + 1 : 0)).toISOString(),
        }, permisos);
      } catch (error) {
        // Otra escritura pudo ocupar el mismo milisegundo antes de que se insertara esta fila.
        if (error.estado !== 409 || intento >= 3) throw error;
      }
    }
    if (fila.idDominio !== id || fila.autorId !== usuario || fila.conversacionId !== conversacionId) {
      throw new ErrorRemoto(409, 'Identificador de mensaje en uso.');
    }
    if (fila.tipo === 'imagen' && rutaArchivo) {
      await appwrite.peticion(rutaArchivo, { metodo: 'PUT', datos: { permissions: permisos } });
    }
    return fila;
  }

  async function lectura(usuario, { conversacionId, leidoHasta }) {
    const conversacion = await exigirConversacion(conversacionId, usuario);
    if (!validarFecha(leidoHasta)) throw new ErrorRemoto(400, 'Fecha de lectura inválida.');
    const contraparte = conversacion.clienteId === usuario ? conversacion.vendedorId : conversacion.clienteId;
    const [mensaje] = await listar(recursos.mensajes, igual('conversacionId', conversacionId), igual('autorId', contraparte),
      consulta('lessThanEqual', 'creadoEn', [new Date(leidoHasta).toISOString()]), orden('creadoEn', true), limite(1));
    if (!mensaje) return null;
    const fecha = new Date(mensaje.creadoEn).toISOString();
    const [ultima] = await listar(recursos.lecturas, igual('conversacionId', conversacionId), igual('participanteId', usuario),
      orden('leidoHasta', true), limite(1));
    if (!ultima || Date.parse(ultima.leidoHasta) < Date.parse(fecha)) {
      await guardarUnaVez(recursos.lecturas, await lecturaId(conversacionId, usuario, fecha),
        { conversacionId, participanteId: usuario, leidoHasta: fecha }, permisosConversacion(conversacion));
    }
    return null;
  }

  async function actividad(usuario, { conversacionId, dispositivo, activo, escribiendo }) {
    const conversacion = await exigirConversacion(conversacionId, usuario);
    if (!uuid.test(dispositivo) || typeof activo !== 'boolean' || typeof escribiendo !== 'boolean') {
      throw new ErrorRemoto(400, 'Actividad inválida.');
    }
    const id = await claveEstable('actividad', conversacionId, usuario, dispositivo);
    const ahora = Date.now();
    const data = {
      conversacionId, participanteId: usuario, vence: new Date(ahora + (activo ? 35_000 : 0)).toISOString(),
      escribeHasta: new Date(ahora + (activo && escribiendo ? 5000 : 0)).toISOString(),
    };
    try {
      await appwrite.peticion(`${rutaFilas(recursos.actividad)}/${id}`, { metodo: 'PATCH', datos: { data } });
    } catch (error) {
      if (error.estado !== 404) throw error;
      if (!activo) return null;
      const fila = await guardarUnaVez(recursos.actividad, id, data, permisosConversacion(conversacion));
      if (fila.vence !== data.vence) {
        await appwrite.peticion(`${rutaFilas(recursos.actividad)}/${id}`, { metodo: 'PATCH', datos: { data } });
      }
    }
    return null;
  }

  return {
    async ejecutar(usuario, accion, datos) {
      switch (accion) {
        case 'sesion': {
          const rol = await supabase.rol(usuario);
          if (rol !== 'cliente' && rol !== 'vendedor') throw new ErrorRemoto(403, 'Perfil no autorizado.');
          await appwrite.asegurarUsuario(usuario);
          const sesion = await appwrite.peticion(`/users/${usuario}/sessions`, { metodo: 'POST', datos: {} });
          try {
            const duracion = 900;
            const { jwt } = await appwrite.peticion(`/users/${usuario}/jwts`, {
              metodo: 'POST', datos: { sessionId: sesion.$id, duration: duracion },
            });
            return {
              usuarioId: sesion.userId, sesionId: sesion.$id, jwt,
              vence: new Date(Math.min(Date.parse(sesion.expire), Date.now() + duracion * 1000)).toISOString(),
            };
          } catch (error) {
            await appwrite.peticion(`/users/${usuario}/sessions/${sesion.$id}`, { metodo: 'DELETE' }).catch(() => {});
            throw error;
          }
        }
        case 'revocar': {
          const { sesionId } = datos;
          if (typeof sesionId !== 'string' || !/^[a-zA-Z0-9][a-zA-Z0-9._-]{0,35}$/.test(sesionId)) {
            throw new ErrorRemoto(400, 'Sesión de Appwrite inválida.');
          }
          try { await appwrite.peticion(`/users/${usuario}/sessions/${sesionId}`, { metodo: 'DELETE' }); }
          catch (error) { if (error.estado !== 404) throw error; }
          return null;
        }
        case 'abrir': return abrir(usuario, datos.productoId);
        case 'mensaje': return enviar(usuario, datos);
        case 'lectura': return lectura(usuario, datos);
        case 'actividad': return actividad(usuario, datos);
        case 'productos-consultados': {
          if (!Array.isArray(datos.publicados) || datos.publicados.some((id) => typeof id !== 'string' || !idProductoValido.test(id))) {
            throw new ErrorRemoto(400, 'Lista de productos inválida.');
          }
          const conocidos = new Set(datos.publicados);
          const faltantes = new Set();
          for (const campo of ['clienteId', 'vendedorId']) {
            for await (const fila of appwrite.filas(recursos.conversaciones, [igual(campo, usuario)])) {
              if (typeof fila.productoId === 'string' && idProductoValido.test(fila.productoId) && !conocidos.has(fila.productoId)) {
                faltantes.add(fila.productoId);
              }
            }
          }
          return supabase.productosOcultos([...faltantes]);
        }
        case 'nombre': {
          const { usuarioId } = datos;
          if (!uuid.test(usuarioId)) throw errorAcceso();
          const [directa, inversa] = await Promise.all([
            listar(recursos.conversaciones, igual('clienteId', usuario), igual('vendedorId', usuarioId), limite(1)),
            listar(recursos.conversaciones, igual('clienteId', usuarioId), igual('vendedorId', usuario), limite(1)),
          ]);
          if (!directa.length && !inversa.length) throw errorAcceso();
          return supabase.nombre(usuarioId);
        }
        default: throw new ErrorRemoto(400, 'Acción de chat inválida.');
      }
    },
    async subir(usuario, referencia, bytes, tipo) {
      const datos = leerReferencia(referencia);
      if (usuario !== datos.autorId) throw errorAcceso();
      await exigirConversacion(datos.conversacionId, usuario);
      await appwrite.subirArchivo(await archivoId(referencia), bytes, tipo, permisosLectura(usuario));
      return referencia;
    },
    async descargar(usuario, referencia) {
      const { conversacionId, id } = leerReferencia(referencia);
      await exigirConversacion(conversacionId, usuario);
      const mensaje = await appwrite.opcional(`${rutaFilas(recursos.mensajes)}/${await mensajeId(id)}`);
      if (mensaje?.referencia !== referencia) throw errorAcceso();
      const respuesta = await appwrite.peticion(`${rutaArchivos}/${await archivoId(referencia)}/view`, { binario: true });
      const tipo = respuesta.headers.get('Content-Type')?.split(';')[0].toLowerCase();
      if (!Object.hasOwn(tiposImagen, tipo)) throw new ErrorRemoto(415, 'Formato de adjunto inválido.');
      return { tipo, cuerpo: respuesta.body };
    },
  };
}
