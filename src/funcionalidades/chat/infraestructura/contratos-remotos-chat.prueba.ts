import { createClient } from '@supabase/supabase-js';
import { Platform } from 'react-native';

import type { MonitorConexion } from '@/compartido/aplicacion/monitor-conexion';
import { probarContratoChat, type EscenarioContratoChat } from '../aplicacion/escenarios-contrato-chat';
import type { Mensaje } from '../dominio/conversacion';
import { baseChatAppwrite, canalFilas, crearChatAppwrite } from './chat-appwrite';
import { crearChatSupabase } from './chat-supabase';
import { crearPuenteAppwrite } from './puente-appwrite';
import { crearRealtimeAppwrite } from './realtime-appwrite';

// Conserva el fetch real de Node en el SDK y el puente. Las pruebas se ejecutan contra staging.
jest.mock('expo/fetch', () => ({ fetch: (...args: Parameters<typeof fetch>) => globalThis.fetch(...args) }));

const configuracion = {
  BLOOME_PRUEBAS_SUPABASE_URL: process.env.BLOOME_PRUEBAS_SUPABASE_URL,
  BLOOME_PRUEBAS_SUPABASE_PUBLICABLE: process.env.BLOOME_PRUEBAS_SUPABASE_PUBLICABLE,
  BLOOME_PRUEBAS_SUPABASE_SERVICIO: process.env.BLOOME_PRUEBAS_SUPABASE_SERVICIO,
  BLOOME_PRUEBAS_PRODUCTO: process.env.BLOOME_PRUEBAS_PRODUCTO,
  BLOOME_PRUEBAS_OTRO_PRODUCTO: process.env.BLOOME_PRUEBAS_OTRO_PRODUCTO,
  BLOOME_PRUEBAS_VENDEDOR_CORREO: process.env.BLOOME_PRUEBAS_VENDEDOR_CORREO,
  BLOOME_PRUEBAS_VENDEDOR_CLAVE: process.env.BLOOME_PRUEBAS_VENDEDOR_CLAVE,
  BLOOME_PRUEBAS_APPWRITE_ENDPOINT: process.env.BLOOME_PRUEBAS_APPWRITE_ENDPOINT,
  BLOOME_PRUEBAS_APPWRITE_PROYECTO: process.env.BLOOME_PRUEBAS_APPWRITE_PROYECTO,
};

function exigir(variable: keyof typeof configuracion) {
  const valor = configuracion[variable];
  if (!valor) throw new Error(`Falta ${variable} para las pruebas remotas.`);
  return valor;
}

const red: MonitorConexion = { estaConectado: async () => true, observar: () => () => {} };
const bytesPng = Uint8Array.from(atob('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+XrV0AAAAASUVORK5CYII='), (c) => c.charCodeAt(0));
const esperar = (milisegundos: number) => new Promise<void>((resolver) => setTimeout(resolver, milisegundos));

type EscenarioRemoto = EscenarioContratoChat & {
  observarCanal?: (recibir: (id: string) => void, recibirAjeno: (id: string) => void) => Promise<() => Promise<void>>;
};

async function preparar(proveedor: 'supabase' | 'appwrite'): Promise<EscenarioRemoto> {
  const url = exigir('BLOOME_PRUEBAS_SUPABASE_URL');
  const publicable = exigir('BLOOME_PRUEBAS_SUPABASE_PUBLICABLE');
  const admin = createClient(url, exigir('BLOOME_PRUEBAS_SUPABASE_SERVICIO'), { auth: { persistSession: false } });
  const productoId = exigir('BLOOME_PRUEBAS_PRODUCTO');
  const otroProducto = exigir('BLOOME_PRUEBAS_OTRO_PRODUCTO');

  async function conectar(email: string, password: string) {
    const cliente = createClient(url, publicable, { auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false } });
    const { data, error } = await cliente.auth.signInWithPassword({ email, password });
    if (error || !data.user) throw new Error('No fue posible abrir una sesión de prueba.');
    return { cliente, id: data.user.id };
  }
  async function crearCliente() {
    const email = `chat-${crypto.randomUUID()}@example.com`;
    const password = `${crypto.randomUUID()}-Aa9`;
    const { error } = await admin.auth.admin.createUser({ email, password, email_confirm: true });
    if (error) throw new Error('No fue posible aprovisionar un cliente de prueba.');
    return conectar(email, password);
  }

  const [cliente, vendedor, tercero] = await Promise.all([
    crearCliente(), conectar(exigir('BLOOME_PRUEBAS_VENDEDOR_CORREO'), exigir('BLOOME_PRUEBAS_VENDEDOR_CLAVE')), crearCliente(),
  ]);
  const comun = {
    datos: { productoId, clienteId: cliente.id, vendedorId: vendedor.id },
    otroProducto, terceroId: tercero.id, esperaEventoMs: 20_000,
    idMensaje: (orden: number) => `${cliente.id}-prueba-${orden}`,
  };
  if (proveedor === 'supabase') {
    const [appCliente, appVendedor, appTercero] = [cliente, vendedor, tercero].map(({ cliente }) => crearChatSupabase(cliente).repositorio);
    return {
      ...comun, cliente: appCliente, vendedor: appVendedor, tercero: appTercero,
      async prepararImagen(mensaje) {
        const referencia = `${mensaje.conversacionId}/${mensaje.autorId}/${mensaje.id}`;
        const { error } = await cliente.cliente.storage.from('chat-adjuntos').upload(referencia, bytesPng, { contentType: 'image/png' });
        if (error) throw new Error('No fue posible subir el PNG de prueba.');
        return referencia;
      },
      async verificarAdjuntoPrivado(_, referencia) {
        expect((await vendedor.cliente.storage.from('chat-adjuntos').download(referencia)).data?.size).toBe(bytesPng.length);
        expect((await tercero.cliente.storage.from('chat-adjuntos').download(referencia)).error).toBeTruthy();
      },
      cerrar: async () => {
        await Promise.all([cliente, vendedor, tercero].map(({ cliente }) => cliente.removeAllChannels()));
      },
    };
  }

  const config = {
    endpoint: exigir('BLOOME_PRUEBAS_APPWRITE_ENDPOINT'),
    proyecto: exigir('BLOOME_PRUEBAS_APPWRITE_PROYECTO'), plataforma: 'localhost',
  };
  const adaptadores = [cliente, vendedor, tercero].map(({ cliente }) => {
    const puente = crearPuenteAppwrite(cliente, url, publicable);
    const realtime = crearRealtimeAppwrite(config, puente, red);
    return { ...crearChatAppwrite(puente, realtime), puente, realtime };
  });
  const [appCliente, appVendedor, appTercero] = adaptadores;
  return {
    ...comun, cliente: appCliente.repositorio, vendedor: appVendedor.repositorio, tercero: appTercero.repositorio,
    prepararImagen: (mensaje) => appCliente.puente.subir(
      `${mensaje.conversacionId}/${mensaje.autorId}/${mensaje.id}`, bytesPng.slice().buffer, 'image/png', cliente.id,
    ),
    async verificarAdjuntoPrivado(mensaje, referencia) {
      const respuesta = await appVendedor.puente.descargar(referencia);
      expect(new Uint8Array(await respuesta.arrayBuffer())).toEqual(bytesPng);
      await expect(appTercero.puente.descargar(referencia)).rejects.toThrow();
      const { tablas } = await appTercero.realtime.obtener(tercero.id);
      await expect(tablas.getRow({
        databaseId: baseChatAppwrite, tableId: 'conversaciones', rowId: mensaje.conversacionId,
      })).rejects.toThrow();
      await expect(tablas.createRow({
        databaseId: baseChatAppwrite, tableId: 'conversaciones', rowId: crypto.randomUUID(),
        data: { clienteId: tercero.id, vendedorId: vendedor.id, productoId, general: false, clave: crypto.randomUUID() },
      })).rejects.toThrow();
    },
    async observarCanal(recibir, recibirAjeno) {
      const [receptor, ajeno] = await Promise.all([appVendedor.realtime.obtener(vendedor.id), appTercero.realtime.obtener(tercero.id)]);
      const [suscripcion, suscripcionAjena] = await Promise.all([
        receptor.realtime.subscribe<{ idDominio: string }>(canalFilas('mensajes'), ({ payload }) => recibir(payload.idDominio)),
        ajeno.realtime.subscribe<{ idDominio: string }>(canalFilas('mensajes'), ({ payload }) => recibirAjeno(payload.idDominio)),
      ]);
      return async () => { await Promise.all([suscripcion.unsubscribe(), suscripcionAjena.unsubscribe()]); };
    },
    cerrar: async () => { await Promise.all(adaptadores.map(({ realtime }) => realtime.reiniciar())); },
  };
}

if (process.env.BLOOME_PRUEBAS_REMOTAS_AISLADAS === 'si') {
  jest.setTimeout(60_000);
  jest.replaceProperty(Platform, 'OS', 'web');
  probarContratoChat('Supabase remoto de pruebas', () => preparar('supabase'));
  probarContratoChat('Appwrite remoto de pruebas', () => preparar('appwrite'));

  it('recibe un evento de Appwrite por WebSocket y el tercero queda excluido', async () => {
    const escenario = await preparar('appwrite');
    const recibidos = new Set<string>();
    const ajenos = new Set<string>();
    const enviados = new Set<string>();
    let cancelar: (() => Promise<void>) | undefined;
    try {
      const conversacion = await escenario.cliente.abrirConversacion(escenario.datos);
      cancelar = await escenario.observarCanal?.((id) => recibidos.add(id), (id) => ajenos.add(id));
      for (let intento = 1; intento <= 5; intento++) {
        await esperar(600);
        const id = escenario.idMensaje(intento);
        enviados.add(id);
        const mensaje: Mensaje = {
          id, autorId: escenario.datos.clienteId, conversacionId: conversacion.id,
          creadoEn: new Date().toISOString(), contenido: { tipo: 'texto', texto: 'Evento de Appwrite' },
        };
        await escenario.cliente.enviarMensaje(mensaje);
        await esperar(1200);
        if ([...enviados].some((id) => recibidos.has(id))) break;
      }
      expect([...enviados].some((id) => recibidos.has(id))).toBe(true);
      expect([...enviados].some((id) => ajenos.has(id))).toBe(false);
    } finally { await cancelar?.(); await escenario.cerrar?.(); }
  });
} else {
  it.skip('contratos remotos: requieren dos proyectos de pruebas y credenciales aisladas', () => {});
}
