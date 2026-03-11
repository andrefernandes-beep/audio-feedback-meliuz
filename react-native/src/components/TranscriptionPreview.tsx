// ─────────────────────────────────────────────────────────────
//  TranscriptionPreview.tsx
//  Exibe a transcrição para o usuário revisar antes de confirmar.
//
//  Estados possíveis:
//  1. Carregando — spinner enquanto o Whisper processa
//  2. Sucesso    — texto para revisar + botões confirmar/regravar
//  3. Erro       — aviso + opção de enviar só o áudio (fallback)
// ─────────────────────────────────────────────────────────────

import React from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  ScrollView,
} from 'react-native';
import { TranscriptionPreviewProps } from '../types';

const DS = {
  cinza01: '#2A2A2A',
  cinza02: '#767676',
  branco: '#FFFFFF',
  suporte01: '#027FAC',
  fundo: '#F7F7F7',
};

/**
 * Tela de revisão da transcrição.
 *
 * O usuário pode:
 * - Confirmar e enviar (quando a transcrição está ok)
 * - Regravar (em qualquer estado)
 * - Enviar só o áudio (quando a transcrição falhou)
 */
export function TranscriptionPreview({
  transcricao,
  carregando,
  erro,
  aoConfirmar,
  aoRegravar,
  aoEnviarSemTranscricao,
}: TranscriptionPreviewProps) {

  // ─────────────────────────────────────────────────────────────
  //  ESTADO: Carregando
  // ─────────────────────────────────────────────────────────────
  if (carregando) {
    return (
      <View style={styles.centrado}>
        <ActivityIndicator size="large" color={DS.cinza01} />
        <Text style={styles.titulo}>Transcrevendo...</Text>
        <Text style={styles.descricao}>
          Convertendo seu áudio em texto. Isso leva alguns segundos.
        </Text>
      </View>
    );
  }

  // ─────────────────────────────────────────────────────────────
  //  ESTADO: Erro na transcrição
  // ─────────────────────────────────────────────────────────────
  if (erro) {
    return (
      <View style={styles.centrado}>
        <Text style={styles.emoji}>⚠️</Text>
        <Text style={styles.titulo}>Texto não disponível</Text>
        <Text style={styles.descricao}>
          Não conseguimos transcrever seu áudio desta vez, mas ele foi salvo.
          Você pode enviá-lo assim mesmo ou regravar.
        </Text>
        {aoEnviarSemTranscricao && (
          <TouchableOpacity
            style={[styles.btnPrimario, styles.btnFull]}
            onPress={aoEnviarSemTranscricao}
          >
            <Text style={styles.btnPrimarioTexto}>Enviar só o áudio</Text>
          </TouchableOpacity>
        )}
        <TouchableOpacity style={styles.btnLink} onPress={aoRegravar}>
          <Text style={styles.btnLinkTexto}>Regravar</Text>
        </TouchableOpacity>
      </View>
    );
  }

  // ─────────────────────────────────────────────────────────────
  //  ESTADO: Transcrição disponível
  // ─────────────────────────────────────────────────────────────
  return (
    <View style={styles.container}>
      <Text style={styles.titulo}>Pronto para enviar</Text>
      <Text style={styles.descricao}>
        Confira a transcrição abaixo. Se estiver ok, confirme o envio.
      </Text>

      {/* Caixa com o texto transcrito */}
      <View style={styles.transcricaoBox}>
        <Text style={styles.transcricaoLabel}>TRANSCRIÇÃO</Text>
        {/* ScrollView permite rolar se a transcrição for longa */}
        <ScrollView style={styles.transcricaoScroll} nestedScrollEnabled>
          <Text style={styles.transcricaoTexto}>
            "{transcricao}"
          </Text>
        </ScrollView>
      </View>

      {/* Botões de ação */}
      <View style={styles.botoesRow}>
        {/* Regravar */}
        <TouchableOpacity
          style={styles.btnSecundario}
          onPress={aoRegravar}
          accessibilityLabel="Regravar feedback"
        >
          <Text style={styles.btnSecundarioIcone}>🔄</Text>
        </TouchableOpacity>

        {/* Confirmar envio */}
        <TouchableOpacity
          style={[styles.btnPrimario, { flex: 1 }]}
          onPress={aoConfirmar}
          accessibilityLabel="Confirmar e enviar feedback"
        >
          <Text style={styles.btnPrimarioTexto}>Confirmar ✅</Text>
        </TouchableOpacity>
      </View>

      <TouchableOpacity style={styles.btnLink} onPress={aoRegravar}>
        <Text style={styles.btnLinkTexto}>Regravar</Text>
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
    fontSize: 40,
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
  transcricaoBox: {
    width: '100%',
    backgroundColor: DS.fundo,
    borderRadius: 12,
    padding: 16,
    maxHeight: 160,
  },
  transcricaoLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: DS.cinza02,
    letterSpacing: 0.5,
    marginBottom: 8,
    textTransform: 'uppercase',
  },
  transcricaoScroll: {
    maxHeight: 112,
  },
  transcricaoTexto: {
    fontSize: 15,
    lineHeight: 22,
    color: DS.cinza01,
    fontStyle: 'italic',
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
    backgroundColor: '#F0F0F0',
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
