import { Ionicons } from '@expo/vector-icons';
import * as Linking from 'expo-linking';
import React, { useState } from 'react';
import { Image, Platform, Pressable, Text, View } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';
import { WebView } from 'react-native-webview';
import type { VideoRef } from '../data/videos';
import { colors, fonts, radius, type } from '../theme';
import { PressableScale } from './ui';

export function formatViews(n: number): string {
  if (n >= 1e6) return `${(n / 1e6).toFixed(n >= 1e7 ? 0 : 1).replace('.', ',')} mi`;
  if (n >= 1e3) return `${Math.round(n / 1e3)} mil`;
  return String(n);
}

export function watchUrl(v: VideoRef): string {
  return v.short ? `https://www.youtube.com/shorts/${v.id}` : `https://www.youtube.com/watch?v=${v.id}`;
}

/**
 * Monta a URL real de incorporação do YouTube. O WebView navega para ela de verdade
 * (não é HTML local fingindo uma origem) — é assim que um navegador de celular comum
 * abriria essa página, com a origem e os cabeçalhos corretos. Carregar um HTML local
 * com "baseUrl" fingido engana o Android em alguns aparelhos, fazendo o YouTube recusar
 * vídeos que na verdade não têm nenhuma restrição (foi o que aconteceu com os dois
 * vídeos que travaram antes).
 */
function embedUrl(id: string): string {
  return `https://www.youtube.com/embed/${id}?autoplay=1&playsinline=1&rel=0&modestbranding=1&iv_load_policy=3&enablejsapi=1`;
}

/**
 * Roda dentro da própria página do YouTube (agora no mesmo documento, sem iframe
 * cruzando origem) e observa se ela mostra a tela de erro — vídeo removido, privado,
 * ou bloqueado pelo dono para sites de terceiros. Qualquer um desses casos avisa o
 * app, que troca para o botão "abrir no YouTube" em vez de mostrar a tela de erro.
 */
const DETECT_ERROR_JS = `(function(){
  function post(msg){ try { window.ReactNativeWebView.postMessage(JSON.stringify(msg)); } catch(e){} }
  var reported = false;
  function hasError(){
    if (document.querySelector('.ytp-error')) return true;
    var t = (document.body.innerText || '').toLowerCase();
    return /não está disponível|indisponível|video unavailable|content isn.?t available|watch on youtube|assistir o vídeo no youtube|error code/.test(t);
  }
  function check(){
    if (reported) return;
    if (hasError()) { reported = true; post({ type: 'error' }); }
  }
  check();
  new MutationObserver(check).observe(document.documentElement, { childList: true, subtree: true, characterData: true });
  setInterval(check, 1000);
  true;
})();`;

/** Vídeo da técnica: miniatura que vira player dentro do app ao tocar. Shorts ficam em pé (9:16). */
export function VideoPlayer({ v }: { v: VideoRef }) {
  const [playing, setPlaying] = useState(false);
  const [failed, setFailed] = useState(false);
  const ratio = v.short ? 9 / 16 : 16 / 9;
  const maxH = v.short ? 520 : undefined;
  const meta = `${formatViews(v.views)} visualizações · ${v.short ? 'Short' : `${Math.floor(v.seconds / 60)}:${String(v.seconds % 60).padStart(2, '0')}`}`;

  return (
    <View style={{ gap: 10 }}>
      <View style={{ alignSelf: 'center', width: v.short ? '72%' : '100%', aspectRatio: ratio, maxHeight: maxH, borderRadius: radius.md, overflow: 'hidden', backgroundColor: '#000', borderWidth: 1, borderColor: colors.borderStrong }}>
        {playing && failed ? (
          <Pressable onPress={() => Linking.openURL(watchUrl(v))} style={{ flex: 1, alignItems: 'center', justifyContent: 'center', gap: 10, padding: 20 }}>
            <Ionicons name="logo-youtube" size={42} color="#FF4E45" />
            <Text style={[type.bodyBold, { textAlign: 'center' }]}>Não foi possível tocar aqui</Text>
            <Text style={[type.small, { textAlign: 'center' }]}>Toque para abrir no YouTube</Text>
          </Pressable>
        ) : playing && Platform.OS !== 'web' ? (
          <Animated.View entering={FadeIn} style={{ flex: 1 }}>
            <WebView
              source={{ uri: embedUrl(v.id) }}
              onError={() => setFailed(true)}
              onHttpError={() => setFailed(true)}
              injectedJavaScript={DETECT_ERROR_JS}
              onMessage={(e) => {
                try {
                  const msg = JSON.parse(e.nativeEvent.data);
                  if (msg.type === 'error') setFailed(true);
                } catch {
                  // ignora mensagens que não sejam JSON
                }
              }}
              userAgent="Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Mobile Safari/537.36"
              allowsInlineMediaPlayback
              mediaPlaybackRequiresUserAction={false}
              allowsFullscreenVideo
              javaScriptEnabled
              style={{ flex: 1, backgroundColor: '#000' }}
            />
          </Animated.View>
        ) : (
          <Pressable
            onPress={() => (Platform.OS === 'web' ? Linking.openURL(watchUrl(v)) : setPlaying(true))}
            style={{ flex: 1 }}
            accessibilityLabel="Assistir vídeo"
          >
            <Image source={{ uri: `https://i.ytimg.com/vi/${v.id}/hqdefault.jpg` }} style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, opacity: 0.85 }} resizeMode="cover" />
            <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
              <View style={{ width: 64, height: 64, borderRadius: 32, backgroundColor: colors.shu, alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: 'rgba(255,244,230,0.8)' }}>
                <Ionicons name="play" size={30} color={colors.onShu} style={{ marginLeft: 4 }} />
              </View>
            </View>
            {v.short ? (
              <View style={{ position: 'absolute', top: 10, left: 10, backgroundColor: 'rgba(0,0,0,0.65)', borderRadius: 4, paddingHorizontal: 7, paddingVertical: 2 }}>
                <Text style={{ color: '#fff', fontFamily: fonts.bodyBold, fontSize: 11 }}>SHORT</Text>
              </View>
            ) : null}
          </Pressable>
        )}
      </View>
      <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 10 }}>
        <View style={{ flex: 1 }}>
          <Text style={type.bodyBold} numberOfLines={2}>
            {v.title}
          </Text>
          <Text style={type.small}>
            {v.channel ? `${v.channel} · ` : ''}
            {meta}
          </Text>
        </View>
        <PressableScale onPress={() => Linking.openURL(watchUrl(v))} style={{ flexDirection: 'row', alignItems: 'center', gap: 4, paddingVertical: 6, paddingHorizontal: 10, borderRadius: radius.pill, borderWidth: 1, borderColor: colors.borderStrong }}>
          <Ionicons name="logo-youtube" size={15} color="#FF4E45" />
          <Text style={[type.small, { color: colors.text, fontFamily: fonts.bodyBold }]}>YouTube</Text>
        </PressableScale>
      </View>
    </View>
  );
}
