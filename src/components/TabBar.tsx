import { Ionicons } from '@expo/vector-icons';
import React, { useEffect, useState } from 'react';
import { LayoutChangeEvent, Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors, fonts, radius } from '../theme';
import { Glass } from './glass';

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
      <Glass blur r={radius.lg + 6} style={styles.bar}>
      <View style={styles.row} onLayout={(e: LayoutChangeEvent) => setW(e.nativeEvent.layout.width - 12)}>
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
              <Text style={[styles.label, { color: active ? colors.onShu : colors.textDim }]} numberOfLines={1}>
                {t.label}
              </Text>
            </Pressable>
          );
        })}
      </View>
      </Glass>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { position: 'absolute', left: 14, right: 14 },
  bar: {
    shadowColor: '#000',
    shadowOpacity: 0.45,
    shadowRadius: 20,
    shadowOffset: { width: 0, height: 10 },
    elevation: 12,
  },
  row: { flexDirection: 'row', padding: 6 },
  indicator: { position: 'absolute', top: 6, bottom: 6, left: 6, borderRadius: radius.lg, backgroundColor: 'rgba(210,69,47,0.85)', borderWidth: StyleSheet.hairlineWidth, borderColor: 'rgba(255,200,180,0.55)' },
  item: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingVertical: 7 },
  label: { fontFamily: fonts.bodyBold, fontSize: 10.5, marginTop: 3, letterSpacing: 0.3 },
});
