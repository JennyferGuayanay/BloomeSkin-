type ImagenSeleccionada = Readonly<{ uri: string; mime?: string }>;

export interface Multimedia {
  guardarAvatar(usuarioId: string, imagen: ImagenSeleccionada): Promise<void>;
  guardarFotoProducto(vendedorId: string, productoId: string, imagen: ImagenSeleccionada): Promise<void>;
}
