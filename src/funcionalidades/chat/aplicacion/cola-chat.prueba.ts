import type { MonitorConexion } from '@/compartido/aplicacion/monitor-conexion';

import type { Mensaje } from '../dominio/conversacion';
import { crearColaChat, type PendienteChat, type PersistenciaColaChat } from './cola-chat';

const texto: Mensaje = {
  id: 'cliente-1-texto', autorId: 'cliente-1', conversacionId: 'conversacion-1',
  creadoEn: '2026-12-01T05:00:00.000Z', contenido: { tipo: 'texto', texto: 'Hola 🌿' },
};
const foto: Mensaje = { ...texto, id: 'cliente-1-foto', contenido: { tipo: 'imagen', referencia: '' } };

function escenario() {
  let conectado = false;
  const oyentes = new Set<(estado: boolean) => void>();
  const filas = new Map<string, PendienteChat>();
  const clave = (autor: string, id: string) => `${autor}/${id}`;
  const red: MonitorConexion = {
    estaConectado: async () => conectado,
    observar(recibir) { oyentes.add(recibir); return () => { oyentes.delete(recibir); }; },
  };
  const persistencia: PersistenciaColaChat = {
    listar: async (autor) => [...filas.values()].filter(({ mensaje }) => mensaje.autorId === autor),
    async guardar(fila) { filas.set(clave(fila.mensaje.autorId, fila.mensaje.id), fila); },
    async quitar(autor, id) { filas.delete(clave(autor, id)); },
    async conservarImagen(imagen, id) { return { ...imagen, uri: `file:///persistente/${id}.jpg` }; },
    borrarImagen: jest.fn(async () => {}),
  };
  const enviar = jest.fn(async (mensaje: Mensaje) => mensaje);
  const subir = jest.fn(async () => 'conversacion-1/cliente-1/cliente-1-foto');
  return {
    persistencia, enviar, subir,
    crear: () => crearColaChat(persistencia, { enviarMensaje: enviar }, { subirImagen: subir }, red),
    conectar() { conectado = true; oyentes.forEach((recibir) => recibir(true)); },
  };
}

async function esperar(condicion: () => boolean | Promise<boolean>) {
  for (let i = 0; i < 100; i++) {
    if (await condicion()) return;
    await new Promise((resolver) => setTimeout(resolver, 10));
  }
  throw new Error('La cola no alcanzó el estado esperado.');
}

it('conserva texto e imagen entre instancias y los entrega con los mismos IDs al reconectar', async () => {
  const prueba = escenario();
  const primera = prueba.crear();
  const cerrarPrimera = primera.activar(texto.autorId, jest.fn());
  try {
    await primera.encolar(texto);
    await primera.encolar(foto, { uri: 'file:///tmp.jpg', ancho: 128, alto: 128 });
    expect(prueba.enviar).not.toHaveBeenCalled();
    expect((await prueba.persistencia.listar(texto.autorId))[1].imagenLocal?.uri).toContain('/persistente/');
  } finally {
    cerrarPrimera();
  }

  const siguiente = prueba.crear();
  const enviado = jest.fn();
  const cerrar = siguiente.activar(texto.autorId, enviado);
  try {
    await esperar(async () => (await prueba.persistencia.listar(texto.autorId)).length === 2);
    prueba.conectar();
    await esperar(() => enviado.mock.calls.length === 2);
    expect(prueba.enviar.mock.calls.map(([mensaje]) => mensaje.id)).toEqual([texto.id, foto.id]);
    expect(prueba.subir).toHaveBeenCalledTimes(1);
    expect(prueba.persistencia.borrarImagen).toHaveBeenCalledTimes(1);
    await expect(prueba.persistencia.listar(texto.autorId)).resolves.toEqual([]);
  } finally {
    cerrar();
  }
});

it('reintenta una imagen sin volver a subirla cuando solo falló la escritura del mensaje', async () => {
  const prueba = escenario();
  prueba.enviar.mockRejectedValueOnce(new Error('Sin respuesta'));
  const cola = prueba.crear();
  const enviado = jest.fn();
  await cola.encolar(foto, { uri: 'file:///tmp.jpg', ancho: 4, alto: 4 });
  prueba.conectar();
  const cerrar = cola.activar(foto.autorId, enviado);
  try {
    await esperar(async () => !!(await prueba.persistencia.listar(foto.autorId))[0]?.error);
    await cola.reintentar(foto.autorId, foto.id);
    await esperar(() => enviado.mock.calls.length === 1);
    expect(prueba.subir).toHaveBeenCalledTimes(1);
    expect(prueba.enviar.mock.calls.map(([mensaje]) => mensaje.id)).toEqual([foto.id, foto.id]);
  } finally {
    cerrar();
  }
});

it('solo procesa pendientes de la cuenta activa', async () => {
  const prueba = escenario();
  const cola = prueba.crear();
  const otra = { ...texto, id: 'cliente-2-texto', autorId: 'cliente-2' };
  await cola.encolar(texto);
  await cola.encolar(otra);
  prueba.conectar();
  const enviado = jest.fn();
  const cerrar = cola.activar(otra.autorId, enviado);
  try {
    await esperar(() => enviado.mock.calls.length === 1);
    expect(prueba.enviar).toHaveBeenCalledWith(otra);
    await expect(prueba.persistencia.listar(texto.autorId)).resolves.toHaveLength(1);
  } finally { cerrar(); }
});
