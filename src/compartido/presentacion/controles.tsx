import { Link, type Href } from 'expo-router';
import type { PropsWithChildren } from 'react';
import { Pressable, ScrollView, Text, type TextProps, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

export function PantallaProvisional({ titulo, children }: PropsWithChildren<{ titulo: string }>) {
  const { bottom, left, right } = useSafeAreaInsets();
  return (
    <ScrollView
      className="flex-1 bg-crema"
      contentInsetAdjustmentBehavior="automatic"
      contentContainerStyle={{ paddingBottom: bottom + 24, paddingLeft: left + 24, paddingRight: right + 24 }}
      keyboardShouldPersistTaps="handled">
      <View className="mx-auto w-full max-w-xl gap-4 pt-6">
        <Text accessibilityRole="header" className="font-titulo text-3xl text-verde-profundo">{titulo}</Text>
        {children}
      </View>
    </ScrollView>
  );
}

export function Texto({ children, ...propiedades }: TextProps) {
  return <Text className="font-texto text-base text-verde-profundo" {...propiedades}>{children}</Text>;
}

export function Accion({ etiqueta, ejecutar, deshabilitada = false }: {
  etiqueta: string;
  ejecutar: () => void;
  deshabilitada?: boolean;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: deshabilitada }}
      aria-disabled={deshabilitada}
      className="min-h-12 justify-center rounded-lg bg-salvia px-4 py-3 active:opacity-70 disabled:opacity-50"
      disabled={deshabilitada}
      onPress={ejecutar}>
      <Text className="font-enfasis text-base text-verde-profundo">{etiqueta}</Text>
    </Pressable>
  );
}

export function Enlace({ ruta, etiqueta }: { ruta: Href; etiqueta: string }) {
  return (
    <Link href={ruta} asChild>
      <Pressable accessibilityRole="link" className="min-h-12 justify-center rounded-lg bg-petalo px-4 py-3 active:opacity-70">
        <Text className="font-enfasis text-base text-verde-profundo">{etiqueta}</Text>
      </Pressable>
    </Link>
  );
}
