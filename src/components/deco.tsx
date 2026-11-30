import { Ionicons } from '@expo/vector-icons';
import React, { useEffect } from 'react';
import { Text, View, ViewStyle } from 'react-native';
import Animated, { Easing, useAnimatedProps, useSharedValue, withTiming } from 'react-native-reanimated';
import Svg, { Circle, Defs, G, Path, Pattern, Rect } from 'react-native-svg';
import { colors, fonts } from '../theme';

const AnimatedCircle = Animated.createAnimatedComponent(Circle);

/** Padrão de ondas seigaiha (青海波) para fundos decorativos. */
export function Seigaiha({ opacity = 0.07, color = colors.kin, style }: { opacity?: number; color?: string; style?: ViewStyle }) {
  return (
    <View pointerEvents="none" style={[{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, opacity }, style]}>
      <Svg width="100%" height="100%">
        <Defs>
          <Pattern id="sei" width={40} height={20} patternUnits="userSpaceOnUse">
            {[0, 20].map((ox) => (
              <G key={ox}>
                {[18, 13, 8].map((r) => (
                  <Path key={r} d={`M ${ox + 20 - r} 20 A ${r} ${r} 0 0 1 ${ox + 20 + r} 20`} stroke={color} strokeWidth={1} fill="none" />
                ))}
              </G>
            ))}
            {[18, 13, 8].map((r) => (
              <Path key={`o${r}`} d={`M ${-r} 10 A ${r} ${r} 0 0 1 ${r} 10 M ${40 - r} 10 A ${r} ${r} 0 0 1 ${40 + r} 10`} stroke={color} strokeWidth={1} fill="none" />
            ))}
          </Pattern>
        </Defs>
        <Rect width="100%" height="100%" fill="url(#sei)" />
      </Svg>
    </View>
  );
}

/** Carimbo vermelho (estilo hanko) com um ícone ou texto curto. */
export function Hanko({
  icon,
  text,
  size = 40,
  color = colors.shu,
  rotate = -4,
  filled = true,
}: {
  icon?: React.ComponentProps<typeof Ionicons>['name'];
  text?: string;
  size?: number;
  color?: string;
  rotate?: number;
  filled?: boolean;
}) {
  const fg = filled ? colors.onShu : color;
  return (
    <View
      style={{
        width: size,
        height: size,
        borderRadius: size * 0.2,
        backgroundColor: filled ? color : 'transparent',
        borderWidth: filled ? 0 : 1.5,
        borderColor: color,
        alignItems: 'center',
        justifyContent: 'center',
        transform: [{ rotate: `${rotate}deg` }],
      }}
    >
      {icon ? <Ionicons name={icon} size={size * 0.52} color={fg} /> : null}
      {text ? <Text style={{ fontFamily: fonts.displayHeavy, fontSize: size * 0.5, color: fg, lineHeight: size * 0.7 }}>{text}</Text> : null}
    </View>
  );
}

/** Traço de pincel afinado nas pontas. */
export function BrushStroke({ width = 120, color = colors.shu, thickness = 5, style }: { width?: number; color?: string; thickness?: number; style?: ViewStyle }) {
  const h = thickness * 2;
  const t = thickness;
  const d = `M 0 ${h / 2} C ${width * 0.2} ${h / 2 - t * 0.6}, ${width * 0.6} ${h / 2 - t * 0.5}, ${width} ${h / 2 - t * 0.15} C ${width * 0.65} ${h / 2 + t * 0.4}, ${width * 0.25} ${h / 2 + t * 0.55}, 0 ${h / 2} Z`;
  return (
    <View style={style} pointerEvents="none">
      <Svg width={width} height={h}>
        <Path d={d} fill={color} />
      </Svg>
    </View>
  );
}

/** Ensō (円相): círculo zen que se completa com o progresso. */
export function Enso({
  size = 220,
  progress,
  color = colors.shu,
  track = colors.surface3,
  stroke = 10,
  children,
  duration = 600,
}: {
  size?: number;
  progress: number;
  color?: string;
  track?: string;
  stroke?: number;
  children?: React.ReactNode;
  duration?: number;
}) {
  const r = (size - stroke * 2) / 2;
  const c = 2 * Math.PI * r;
  const p = useSharedValue(0);
  useEffect(() => {
    p.value = withTiming(Math.max(0, Math.min(1, progress)), { duration, easing: Easing.out(Easing.cubic) });
  }, [progress, duration, p]);
  const props = useAnimatedProps(() => ({ strokeDashoffset: c * (1 - p.value) }));
  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      <Svg width={size} height={size} style={{ position: 'absolute', transform: [{ rotate: '-100deg' }] }}>
        <Circle cx={size / 2} cy={size / 2} r={r} stroke={track} strokeWidth={stroke * 0.5} fill="none" />
        <AnimatedCircle
          cx={size / 2}
          cy={size / 2}
          r={r}
          stroke={color}
          strokeWidth={stroke}
          strokeLinecap="round"
          fill="none"
          strokeDasharray={`${c} ${c}`}
          animatedProps={props}
        />
      </Svg>
      {children}
    </View>
  );
}

/** Ensō grande e apagado, decorando o canto dos cabeçalhos. */
export function EnsoMark({ size = 170, style }: { size?: number; style?: ViewStyle }) {
  const r = size / 2 - 14;
  const c = 2 * Math.PI * r;
  return (
    <View pointerEvents="none" style={[{ position: 'absolute', right: -40, top: -30, opacity: 0.09, transform: [{ rotate: '-20deg' }] }, style]}>
      <Svg width={size} height={size}>
        <Circle cx={size / 2} cy={size / 2} r={r} stroke={colors.shu} strokeWidth={14} strokeLinecap="round" fill="none" strokeDasharray={`${c * 0.86} ${c}`} />
      </Svg>
    </View>
  );
}
