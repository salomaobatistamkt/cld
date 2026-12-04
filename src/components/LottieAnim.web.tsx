import React from 'react';
import { View } from 'react-native';

/** No navegador não usamos Lottie: mostra o conteúdo reserva. */
export function LottieAnim({ size = 120, fallback }: { name: string; size?: number; loop?: boolean; fallback?: React.ReactNode }) {
  return <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>{fallback}</View>;
}
