import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors, radius } from '../theme';
import type { IconName } from './ui';

export type Tab = 'aprender' | 'jogo' | 'treinar' | 'agenda';

const TABS: { id: Tab; label: string; icon: IconName; iconActive: IconName }[] = [
  { id: 'aprender', label: 'Aprender', icon: 'book-outline', iconActive: 'book' },
  { id: 'jogo', label: 'Meu jogo', icon: 'git-network-outline', iconActive: 'git-network' },
  { id: 'treinar', label: 'Treinar', icon: 'flame-outline', iconActive: 'flame' },
  { id: 'agenda', label: 'Agenda', icon: 'calendar-outline', iconActive: 'calendar' },
];

/** Barra de abas flutuante em pílula. */
export function TabBar({ tab, onChange }: { tab: Tab; onChange: (t: Tab) => void }) {
  const insets = useSafeAreaInsets();
  return (
    <View pointerEvents="box-none" style={[styles.wrap, { bottom: insets.bottom + 12 }]}>
      <View style={styles.pill}>
        {TABS.map((t) => {
          const active = t.id === tab;
          return (
            <Pressable
              key={t.id}
              onPress={() => onChange(t.id)}
              style={[styles.item, active && styles.itemActive]}
              accessibilityRole="tab"
              accessibilityState={{ selected: active }}
            >
              <Ionicons name={active ? t.iconActive : t.icon} size={20} color={active ? colors.accentText : colors.textDim} />
              <Text style={[styles.label, active && { color: colors.accentText }]}>{t.label}</Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { position: 'absolute', left: 0, right: 0, alignItems: 'center' },
  pill: {
    flexDirection: 'row',
    backgroundColor: 'rgba(28,30,36,0.97)',
    borderRadius: radius.pill,
    padding: 6,
    borderWidth: 1,
    borderColor: colors.border,
    shadowColor: '#000',
    shadowOpacity: 0.4,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 6 },
    elevation: 10,
  },
  item: { alignItems: 'center', justifyContent: 'center', paddingHorizontal: 14, paddingVertical: 8, borderRadius: radius.pill, minWidth: 76 },
  itemActive: { backgroundColor: colors.accent },
  label: { fontSize: 11, fontWeight: '700', color: colors.textDim, marginTop: 2 },
});
