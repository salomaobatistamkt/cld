import React, { useMemo, useState } from 'react';
import { Platform, Text, View } from 'react-native';
import { WebView } from 'react-native-webview';
import type { TechAnim } from '../data/anim3d';
import { sceneHtml } from '../scene/sceneHtml';
import { colors, radius, space, type } from '../theme';
import { Chip } from './ui';

/** Animação 3D da técnica (corpos de tinta) com os modos Aplicar e Defender. Gira 360° com o dedo. */
export function Anim3D({ anim }: { anim: TechAnim }) {
  const [mode, setMode] = useState<'aplicar' | 'defender'>('aplicar');
  const html = useMemo(() => sceneHtml(anim[mode]), [anim, mode]);
  return (
    <View style={{ gap: space.sm }}>
      <View style={{ flexDirection: 'row', gap: space.sm, alignItems: 'center' }}>
        <Chip label="Aplicar" icon="flash" active={mode === 'aplicar'} onPress={() => setMode('aplicar')} />
        <Chip label="Defender" icon="shield-checkmark" active={mode === 'defender'} onPress={() => setMode('defender')} />
      </View>
      <View style={{ height: 380, borderRadius: radius.md, overflow: 'hidden', borderWidth: 1, borderColor: colors.borderStrong, backgroundColor: '#e9e0cc' }}>
        {Platform.OS === 'web' ? (
          React.createElement('iframe', { key: mode, srcDoc: html, style: { width: '100%', height: '100%', border: 0 } })
        ) : (
          <WebView key={mode} source={{ html }} originWhitelist={['*']} javaScriptEnabled scrollEnabled={false} style={{ flex: 1, backgroundColor: '#e9e0cc' }} />
        )}
      </View>
      <Text style={type.small}>
        {mode === 'aplicar' ? 'Preto aplica, vermelho defende.' : `Defesa: ${anim.defesaTitulo}.`} Arraste para girar, pinça para aproximar, toque para pausar.
      </Text>
    </View>
  );
}
