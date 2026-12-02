import { crearCompras } from '@/funcionalidades/compras/aplicacion/compras';
import { crearCarritoSimulado } from '@/funcionalidades/compras/infraestructura/carrito-simulado';

import { crearDependenciasSimuladas } from './crear-dependencias';

const cliente = 'cliente-demo';
const vendedor = 'vendedor-demo';
const producto = 'producto-1';
const otroProducto = 'producto-2';

describe('Publicación y flujos de cliente', () => {
  it('guarda el nombre del registro y refleja cambios de ambos roles en el chat general', async () => {
    const app = crearDependenciasSimuladas();
    const sesion = await app.autenticacion.registrarCliente({
      nombre: '  Ana María ', correo: 'ana@example.invalid', clave: 'clave-prueba',
    });
    const nuevaCliente = sesion!.id;
    const perfilCliente = await app.perfiles.obtener(nuevaCliente);
    expect(perfilCliente.nombre).toBe('Ana María');
    const general = await app.chat.iniciarConversacionGeneral(nuevaCliente);
    await app.perfiles.guardar(nuevaCliente, { ...perfilCliente, nombre: 'Ana' });
    await app.perfiles.guardar(vendedor, { ...await app.perfiles.obtener(vendedor), nombre: 'Tienda Bloomé' });
    await expect(app.chat.resumenes.obtener(general.id, vendedor)).resolves.toMatchObject({
      producto: null, contraparte: { nombre: 'Ana' },
    });
    await expect(app.chat.resumenes.obtener(general.id, nuevaCliente)).resolves.toMatchObject({
      producto: null, contraparte: { nombre: 'Tienda Bloomé' },
    });
  });

  it('retira productos de catálogo y ficha y bloquea añadir o iniciar una consulta al desactivar', async () => {
    const app = crearDependenciasSimuladas();
    const conversacion = await app.chat.iniciarConsulta(cliente, producto);
    await app.compras.agregar(cliente, producto);
    await app.gestionVendedor.cambiarPublicacion(vendedor, producto, false);

    expect((await app.catalogo.listar()).some(({ id }) => id === producto)).toBe(false);
    await expect(app.catalogo.obtenerFicha(producto)).rejects.toThrow('ya no está disponible');
    await expect(app.compras.agregar(cliente, producto)).rejects.toThrow('ya no está disponible');
    await expect(app.compras.cambiarCantidad(cliente, producto, 2)).rejects.toThrow('ya no está disponible');
    await expect(app.chat.iniciarConsulta(cliente, producto)).rejects.toThrow('ya no está disponible');

    await expect(app.chat.listarConversaciones(cliente)).resolves.toEqual([conversacion]);
    await expect(app.chat.listarMensajes(conversacion.id, cliente)).resolves.toEqual([]);
    await expect(app.compras.cotizar(cliente)).resolves.toMatchObject({ puedeConfirmar: false });
    await expect(app.compras.confirmar(cliente)).rejects.toThrow('Quita los productos');
    await expect(app.compras.listarPedidos(cliente)).resolves.toEqual([]);
    await expect(app.compras.quitar(cliente, producto)).resolves.toMatchObject({ lineas: [] });
  });

  it('calcula importes y guarda el pedido con los productos y cantidades del carrito', async () => {
    const app = crearDependenciasSimuladas();
    await app.compras.agregar(cliente, otroProducto);
    await Promise.all([app.compras.agregar(cliente, producto), app.compras.agregar(cliente, producto)]);
    const resumen = await app.compras.cambiarCantidad(cliente, otroProducto, 3);
    expect(resumen).toMatchObject({ totalCentavos: 8900, totalArticulos: 5, puedeConfirmar: true });

    const pedido = await app.compras.confirmar(cliente);
    expect(pedido).toMatchObject({
      totalCentavos: 8900,
      lineas: [
        { productoId: otroProducto, cantidad: 3, precioCentavos: 1900, subtotalCentavos: 5700 },
        { productoId: producto, cantidad: 2, precioCentavos: 1600, subtotalCentavos: 3200 },
      ],
    });
    await expect(app.compras.cotizar(cliente)).resolves.toMatchObject({ lineas: [], totalCentavos: 0 });
    await app.gestionVendedor.cambiarPublicacion(vendedor, producto, false);
    await expect(app.compras.listarPedidos(cliente)).resolves.toEqual([pedido]);
    await expect(app.compras.listarPedidos('cliente-distinto')).resolves.toEqual([]);
  });

  it('rechaza cantidades inválidas, evita pedidos duplicados y aísla los carritos', async () => {
    const app = crearDependenciasSimuladas();
    await app.compras.agregar(cliente, producto);
    await expect(app.compras.cambiarCantidad(cliente, producto, 1.5)).rejects.toThrow('entera válida');
    await expect(app.compras.cotizar('cliente-distinto')).resolves.toMatchObject({ lineas: [] });
    const resultados = await Promise.allSettled([app.compras.confirmar(cliente), app.compras.confirmar(cliente)]);
    expect(resultados.map(({ status }) => status)).toEqual(['fulfilled', 'rejected']);
    await expect(app.compras.listarPedidos(cliente)).resolves.toHaveLength(1);
  });

  it('conserva el carrito cuando falla la escritura del pedido', async () => {
    const app = crearDependenciasSimuladas();
    const compras = crearCompras(crearCarritoSimulado(), {
      listar: async () => [],
      crear: async () => { throw new Error('No se pudo guardar.'); },
    }, app.catalogo);
    await compras.agregar(cliente, producto);
    await expect(compras.confirmar(cliente)).rejects.toThrow('No se pudo guardar');
    await expect(compras.cotizar(cliente)).resolves.toMatchObject({ totalArticulos: 1 });
  });

  it('aísla favoritos por cliente y excluye productos desactivados de la vista', async () => {
    const app = crearDependenciasSimuladas();
    await expect(app.favoritos.marcar(cliente, producto, true)).resolves.toEqual([producto]);
    await expect(app.favoritos.listar('cliente-distinto')).resolves.toEqual([]);
    await expect(app.favoritos.listarProductos(cliente)).resolves.toMatchObject([{ id: producto }]);
    await app.gestionVendedor.cambiarPublicacion(vendedor, producto, false);
    await expect(app.favoritos.listarProductos(cliente)).resolves.toEqual([]);
    await expect(app.favoritos.marcar(cliente, producto, false)).resolves.toEqual([]);
  });

  it('protege los productos de otro vendedor y admite crear y editar el propio', async () => {
    const app = crearDependenciasSimuladas();
    const [actual] = await app.gestionVendedor.listar(vendedor);
    await expect(app.gestionVendedor.cambiarPublicacion('otro', actual.id, false)).rejects.toThrow();
    await expect(app.gestionVendedor.guardarProducto('otro', actual)).rejects.toThrow();
    const guardado = await app.gestionVendedor.guardarProducto(vendedor, { ...actual, nombre: '  Edición del vendedor  ' });
    expect(guardado.nombre).toBe('Edición del vendedor');
    const nuevo = await app.gestionVendedor.guardarProducto(vendedor, { ...actual, id: 'nuevo', activo: false });
    expect(nuevo.vendedorId).toBe(vendedor);
    expect((await app.catalogo.listar()).some(({ id }) => id === 'nuevo')).toBe(false);
    const ficha = { ...await app.gestionVendedor.obtenerFicha(vendedor, producto), productoId: nuevo.id };
    await expect(app.gestionVendedor.guardarFicha('otro', ficha)).rejects.toThrow();
    await app.gestionVendedor.guardarFicha(vendedor, ficha);
    await expect(app.catalogo.obtenerFicha(nuevo.id)).rejects.toThrow();
    await app.gestionVendedor.cambiarPublicacion(vendedor, nuevo.id, true);
    await expect(app.catalogo.obtenerFicha(nuevo.id)).resolves.toEqual(ficha);
  });

  it('devuelve los tipos empatados y recomienda solo productos publicados', async () => {
    const app = crearDependenciasSimuladas();
    await app.gestionVendedor.cambiarPublicacion(vendedor, producto, false);
    const resultado = await app.evaluarPiel([
      { preguntaId: 'a', tipo: 'normal' },
      { preguntaId: 'a', tipo: 'mixta' },
      { preguntaId: 'b', tipo: 'seca' },
    ]);
    expect(resultado.tipos).toEqual(['seca', 'mixta']);
    expect(resultado.recomendaciones.length).toBeGreaterThan(0);
    expect(resultado.recomendaciones.some(({ id }) => id === producto)).toBe(false);
    await expect(app.evaluarPiel([])).rejects.toThrow();
  });
});
