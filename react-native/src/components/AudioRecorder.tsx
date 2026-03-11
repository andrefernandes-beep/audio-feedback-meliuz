// ─────────────────────────────────────────────────────────────
//  AudioRecorder.tsx
//  Componente visual de gravação de áudio.
//  Gerencia todos os estados visuais: idle, gravando, pausado,
//  permissão negada e erro.
// ─────────────────────────────────────────────────────────────

import React, { useEffect, useRef } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Animated,
  Alert,
} from 'react-native';
import { useAudioRecorder } from '../hooks/useAudioRecorder';
import { AudioRecorderProps } from '../types';

// ─── Design tokens Méliuz ─────────────────────────────────────
const DS = {
  cinza01: '#2A2A2A',
  cinza02: '#767676',
  cinza03: '#B0B0B0',
  branco: '#FFFFFF',
  vermelho: '#FF4D6A',
  suporte01: '#027FAC',
  fundoCinza: '#F0F0F0',
};

/** Formata segundos para o formato MM:SS */
function formatarTempo(segundos: number): string {
  const m = Math.floor(segundos / 60);
  const s = segundos % 60;
  return `${m}:${String(s).padStart(2, '0')}`;
}

/**
 * Componente de gravação com waveform animado.
 *
 * Renderiza estados diferentes com base no estado interno do
 * hook useAudioRecorder:
 * - idle/solicitando → tela inicial com botão gravar
 * - gravando/pausado → waveform + controles
 * - negado → instrução para ativar nas configurações
 * - erro → botão de tentar novamente
 */
export function AudioRecorder({ aoFinalizar, aoDescartar }: AudioRecorderProps) {
  const {
    estado,
    duracaoSegundos,
    nivelMetering,
    iniciarGravacao,
    pausarGravacao,
    retomarGravacao,
    finalizarGravacao,
    descartarGravacao,
    abrirConfiguracoes,
  } = useAudioRecorder();

  // Animação de pulso para o ponto vermelho de "gravando"
  const pulsoAnim = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    if (estado === 'gravando') {
      const loop = Animated.loop(
        Animated.sequence([
          Animated.timing(pulsoAnim, { toValue: 0.2, duration: 600, useNativeDriver: true }),
          Animated.timing(pulsoAnim, { toValue: 1, duration: 600, useNativeDriver: true }),
        ]),
      );
      loop.start();
      return () => loop.stop();
    } else {
      pulsoAnim.setValue(1);
    }
  }, [estado, pulsoAnim]);

  // ── Finalizar e passar URI para o modal ──
  const handleFinalizar = async () => {
    const uri = await finalizarGravacao();
    if (uri) {
      aoFinalizar(uri, duracaoSegundos);
    }
  };

  // ── Descartar com confirmação se já estiver gravando ──
  const handleDescartar = () => {
    if (estado === 'gravando' || estado === 'pausado') {
      Alert.alert(
        'Descartar gravação?',
        'Você perderá o que já gravou.',
        [
          { text: 'Continuar gravando', style: 'cancel' },
          {
            text: 'Descartar',
            style: 'destructive',
            onPress: async () => {
              await descartarGravacao();
              aoDescartar();
            },
          },
        ],
      );
    } else {
      aoDescartar();
    }
  };

  // ─────────────────────────────────────────────────────────────
  //  ESTADO: Permissão negada
  // ─────────────────────────────────────────────────────────────
  if (estado === 'negado') {
    return (
      <View style={styles.centrado}>
        <Text style={styles.emoji}>🎙️</Text>
        <Text style={styles.titulo}>Precisamos do microfone</Text>
        <Text style={styles.descricao}>
          Para gravar seu feedback, ative o acesso ao microfone nas configurações do celular.
        </Text>
        <TouchableOpacity
          style={[styles.btnPrimario, styles.btnFull]}
          onPress={abrirConfiguracoes}
        >
          <Text style={styles.btnPrimarioTexto}>Abrir configurações</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.btnLink} onPress={aoDescartar}>
          <Text style={styles.btnLinkTexto}>Cancelar</Text>
        </TouchableOpacity>
      </View>
    );
  }

  // ─────────────────────────────────────────────────────────────
  //  ESTADO: Erro técnico
  // ─────────────────────────────────────────────────────────────
  if (estado === 'erro') {
    return (
      <View style={styles.centrado}>
        <Text style={styles.emoji}>⚠️</Text>
        <Text style={styles.titulo}>Erro na gravação</Text>
        <Text style={styles.descricao}>
          Não foi possível iniciar a gravação. Tente novamente.
        </Text>
        <TouchableOpacity
          style={[styles.btnPrimario, styles.btnFull]}
          onPress={iniciarGravacao}
        >
          <Text style={styles.btnPrimarioTexto}>Tentar novamente</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.btnLink} onPress={aoDescartar}>
          <Text style={styles.btnLinkTexto}>Cancelar</Text>
        </TouchableOpacity>
      </View>
    );
  }

  // ─────────────────────────────────────────────────────────────
  //  ESTADO: Idle / Solicitando permissão
  // ─────────────────────────────────────────────────────────────
  if (estado === 'idle' || estado === 'solicitando') {
    return (
      <View style={styles.centrado}>
        <Text style={styles.titulo}>Envie seu feedback</Text>
        <Text style={styles.descricao}>
          Conte sua experiência em até 1 minuto. Sua opinião nos ajuda a melhorar.
        </Text>
        <TouchableOpacity
          style={[styles.btnPrimario, styles.btnFull]}
          onPress={iniciarGravacao}
          disabled={estado === 'solicitando'}
        >
          <Text style={styles.btnPrimarioTexto}>
            {estado === 'solicitando' ? 'Aguarde...' : '🎙️  Gravar áudio'}
          </Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.btnLink} onPress={handleDescartar}>
          <Text style={styles.btnLinkTexto}>Agora não</Text>
        </TouchableOpacity>
      </View>
    );
  }

  // ─────────────────────────────────────────────────────────────
  //  ESTADO: Gravando / Pausado
  // ─────────────────────────────────────────────────────────────
  const estaGravando = estado === 'gravando';
  const estaPausado = estado === 'pausado';

  return (
    <View style={styles.container}>

      {/* Título com indicador de gravação */}
      <View style={styles.tituloRow}>
        {estaGravando && (
          <Animated.View style={[styles.indicador, { opacity: pulsoAnim }]} />
        )}
        <Text style={styles.titulo}>
          {estaGravando ? 'Gravando...' : 'Pausado'}
        </Text>
      </View>

      <Text style={styles.descricao}>
        Você pode contar sua experiência em até 1 minuto.
      </Text>

      {/* Waveform animado */}
      <View style={styles.waveformWrapper}>
        {nivelMetering.map((nivel, i) => (
          <View
            key={i}
            style={[
              styles.waveformBarra,
              {
                height: Math.max(3, nivel * 28) + 3,
                opacity: estaGravando ? 1 : 0.35,
              },
            ]}
          />
        ))}
      </View>

      {/* Timer */}
      <Text style={styles.timer}>
        <Text style={styles.timerDestaque}>{formatarTempo(duracaoSegundos)}</Text>
        {' '}/ 1:00
      </Text>

      {/* Controles: Pausar + Enviar */}
      <View style={styles.botoesRow}>
        <TouchableOpacity
          style={styles.btnSecundario}
          onPress={estaPausado ? retomarGravacao : pausarGravacao}
          accessibilityLabel={estaPausado ? 'Retomar gravação' : 'Pausar gravação'}
        >
          <Text style={styles.btnSecundarioIcone}>
            {estaPausado ? '▶️' : '⏸️'}
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.btnPrimario, { flex: 1 }]}
          onPress={handleFinalizar}
          accessibilityLabel="Finalizar e enviar feedback"
        >
          <Text style={styles.btnPrimarioTexto}>Enviar ✈️</Text>
        </TouchableOpacity>
      </View>

      {/* Recomeçar */}
      <TouchableOpacity style={styles.btnLink} onPress={handleDescartar}>
        <Text style={styles.btnLinkTexto}>Recomeçar</Text>
      </TouchableOpacity>

    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    width: '100%',
    alignItems: 'center',
    gap: 16,
  },
  centrado: {
    width: '100%',
    alignItems: 'center',
    gap: 16,
    paddingHorizontal: 8,
  },
  emoji: {
    fontSize: 48,
  },
  tituloRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  indicador: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: DS.vermelho,
  },
  titulo: {
    fontSize: 23,
    fontWeight: '700',
    color: DS.cinza01,
    textAlign: 'center',
    lineHeight: 32,
  },
  descricao: {
    fontSize: 16,
    color: DS.cinza02,
    textAlign: 'center',
    lineHeight: 24,
    maxWidth: 280,
  },
  waveformWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2,
    height: 36,
    width: '100%',
    paddingHorizontal: 16,
  },
  waveformBarra: {
    flex: 1,
    maxWidth: 4,
    backgroundColor: DS.cinza01,
    borderRadius: 2,
  },
  timer: {
    fontSize: 13,
    color: DS.cinza02,
  },
  timerDestaque: {
    fontWeight: '700',
    color: DS.cinza01,
    fontSize: 15,
  },
  botoesRow: {
    flexDirection: 'row',
    width: '100%',
    gap: 8,
  },
  btnPrimario: {
    height: 56,
    backgroundColor: DS.cinza01,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 16,
  },
  btnFull: {
    width: '100%',
  },
  btnPrimarioTexto: {
    color: DS.branco,
    fontSize: 15,
    fontWeight: '700',
  },
  btnSecundario: {
    height: 56,
    width: 56,
    backgroundColor: DS.fundoCinza,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  btnSecundarioIcone: {
    fontSize: 22,
  },
  btnLink: {
    paddingVertical: 12,
    alignItems: 'center',
  },
  btnLinkTexto: {
    fontSize: 15,
    fontWeight: '700',
    color: DS.suporte01,
  },
});
