import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import { Pressable, Text, View } from 'react-native';
import { KINDS, SITUATIONS, Technique } from '../data/techniques';
import { useNav } from '../lib/nav';
import { progressLevel } from '../lib/stats';
import { useStore } from '../lib/store';
import { colors, space, type } from '../theme';
import { BeltBadge } from './ui';

export function TechRow({ t, index }: { t: Technique; index?: number }) {
  const nav = useNav();
  const { state } = useStore();
  const p = state.progress[t.id];
  const level = progressLevel(p);
  return (
    <Pressable
      onPress={() => nav.push({ name: 'tech', id: t.id })}
      style={({ pressed }) => ({
        flexDirection: 'row',
        alignItems: 'center',
        gap: space.md,
        paddingVertical: space.md,
        borderBottomWidth: 1,
        borderBottomColor: colors.border,
        opacity: pressed ? 0.6 : 1,
      })}
    >
      {index !== undefined ? (
        <Text style={[type.small, { width: 26, textAlign: 'right', color: colors.textFaint }]}>{index + 1}</Text>
      ) : null}
      <View style={{ flex: 1, gap: 4 }}>
        <Text style={[type.body, { fontWeight: '600' }]}>{t.name}</Text>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          <BeltBadge belt={t.belt} />
          <Text style={type.small}>
            {SITUATIONS[t.situation]} · {KINDS[t.kind]}
          </Text>
        </View>
      </View>
      <View style={{ flexDirection: 'row', gap: 3 }}>
        {[0, 1, 2].map((i) => (
          <View key={i} style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: i < level ? colors.accent : colors.surface2 }} />
        ))}
      </View>
      {p?.inGame ? <Ionicons name="star" size={14} color={colors.accent} /> : null}
      <Ionicons name="chevron-forward" size={16} color={colors.textFaint} />
    </Pressable>
  );
}
