import { Ionicons } from '@expo/vector-icons';
import React, { useEffect, useState } from 'react';
import { LayoutChangeEvent, Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors, fonts, radius } from '../theme';

export type Tab = 'treino' | 'tecnicas' | 'agenda' | 'meu';

type IconName = React.ComponentProps<typeof Ionicons>['name'];

export const TABS: { id: Tab; label: string; icon: IconName; iconOn: IconName }[] = [
  { id: 'treino', label: 'Treino', icon: 'flame-outline', iconOn: 'flame' },
  { id: 'tecnicas', label: 'Técnicas', icon: 'book-outline', iconOn: 'book' },
  { id: 'agenda', label: 'Agenda', icon: 'calendar-outline', iconOn: 'calendar' },
  { id: 'meu', label: 'Meu treino', icon: 'ribbon-outline', iconOn: 'ribbon' },
];

/** Barra flutuante de laca escura com um bloco vermelho deslizando sob a aba ativa. */
export function TabBar({ tab, onChange }: { tab: Tab; onChange: (t: Tab) => void }) {
  const insets = useSafeAreaInsets();
  const [w, setW] = useState(0);
  const idx = TABS.findIndex((t) => t.id === tab);
  const x = useSharedValue(0);
  const itemW = w / TABS.length;
  useEffect(() => {
    x.value = withTiming(idx * itemW, { duration: 380, easing: Easing.bezier(0.22, 1, 0.36, 1) });
  }, [idx, itemW, x]);
  const ind = useAnimatedStyle(() => ({ transform: [{ translateX: x.value }] }));

  return (
    <View pointerEvents="box-none" style={[styles.wrap, { bottom: insets.bottom + 10 }]}>
      <View style={styles.bar} onLayout={(e: LayoutChangeEvent) => setW(e.nativeEvent.layout.width - 12)}>
        {w ? <Animated.View style={[styles.indicator, { width: itemW }, ind]} /> : null}
        {TABS.map((t) => {
          const active = t.id === tab;
          return (
            <Pressable
              key={t.id}
              onPress={() => onChange(t.id)}
              style={styles.item}
              accessibilityRole="tab"
              accessibilityLabel={t.label}
              accessibilityState={{ selected: active }}
            >
              <Ionicons name={active ? t.iconOn : t.icon} size={21} color={active ? colors.onShu : colors.textDim} />
              <Text style={[styles.label, { color: active ? colors.onShu : colors.textFaint }]} numberOfLines={1}>
                {t.label}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { position: 'absolute', left: 14, right: 14 },
  bar: {
    flexDirection: 'row',
    backgroundColor: 'rgba(20,18,14,0.97)',
    borderRadius: radius.lg,
    padding: 6,
    borderWidth: 1,
    borderColor: '#3A3127',
    shadowColor: '#000',
    shadowOpacity: 0.5,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 8 },
    elevation: 14,
  },
  indicator: { position: 'absolute', top: 6, bottom: 6, left: 6, borderRadius: radius.md, backgroundColor: colors.shu },
  item: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingVertical: 7 },
  label: { fontFamily: fonts.bodyBold, fontSize: 10.5, marginTop: 3, letterSpacing: 0.3 },
});
