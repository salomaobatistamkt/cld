import React, { useEffect } from 'react';
import { Image, View } from 'react-native';
import Animated, { Easing, cancelAnimation, useAnimatedStyle, useSharedValue, withRepeat, withTiming } from 'react-native-reanimated';

const PATTERN = require('../../assets/logo-pattern.png');
const SHADE = require('../../assets/logo-shade.png');
const LIGHT = require('../../assets/logo-light.png');

/**
 * Logo 3D do Mangekyou Jiu-Jitsu. Só o desenho gira; a luz, o brilho e a sombra
 * ficam parados por cima, como uma esfera de vidro.
 */
export function Logo({ size = 48, spin = true, fast = false, shadow = true }: { size?: number; spin?: boolean; fast?: boolean; shadow?: boolean }) {
  const r = useSharedValue(0);
  useEffect(() => {
    cancelAnimation(r);
    if (!spin) return;
    r.value = r.value % 360;
    r.value = withRepeat(withTiming(r.value + 360, { duration: fast ? 1400 : 16000, easing: Easing.linear }), -1, false);
    return () => cancelAnimation(r);
  }, [spin, fast, r]);
  const a = useAnimatedStyle(() => ({ transform: [{ rotate: `${r.value}deg` }] }));
  const img = { width: size, height: size, position: 'absolute' as const };
  return (
    <View style={{ width: size, height: size }}>
      {shadow ? (
        <View style={{ position: 'absolute', left: size * 0.12, right: size * 0.12, bottom: -size * 0.08, height: size * 0.14, borderRadius: size, backgroundColor: 'rgba(0,0,0,0.55)', transform: [{ scaleY: 0.6 }] }} />
      ) : null}
      <Animated.View style={[img, a]}>
        <Image source={PATTERN} style={{ width: size, height: size }} />
      </Animated.View>
      <Image source={SHADE} style={img} />
      <Image source={LIGHT} style={img} />
    </View>
  );
}
