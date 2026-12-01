import type { ImagenLocal } from './repositorio-chat';

export interface SelectorImagenes {
  // Resuelve null si la persona cancela la selección.
  elegirImagen(): Promise<ImagenLocal | null>;
}
