import { Ionicons } from '@expo/vector-icons';
import React, { useEffect, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import Animated, { FadeIn, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { Glass, Info } from '../components/glass';
import { Appear, Chip, ChipRow, EASE, Screen } from '../components/ui';
import { VideoPlayer } from '../components/VideoPlayer';
import { EX_GROUPS, EXERCISES, ExGroup, Exercise } from '../data/exercicios';
import { useNav } from '../lib/nav';
import { colors, radius, space, type } from '../theme';

function ExerciseCard({ e, open, onToggle, index }: { e: Exercise; open: boolean; onToggle: () => void; index: number }) {
  const rot = useSharedValue(open ? 1 : 0);
  useEffect(() => {
    rot.value = withTiming(open ? 1 : 0, { duration: 260, easing: EASE });
  }, [open, rot]);
  const chev = useAnimatedStyle(() => ({ transform: [{ rotate: `${rot.value * 180}deg` }] }));
  return (
    <Appear index={index}>
      <Glass tint={open ? 'shu' : 'neutral'} r={radius.md}>
        <Pressable onPress={onToggle} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, padding: space.lg }} accessibilityRole="button" accessibilityLabel={`${e.name}, ${e.dose}`}>
          <View style={{ width: 38, height: 38, borderRadius: 19, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(210,69,47,0.18)' }}>
            <Ionicons name={e.icon as never} size={19} color={colors.shu} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={type.bodyBold}>{e.name}</Text>
            <Text style={type.small}>{e.dose}</Text>
          </View>
          <Info text={e.info} title={e.name} size={20} />
          <Animated.View style={chev}>
            <Ionicons name="chevron-down" size={18} color={colors.textDim} />
          </Animated.View>
        </Pressable>
        {open ? (
          <Animated.View entering={FadeIn.duration(280)} style={{ paddingHorizontal: space.lg, paddingBottom: space.lg }}>
            {e.video ? (
              <VideoPlayer v={e.video} />
            ) : (
              <Text style={type.small}>Vídeo em breve.</Text>
            )}
          </Animated.View>
        ) : null}
      </Glass>
    </Appear>
  );
}

export function ExerciciosScreen({ group: initial = 'alongamento' }: { group?: ExGroup }) {
  const nav = useNav();
  const [group, setGroup] = useState<ExGroup>(initial);
  const [open, setOpen] = useState<string | null>(null);
  const list = EXERCISES.filter((e) => e.group === group);
  return (
    <Screen title="Exercícios" info={EX_GROUPS[group].info} onBack={nav.pop}>
      <ChipRow>
        {(Object.keys(EX_GROUPS) as ExGroup[]).map((g) => (
          <Chip
            key={g}
            label={EX_GROUPS[g].title}
            icon={EX_GROUPS[g].icon as never}
            active={g === group}
            onPress={() => {
              setGroup(g);
              setOpen(null);
            }}
          />
        ))}
      </ChipRow>
      <View key={group} style={{ gap: space.sm }}>
        {list.map((e, i) => (
          <ExerciseCard key={e.id} e={e} index={i} open={open === e.id} onToggle={() => setOpen(open === e.id ? null : e.id)} />
        ))}
      </View>
    </Screen>
  );
}
