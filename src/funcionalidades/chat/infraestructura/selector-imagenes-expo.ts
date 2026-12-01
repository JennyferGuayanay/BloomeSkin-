import * as ImagePicker from 'expo-image-picker';

import type { SelectorImagenes } from '../aplicacion/selector-imagenes';

// Selector real del sistema. En Android 13+ abre el Photo Picker sin pedir permiso de galería.
export function crearSelectorImagenesExpo(): SelectorImagenes {
  return {
    async elegirImagen() {
      const resultado = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsEditing: false,
        quality: 0.8,
      });
      const imagen = resultado.canceled ? null : resultado.assets[0];
      return imagen ? { uri: imagen.uri, ancho: imagen.width, alto: imagen.height, mime: imagen.mimeType } : null;
    },
  };
}
