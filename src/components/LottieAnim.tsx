import LottieView from 'lottie-react-native';
import React from 'react';
import { Platform, View } from 'react-native';

const SOURCES = {
  enso: require('../../assets/lottie/enso.json'),
  carimbo: require('../../assets/lottie/carimbo.json'),
};

/** Animações Lottie do app (ensō a pincel, carimbo). No navegador mostra o fallback. */
export function LottieAnim({ name, size = 120, loop = false, fallback }: { name: keyof typeof SOURCES; size?: number; loop?: boolean; fallback?: React.ReactNode }) {
  if (Platform.OS === 'web') return <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>{fallback}</View>;
  return <LottieView source={SOURCES[name]} autoPlay loop={loop} style={{ width: size, height: size }} />;
}
