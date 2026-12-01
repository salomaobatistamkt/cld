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
 * Usa a API real do player do YouTube (não um <iframe src> cru) para poder ouvir o evento
 * onError: quando o dono do vídeo bloqueia a reprodução fora do YouTube (ou o vídeo some),
 * a API dispara esse evento mesmo sem erro de rede, e avisamos o app por postMessage para
 * trocar para o botão "abrir no YouTube" — em vez de mostrar a tela de erro do YouTube.
 */
function embedHtml(id: string): string {
  return `<!doctype html><html><head><meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1">
<style>html,body{margin:0;height:100%;background:#000;overflow:hidden}#player{position:absolute;inset:0;width:100%;height:100%}</style></head>
<body><div id="player"></div>
<script>
var tag=document.createElement('script');tag.src="https://www.youtube.com/iframe_api";
document.body.appendChild(tag);
var ready=false;
function post(msg){ if(window.ReactNativeWebView) window.ReactNativeWebView.postMessage(JSON.stringify(msg)); }
window.onYouTubeIframeAPIReady=function(){
  new YT.Player('player',{
    videoId:'${id}', playerVars:{autoplay:1,playsinline:1,rel:0,modestbranding:1,origin:'https://www.youtube.com'},
    events:{
      onReady:function(){ ready=true; post({type:'ready'}); },
      onError:function(e){ post({type:'error', code:e.data}); },
      onStateChange:function(e){ post({type:'state', state:e.data}); }
    }
  });
};
// se a API nem carregar (rede bloqueada etc.), avisa como erro depois de um tempo
setTimeout(function(){ if(!ready) post({type:'timeout'}); }, 9000);
</script>
</body></html>`;
}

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
              source={{ html: embedHtml(v.id), baseUrl: 'https://www.youtube.com' }}
              onError={() => setFailed(true)}
              onHttpError={() => setFailed(true)}
              onMessage={(e) => {
                try {
                  const msg = JSON.parse(e.nativeEvent.data);
                  // 2 = parâmetro inválido · 5 = erro do player HTML5 · 100 = vídeo removido/privado
                  // 101/150 = o dono bloqueou a reprodução fora do YouTube
                  if (msg.type === 'error' || msg.type === 'timeout') setFailed(true);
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
