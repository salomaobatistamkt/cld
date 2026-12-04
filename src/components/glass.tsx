import { BlurTargetView, BlurView } from 'expo-blur';
import { GlassView, isLiquidGlassAvailable } from 'expo-glass-effect';
import { LinearGradient } from 'expo-linear-gradient';
import React, { createContext, useCallback, useContext, useMemo, useRef, useState } from 'react';
import { Platform, Pressable, StyleProp, StyleSheet, Text, useWindowDimensions, View, ViewStyle } from 'react-native';
import Animated, { Easing, FadeIn, FadeOut, ZoomIn } from 'react-native-reanimated';
import Svg, { Defs, RadialGradient, Rect, Stop } from 'react-native-svg';
import { colors, fonts, radius } from '../theme';

/** iOS 26+ tem o "Liquid Glass" nativo da Apple. Nos demais, desfoque + brilho desenhado. */
export const NATIVE_GLASS = Platform.OS === 'ios' && isLiquidGlassAvailable();

// No Android o desfoque precisa saber qual vista está atrás dele.
type ViewRef = React.ComponentRef<typeof View>;
const BlurTargetCtx = createContext<React.RefObject<ViewRef | null> | null>(null);

export function GlassRoot({ children }: { children: React.ReactNode }) {
  const ref = useRef<ViewRef>(null);
  return (
    <BlurTargetCtx.Provider value={ref}>
      <BlurTargetView ref={ref} style={{ flex: 1 }}>
        {children}
      </BlurTargetView>
    </BlurTargetCtx.Provider>
  );
}

/**
 * Superfície de vidro.
 * - `blur`: desfoca o que está atrás (barra de abas, balões, folhas). Fica FORA do GlassRoot.
 * - sem `blur`: vidro translúcido com brilho na borda (cartões, dentro das telas).
 */
export function Glass({
  children,
  style,
  blur = false,
  tint = 'neutral',
  r = radius.lg,
}: {
  children?: React.ReactNode;
  style?: StyleProp<ViewStyle>;
  blur?: boolean;
  tint?: 'neutral' | 'shu' | 'strong';
  r?: number;
}) {
  const target = useContext(BlurTargetCtx);
  const fill = tint === 'shu' ? 'rgba(210,69,47,0.20)' : tint === 'strong' ? 'rgba(28,26,24,0.62)' : 'rgba(255,255,255,0.04)';

  if (blur && NATIVE_GLASS) {
    return (
      <GlassView glassEffectStyle="regular" colorScheme="dark" tintColor={tint === 'shu' ? 'rgba(210,69,47,0.35)' : undefined} style={[{ borderRadius: r, overflow: 'hidden' }, style]}>
        {children}
      </GlassView>
    );
  }

  return (
    <View style={[{ borderRadius: r, overflow: 'hidden' }, style]}>
      {blur ? (
        <BlurView
          intensity={Platform.OS === 'android' ? 60 : 40}
          tint="dark"
          blurMethod="dimezisBlurViewSdk31Plus"
          blurTarget={target ?? undefined}
          style={StyleSheet.absoluteFill}
        />
      ) : null}
      <View pointerEvents="none" style={[StyleSheet.absoluteFill, { backgroundColor: fill }]} />
      {/* reflexo de luz no topo, como no vidro da Apple */}
      <LinearGradient
        pointerEvents="none"
        colors={['rgba(255,255,255,0.10)', 'rgba(255,255,255,0.015)', 'rgba(255,255,255,0)']}
        locations={[0, 0.4, 1]}
        style={StyleSheet.absoluteFill}
      />
      <View pointerEvents="none" style={[StyleSheet.absoluteFill, { borderRadius: r, borderWidth: 1, borderColor: 'rgba(255,255,255,0.13)', borderTopColor: 'rgba(255,255,255,0.26)' }]} />
      {children}
    </View>
  );
}

/** Fundo da tela: brilhos de cor bem suaves para o vidro ter o que refratar. */
export function Backdrop() {
  const { width, height } = useWindowDimensions();
  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      <Svg width={width} height={height}>
        <Defs>
          <RadialGradient id="g1" cx="85%" cy="8%" r="55%">
            <Stop offset="0" stopColor={colors.shu} stopOpacity="0.30" />
            <Stop offset="1" stopColor={colors.shu} stopOpacity="0" />
          </RadialGradient>
          <RadialGradient id="g2" cx="5%" cy="55%" r="55%">
            <Stop offset="0" stopColor={colors.kin} stopOpacity="0.13" />
            <Stop offset="1" stopColor={colors.kin} stopOpacity="0" />
          </RadialGradient>
          <RadialGradient id="g3" cx="90%" cy="95%" r="50%">
            <Stop offset="0" stopColor={colors.shuDeep} stopOpacity="0.28" />
            <Stop offset="1" stopColor={colors.shuDeep} stopOpacity="0" />
          </RadialGradient>
        </Defs>
        <Rect width="100%" height="100%" fill="url(#g1)" />
        <Rect width="100%" height="100%" fill="url(#g2)" />
        <Rect width="100%" height="100%" fill="url(#g3)" />
      </Svg>
    </View>
  );
}

// ---------- Balão de ajuda "?" ----------
type Tip = { text: string; title?: string; x: number; y: number; w: number; h: number };
const TipCtx = createContext<(t: Tip | null) => void>(() => {});

/** Fica na raiz do app, fora do GlassRoot, para o balão desfocar o que está atrás. */
export function TipHost({ children }: { children: React.ReactNode }) {
  const [tip, setTip] = useState<Tip | null>(null);
  const { width, height } = useWindowDimensions();
  const show = useCallback((t: Tip | null) => setTip(t), []);
  const W = Math.min(300, width - 32);
  let left = 16;
  let top = 0;
  let below = true;
  if (tip) {
    left = Math.max(16, Math.min(width - W - 16, tip.x + tip.w / 2 - W / 2));
    below = tip.y + tip.h + 180 < height;
    top = below ? tip.y + tip.h + 10 : Math.max(40, tip.y - 10);
  }
  return (
    <TipCtx.Provider value={show}>
      {children}
      {tip ? (
        <Animated.View entering={FadeIn.duration(160)} exiting={FadeOut.duration(140)} style={StyleSheet.absoluteFill}>
          <Pressable style={StyleSheet.absoluteFill} onPress={() => setTip(null)} accessibilityLabel="Fechar ajuda" />
          <Animated.View
            entering={ZoomIn.duration(260).easing(Easing.bezier(0.22, 1, 0.36, 1))}
            style={{ position: 'absolute', left, width: W, ...(below ? { top } : { bottom: height - top }) }}
          >
            <Glass blur tint="strong" r={20} style={{ padding: 16 }}>
              {tip.title ? <Text style={{ fontFamily: fonts.bodyBold, fontSize: 15, color: colors.text, marginBottom: 4 }}>{tip.title}</Text> : null}
              <Text style={{ fontFamily: fonts.body, fontSize: 14, lineHeight: 20, color: colors.textDim }}>{tip.text}</Text>
            </Glass>
          </Animated.View>
        </Animated.View>
      ) : null}
    </TipCtx.Provider>
  );
}

/** Botão "?" pequeno que abre o balão com a explicação. */
export function Info({ text, title, size = 22 }: { text: string; title?: string; size?: number }) {
  const show = useContext(TipCtx);
  const ref = useRef<ViewRef>(null);
  const open = useMemo(
    () => () =>
      ref.current?.measureInWindow((x: number, y: number, w: number, h: number) => {
        show({ text, title, x, y, w, h });
      }),
    [show, text, title],
  );
  return (
    <Pressable ref={ref} onPress={open} hitSlop={10} accessibilityLabel="Ajuda" accessibilityHint={text}>
      <Glass r={size / 2} style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
        <Text style={{ fontFamily: fonts.bodyBold, fontSize: size * 0.58, color: colors.textDim, lineHeight: size * 0.8 }}>?</Text>
      </Glass>
    </Pressable>
  );
}
