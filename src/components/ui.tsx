import { Ionicons } from '@expo/vector-icons';
import React, { useEffect, useState } from 'react';
import { Modal, Platform, Pressable, ScrollView, StyleProp, StyleSheet, Text, TextInput, TextInputProps, View, ViewStyle } from 'react-native';
import Animated, {
  Easing,
  FadeIn,
  FadeInDown,
  FadeOut,
  SlideInDown,
  SlideOutDown,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Belt, beltColors, colors, fonts, radius, space, type } from '../theme';
import { Backdrop, Glass, Info } from './glass';

export type IconName = React.ComponentProps<typeof Ionicons>['name'];

/** Curva padrão: desacelera suave no fim, sem quique. */
export const EASE = Easing.bezier(0.22, 1, 0.36, 1);

/** Botão que encolhe levemente ao toque (mola). */
export function PressableScale({
  children,
  onPress,
  style,
  disabled,
  scaleTo = 0.96,
  accessibilityLabel,
}: {
  children: React.ReactNode;
  onPress?: () => void;
  style?: StyleProp<ViewStyle>;
  disabled?: boolean;
  scaleTo?: number;
  accessibilityLabel?: string;
}) {
  const s = useSharedValue(1);
  const a = useAnimatedStyle(() => ({ transform: [{ scale: s.value }] }));
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityLabel={accessibilityLabel}
      accessibilityRole="button"
      onPressIn={() => (s.value = withTiming(scaleTo, { duration: 140, easing: EASE }))}
      onPressOut={() => (s.value = withTiming(1, { duration: 260, easing: EASE }))}
    >
      <Animated.View style={[a, style, disabled && { opacity: 0.4 }]}>{children}</Animated.View>
    </Pressable>
  );
}

/** Entrada em cascata para listas e cartões. */
export function Appear({ children, index = 0, style }: { children: React.ReactNode; index?: number; style?: StyleProp<ViewStyle> }) {
  return (
    <Animated.View entering={FadeInDown.delay(Math.min(index, 12) * 45).duration(520).easing(EASE)} style={style}>
      {children}
    </Animated.View>
  );
}

export function Screen({
  title,
  subtitle,
  info,
  eyebrow,
  right,
  onBack,
  children,
}: {
  title: string;
  /** texto pequeno sob o título (use pouco; prefira `info`) */
  subtitle?: string;
  /** explicação que aparece no balão do "?" ao lado do título */
  info?: string;
  eyebrow?: string;
  right?: React.ReactNode;
  onBack?: () => void;
  children: React.ReactNode;
}) {
  const insets = useSafeAreaInsets();
  return (
    <View style={styles.screen}>
      <Backdrop />
      <ScrollView contentContainerStyle={{ paddingBottom: 150 }} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
        <View style={[styles.header, { paddingTop: insets.top + space.md }]}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm }}>
            {onBack ? (
              <PressableScale onPress={onBack} style={styles.back} accessibilityLabel="Voltar">
                <Ionicons name="chevron-back" size={22} color={colors.text} />
              </PressableScale>
            ) : null}
            <View style={{ flex: 1 }} />
            {right}
          </View>
          <Animated.View entering={FadeInDown.duration(520).easing(EASE)}>
            {eyebrow ? <Text style={[type.label, { color: colors.kin, marginTop: space.sm }]}>{eyebrow}</Text> : null}
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 4 }}>
              <Text style={[onBack ? type.h1 : type.hero, { flexShrink: 1 }]} numberOfLines={3}>
                {title}
              </Text>
              {info ? <Info text={info} title={title} /> : null}
            </View>
            {subtitle ? <Text style={[type.small, { marginTop: 8 }]}>{subtitle}</Text> : null}
          </Animated.View>
        </View>
        <View style={{ paddingHorizontal: space.lg, gap: space.md }}>{children}</View>
      </ScrollView>
    </View>
  );
}

export function Card({ children, style, onPress, tone }: { children: React.ReactNode; style?: StyleProp<ViewStyle>; onPress?: () => void; tone?: 'shu' | 'kin' }) {
  const g = (
    <Glass tint={tone === 'shu' ? 'shu' : 'neutral'} r={radius.md} style={[styles.card, style]}>
      {children}
    </Glass>
  );
  if (onPress)
    return (
      <PressableScale onPress={onPress} scaleTo={0.98}>
        {g}
      </PressableScale>
    );
  return g;
}

export function SectionLabel({ children, right, info }: { children: React.ReactNode; right?: React.ReactNode; info?: string }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: space.lg, gap: 8 }}>
      <View style={{ width: 7, height: 7, borderRadius: 1.5, backgroundColor: colors.shu, transform: [{ rotate: '45deg' }] }} />
      <Text style={[type.label, { color: colors.textDim }]}>{children}</Text>
      {info ? <Info text={info} size={18} /> : null}
      <View style={{ flex: 1 }} />
      {right}
    </View>
  );
}

export function Chip({ label, active, onPress, icon }: { label: string; active?: boolean; onPress?: () => void; icon?: IconName }) {
  return (
    <PressableScale onPress={onPress} style={[styles.chip, active && styles.chipActive]}>
      {icon ? <Ionicons name={icon} size={14} color={active ? colors.onShu : colors.textDim} style={{ marginRight: 5 }} /> : null}
      <Text style={[styles.chipText, active && { color: colors.onShu }]}>{label}</Text>
    </PressableScale>
  );
}

export function ChipRow({ children }: { children: React.ReactNode }) {
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: space.sm, paddingRight: space.lg }} style={{ marginHorizontal: -space.lg, paddingLeft: space.lg }}>
      {children}
    </ScrollView>
  );
}

export function Button({
  label,
  onPress,
  variant = 'primary',
  icon,
  disabled,
  style,
}: {
  label: string;
  onPress: () => void;
  variant?: 'primary' | 'secondary' | 'ghost' | 'danger';
  icon?: IconName;
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
}) {
  const bg = variant === 'primary' ? colors.shu : variant === 'danger' ? colors.danger : variant === 'secondary' ? colors.surface3 : 'transparent';
  const fg = variant === 'primary' || variant === 'danger' ? colors.onShu : colors.text;
  return (
    <PressableScale
      onPress={onPress}
      disabled={disabled}
      style={[styles.button, { backgroundColor: bg }, variant === 'ghost' && { borderWidth: 1, borderColor: colors.borderStrong }, style]}
    >
      {icon ? <Ionicons name={icon} size={18} color={fg} style={{ marginRight: 8 }} /> : null}
      <Text style={{ color: fg, fontFamily: fonts.bodyBold, fontSize: 15, letterSpacing: 0.3 }}>{label}</Text>
    </PressableScale>
  );
}

export function IconButton({ icon, onPress, label, color, size = 38 }: { icon: IconName; onPress: () => void; label: string; color?: string; size?: number }) {
  return (
    <PressableScale onPress={onPress} accessibilityLabel={label} style={[styles.iconBtn, { width: size, height: size, borderRadius: size / 2 }]} scaleTo={0.88}>
      <Ionicons name={icon} size={size * 0.5} color={color ?? colors.text} />
    </PressableScale>
  );
}

export function ProgressBar({ value, color, height = 5 }: { value: number; color?: string; height?: number }) {
  const w = useSharedValue(0);
  useEffect(() => {
    w.value = withTiming(Math.max(0, Math.min(1, value)), { duration: 800, easing: EASE });
  }, [value, w]);
  const a = useAnimatedStyle(() => ({ width: `${w.value * 100}%` }));
  return (
    <View style={[styles.track, { height, borderRadius: height / 2 }]}>
      <Animated.View style={[{ height: '100%', borderRadius: height / 2, backgroundColor: color ?? colors.shu }, a]} />
    </View>
  );
}

export function Toggle({ value, onChange, label, hint }: { value: boolean; onChange: (v: boolean) => void; label: string; hint?: string }) {
  const x = useSharedValue(value ? 1 : 0);
  useEffect(() => {
    x.value = withTiming(value ? 1 : 0, { duration: 260, easing: EASE });
  }, [value, x]);
  const knob = useAnimatedStyle(() => ({ transform: [{ translateX: x.value * 20 }] }));
  const track = useAnimatedStyle(() => ({ backgroundColor: x.value > 0.5 ? colors.shu : colors.surface3 }));
  return (
    <Pressable onPress={() => onChange(!value)} style={styles.toggleRow} accessibilityRole="switch" accessibilityState={{ checked: value }}>
      <View style={{ flex: 1 }}>
        <Text style={type.body}>{label}</Text>
        {hint ? <Text style={type.small}>{hint}</Text> : null}
      </View>
      <Animated.View style={[styles.switch, track]}>
        <Animated.View style={[styles.knob, knob]} />
      </Animated.View>
    </Pressable>
  );
}

/** Faixa de jiu-jitsu desenhada, com ponteira e graus. */
export function BeltBadge({ belt, degrees, size = 'sm' }: { belt: Belt; degrees?: number; size?: 'sm' | 'md' | 'lg' }) {
  const c = beltColors[belt];
  const dims = { sm: [30, 9], md: [80, 16], lg: [220, 30] }[size];
  const [w, h] = dims;
  return (
    <View
      style={{
        flexDirection: 'row',
        width: w,
        height: h,
        borderRadius: 2,
        backgroundColor: c.bg,
        overflow: 'hidden',
        borderWidth: belt === 'P' ? 1 : 0,
        borderColor: colors.borderStrong,
      }}
    >
      <View style={{ flex: 1 }} />
      <View
        style={{
          width: w * 0.3,
          backgroundColor: belt === 'P' ? colors.shu : '#111',
          flexDirection: 'row',
          justifyContent: 'flex-end',
          alignItems: 'center',
          paddingHorizontal: 3,
          gap: size === 'lg' ? 5 : 2,
        }}
      >
        {Array.from({ length: degrees ?? 0 }).map((_, i) => (
          <View key={i} style={{ width: size === 'lg' ? 5 : 1.5, height: '78%', backgroundColor: '#F5F0E4' }} />
        ))}
      </View>
      <View style={{ width: w * 0.07 }} />
    </View>
  );
}

export function Accordion({ title, subtitle, left, children, initiallyOpen }: { title: string; subtitle?: string; left?: React.ReactNode; children: React.ReactNode; initiallyOpen?: boolean }) {
  const [open, setOpen] = useState(!!initiallyOpen);
  const rot = useSharedValue(initiallyOpen ? 1 : 0);
  const a = useAnimatedStyle(() => ({ transform: [{ rotate: `${rot.value * 180}deg` }] }));
  return (
    <View style={[styles.card, { padding: 0, overflow: 'hidden' }]}>
      <Pressable
        onPress={() => {
          rot.value = withTiming(open ? 0 : 1, { duration: 280, easing: EASE });
          setOpen(!open);
        }}
        style={{ flexDirection: 'row', alignItems: 'center', padding: space.lg, gap: 12 }}
      >
        {left}
        <View style={{ flex: 1 }}>
          <Text style={type.h3}>{title}</Text>
          {subtitle ? <Text style={type.small}>{subtitle}</Text> : null}
        </View>
        <Animated.View style={a}>
          <Ionicons name="chevron-down" size={20} color={colors.textDim} />
        </Animated.View>
      </Pressable>
      {open ? (
        <Animated.View entering={FadeInDown.duration(360).easing(EASE)} style={{ paddingHorizontal: space.lg, paddingBottom: space.lg, gap: space.md }}>
          {children}
        </Animated.View>
      ) : null}
    </View>
  );
}

export function Sheet({ visible, onClose, title, children, footer }: { visible: boolean; onClose: () => void; title: string; children: React.ReactNode; footer?: React.ReactNode }) {
  const insets = useSafeAreaInsets();
  return (
    <Modal visible={visible} transparent animationType="none" onRequestClose={onClose} statusBarTranslucent>
      {visible ? (
        <View style={{ flex: 1, justifyContent: 'flex-end' }}>
          <Animated.View entering={FadeIn.duration(200)} exiting={FadeOut.duration(150)} style={StyleSheet.absoluteFill}>
            <Pressable style={styles.backdrop} onPress={onClose} />
          </Animated.View>
          <Animated.View entering={SlideInDown.duration(380).easing(EASE)} exiting={SlideOutDown.duration(240).easing(Easing.in(Easing.cubic))} style={styles.sheetWrap}>
            <Glass blur={Platform.OS === 'ios'} tint="strong" r={radius.lg} style={[styles.sheet, { paddingBottom: insets.bottom + space.lg }]}>
            <View style={styles.grabber} />
            <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: space.md, gap: 10 }}>
              <Text style={[type.h2, { flex: 1 }]}>{title}</Text>
              <IconButton icon="close" onPress={onClose} label="Fechar" size={34} />
            </View>
            <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ gap: space.md, paddingBottom: space.md }} showsVerticalScrollIndicator={false}>
              {children}
            </ScrollView>
            {footer}
            </Glass>
          </Animated.View>
        </View>
      ) : null}
    </Modal>
  );
}

export function Field({ label, ...props }: TextInputProps & { label: string }) {
  return (
    <View style={{ gap: 6 }}>
      <Text style={type.label}>{label}</Text>
      <TextInput
        placeholderTextColor={colors.textFaint}
        {...props}
        style={[styles.input, props.multiline && { minHeight: 96, textAlignVertical: 'top' }, props.style]}
      />
    </View>
  );
}

export function Stepper({ value, onChange, min = 0, max = 999, step = 1, format }: { value: number; onChange: (v: number) => void; min?: number; max?: number; step?: number; format?: (v: number) => string }) {
  return (
    <View style={styles.stepper}>
      <IconButton icon="remove" label="Diminuir" size={34} onPress={() => onChange(Math.max(min, value - step))} />
      <Animated.Text key={value} entering={FadeIn.duration(180)} style={[type.number, { fontSize: 18, minWidth: 64, textAlign: 'center' }]}>
        {format ? format(value) : value}
      </Animated.Text>
      <IconButton icon="add" label="Aumentar" size={34} onPress={() => onChange(Math.min(max, value + step))} />
    </View>
  );
}

export function Empty({ icon, title, text, action }: { icon: IconName; title: string; text: string; action?: React.ReactNode }) {
  return (
    <Glass r={radius.md} style={[styles.card, { alignItems: 'center', paddingVertical: space.xl, gap: space.sm }]}>
      <Ionicons name={icon} size={30} color={colors.textFaint} />
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
        <Text style={type.h3}>{title}</Text>
        <Info text={text} title={title} size={18} />
      </View>
      {action}
    </Glass>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg },
  header: { paddingHorizontal: space.lg, paddingBottom: space.lg, overflow: 'hidden' },
  back: { width: 38, height: 38, borderRadius: 19, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(255,255,255,0.08)', borderWidth: StyleSheet.hairlineWidth, borderColor: 'rgba(255,255,255,0.22)' },
  card: { padding: space.lg },
  chip: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 14, paddingVertical: 8, borderRadius: radius.pill, borderWidth: StyleSheet.hairlineWidth, borderColor: 'rgba(255,255,255,0.2)', backgroundColor: 'rgba(255,255,255,0.07)' },
  chipActive: { backgroundColor: colors.shu, borderColor: colors.shu },
  chipText: { color: colors.textDim, fontSize: 13, fontFamily: fonts.bodyBold },
  button: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', paddingVertical: 14, paddingHorizontal: 20, borderRadius: radius.md },
  iconBtn: { alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(255,255,255,0.08)', borderWidth: StyleSheet.hairlineWidth, borderColor: 'rgba(255,255,255,0.22)' },
  track: { backgroundColor: colors.surface3, overflow: 'hidden' },
  toggleRow: { flexDirection: 'row', alignItems: 'center', gap: space.md, paddingVertical: space.sm },
  switch: { width: 46, height: 26, borderRadius: 13, padding: 3 },
  knob: { width: 20, height: 20, borderRadius: 10, backgroundColor: colors.text },
  backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.65)' },
  sheetWrap: { maxHeight: '90%' },
  sheet: { padding: space.lg, borderBottomLeftRadius: 0, borderBottomRightRadius: 0 },
  grabber: { alignSelf: 'center', width: 44, height: 4, borderRadius: 2, backgroundColor: colors.borderStrong, marginBottom: space.md },
  input: { backgroundColor: 'rgba(255,255,255,0.06)', color: colors.text, borderRadius: radius.md, paddingHorizontal: 14, paddingVertical: 12, fontSize: 15, fontFamily: fonts.body, borderWidth: StyleSheet.hairlineWidth, borderColor: 'rgba(255,255,255,0.18)' },
  stepper: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
});
