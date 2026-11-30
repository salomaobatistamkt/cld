import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import { Text, View } from 'react-native';
import { KINDS, KIND_ICON, SITUATIONS, Technique } from '../data/techniques';
import { VIDEOS } from '../data/videos';
import { useNav } from '../lib/nav';
import { progressLevel } from '../lib/stats';
import { useStore } from '../lib/store';
import { colors, space, type } from '../theme';
import { Appear, BeltBadge, PressableScale } from './ui';

export function TechRow({ t, index, showSituation = true, animate = true }: { t: Technique; index?: number; showSituation?: boolean; animate?: boolean }) {
  const nav = useNav();
  const { state } = useStore();
  const p = state.progress[t.id];
  const level = progressLevel(p);
  const row = (
    <PressableScale onPress={() => nav.push({ name: 'tech', id: t.id })} scaleTo={0.98} style={{ flexDirection: 'row', alignItems: 'center', gap: space.md, paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: colors.border }}>
      <View style={{ width: 36, height: 36, borderRadius: 6, backgroundColor: level === 3 ? colors.shu : colors.surface2, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: level === 3 ? colors.shu : colors.border }}>
        <Ionicons name={KIND_ICON[t.kind] as never} size={17} color={level === 3 ? colors.onShu : colors.shu} />
      </View>
      <View style={{ flex: 1, gap: 3 }}>
        <Text style={[type.bodyBold]} numberOfLines={1}>
          {index !== undefined ? <Text style={{ color: colors.textFaint }}>{index + 1}. </Text> : null}
          {t.name}
        </Text>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 7 }}>
          <BeltBadge belt={t.belt} />
          <Text style={type.small} numberOfLines={1}>
            {showSituation ? `${SITUATIONS[t.situation]} · ` : ''}
            {KINDS[t.kind]}
          </Text>
          {VIDEOS[t.id] ? <Ionicons name="play-circle" size={13} color={colors.textFaint} /> : null}
        </View>
      </View>
      <View style={{ flexDirection: 'row', gap: 3 }}>
        {[0, 1, 2].map((i) => (
          <View key={i} style={{ width: 5, height: 14, borderRadius: 1, backgroundColor: i < level ? colors.shu : colors.surface3 }} />
        ))}
      </View>
      {p?.inGame ? <Ionicons name="bookmark" size={14} color={colors.kin} /> : null}
    </PressableScale>
  );
  return animate ? <Appear index={index ?? 0}>{row}</Appear> : row;
}
