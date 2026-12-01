import '../global.css';

import { DMSans_400Regular } from '@expo-google-fonts/dm-sans/400Regular';
import { DMSans_600SemiBold } from '@expo-google-fonts/dm-sans/600SemiBold';
import { PlayfairDisplay_600SemiBold } from '@expo-google-fonts/playfair-display/600SemiBold';
import { useFonts } from 'expo-font';
import { DefaultTheme, Stack, ThemeProvider } from 'expo-router';
import * as PantallaInicio from 'expo-splash-screen';
import { StatusBar as BarraEstado } from 'expo-status-bar';
import { useEffect } from 'react';

import { colores } from '@/compartido/diseno/colores';
import { tipografias } from '@/compartido/diseno/tipografias';
import { Proveedores, useSesion } from '@/composicion/proveedores';

void PantallaInicio.preventAutoHideAsync().catch(() => {});

const tema = {
  ...DefaultTheme,
  colors: {
    ...DefaultTheme.colors,
    primary: colores.verdeProfundo,
    background: colores.crema,
    card: colores.crema,
    text: colores.verdeProfundo,
    border: colores.salvia,
  },
};

function Navegacion() {
  const { sesion } = useSesion();

  return (
    <Stack>
      <Stack.Screen name="index" options={{ title: 'Bloomé Skin' }} />
      <Stack.Protected guard={!sesion}>
        <Stack.Screen name="(publico)" options={{ headerShown: false }} />
      </Stack.Protected>
      <Stack.Protected guard={sesion?.rol === 'cliente'}>
        <Stack.Screen name="cliente" options={{ headerShown: false }} />
      </Stack.Protected>
      <Stack.Protected guard={sesion?.rol === 'vendedor'}>
        <Stack.Screen name="vendedor" options={{ title: 'Vendedor' }} />
      </Stack.Protected>
      <Stack.Protected guard={!!sesion}>
        <Stack.Screen name="chat" options={{ headerShown: false }} />
      </Stack.Protected>
    </Stack>
  );
}

export default function DisposicionRaiz() {
  const [fuentesCargadas, error] = useFonts({
    [tipografias.titulo]: PlayfairDisplay_600SemiBold,
    [tipografias.texto]: DMSans_400Regular,
    [tipografias.enfasis]: DMSans_600SemiBold,
  });

  useEffect(() => {
    if (fuentesCargadas || error) PantallaInicio.hide();
  }, [fuentesCargadas, error]);

  if (!fuentesCargadas && !error) return null;
  return (
    <Proveedores>
      <ThemeProvider value={tema}>
        <BarraEstado style="dark" />
        <Navegacion />
      </ThemeProvider>
    </Proveedores>
  );
}
