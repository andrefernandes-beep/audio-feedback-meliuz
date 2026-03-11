// ─────────────────────────────────────────────────────────────
//  AudioFeedbackModal.tsx
//  Modal principal da feature de feedback por áudio.
//
//  Orquestra todo o fluxo:
//  consentimento → gravar → transcrever → revisar → enviar → sucesso
//
//  Como usar:
//    <AudioFeedbackModal
//      visivel={modalAberto}
//      aoFechar={() => setModalAberto(false)}
//      contexto={{ flowId: 'checkout', flowName: 'Finalização de compra' }}
//      aoEnviarComSucesso={(r) => console.log('Enviado:', r.id)}
//    />
// ─────────────────────────────────────────────────────────────

import React, { useState, useCallback } from 'react';
import {
  Modal,
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  Platform,
  KeyboardAvoidingView,
  ScrollView,
} from 'react-native';
import { AudioRecorder } from './AudioRecorder';
import { TranscriptionPreview } from './TranscriptionPreview';
import { useTranscription } from '../hooks/useTranscription';
import { enviarFeedback } from '../services/feedbackService';
import {
  AudioFeedbackModalProps,
  EstadoModal,
  ResultadoFeedback,
} from '../types';

// ─── Design tokens Méliuz ─────────────────────────────────────
const DS = {
  cinza01: '#2A2A2A',
  cinza02: '#767676',
  branco: '#FFFFFF',
  rosa04: '#FFC1D8',
  fundoVerde: '#E8F5E9',
  suporte01: '#027FAC',
};

/**
 * Modal de feedback por áudio do Méliuz.
 *
 * Fluxo completo:
 * 1. Se for o primeiro uso → tela de consentimento LGPD
 * 2. Tela inicial → AudioRecorder (idle → gravando)
 * 3. Ao finalizar a gravação → transcrição automática (Whisper)
 * 4. Tela de revisão → TranscriptionPreview
 * 5. Usuário confirma → envia para o backend
 * 6. Sucesso → mensagem de agradecimento → fecha modal
 *
 * Casos de erro tratados:
 * - Permissão de microfone negada (dentro do AudioRecorder)
 * - Falha na transcrição → opção de enviar só o áudio
 * - Falha no envio → botão de tentar novamente com retry automático
 * - Perda de internet → retry com backoff (nos services)
 */
export function AudioFeedbackModal({
  visivel,
  aoFechar,
  contexto,
  aoEnviarComSucesso,
}: AudioFeedbackModalProps) {

  const [estadoModal, setEstadoModal] = useState<EstadoModal>('consentimento');
  const [audioUri, setAudioUri] = useState<string | null>(null);
  const [duracaoGravacao, setDuracaoGravacao] = useState(0);
  const [erroEnvio, setErroEnvio] = useState<string | null>(null);

  // Em produção: consultar AsyncStorage para saber se já aceitou
  // Ex: const jaAceitou = await AsyncStorage.getItem('@meliuz:feedback_consentimento');
  const [consentimentoAceito, setConsentimentoAceito] = useState(false);

  const {
    transcricao,
    estado: estadoTranscricao,
    erro: erroTranscricao,
    transcrever,
    resetar: resetarTranscricao,
  } = useTranscription();

  // ─── Reset completo ao fechar ─────────────────────────────────
  const resetarModal = useCallback(() => {
    setEstadoModal(consentimentoAceito ? 'idle' : 'consentimento');
    setAudioUri(null);
    setDuracaoGravacao(0);
    setErroEnvio(null);
    resetarTranscricao();
  }, [consentimentoAceito, resetarTranscricao]);

  const handleFechar = useCallback(() => {
    resetarModal();
    aoFechar();
  }, [resetarModal, aoFechar]);

  // ─── Passo 1: Aceitar consentimento LGPD ─────────────────────
  const handleAceitarConsentimento = useCallback(() => {
    setConsentimentoAceito(true);
    setEstadoModal('idle');
    // Em produção: salvar aceite no AsyncStorage
    // AsyncStorage.setItem('@meliuz:feedback_consentimento', JSON.stringify({
    //   aceito: true,
    //   data: new Date().toISOString(),
    //   versao: '1.0',
    // }));
  }, []);

  // ─── Passo 2: Gravação finalizada → iniciar transcrição ──────
  const handleGravacaoFinalizada = useCallback(async (
    uri: string,
    duracao: number,
  ) => {
    setAudioUri(uri);
    setDuracaoGravacao(duracao);
    setEstadoModal('transcrevendo');

    // Transcrever automaticamente após gravar
    await transcrever(uri);

    // Independente do resultado (sucesso ou erro), ir para revisão
    // O TranscriptionPreview trata ambos os casos
    setEstadoModal('revisao');
  }, [transcrever]);

  // ─── Passo 2b: Usuário cancelou a gravação ────────────────────
  const handleDescartarGravacao = useCallback(() => {
    setEstadoModal('idle');
  }, []);

  // ─── Passo 3: Confirmar envio (com ou sem transcrição) ────────
  const handleConfirmarEnvio = useCallback(async (semTranscricao = false) => {
    if (!audioUri) return;

    setEstadoModal('enviando');
    setErroEnvio(null);

    try {
      const resultado = await enviarFeedback(
        audioUri,
        semTranscricao ? null : transcricao,
        contexto,
        duracaoGravacao,
      );

      setEstadoModal('sucesso');

      // Notificar o componente pai
      aoEnviarComSucesso?.({
        id: resultado.id,
        sucesso: true,
        transcricao: transcricao ?? undefined,
      });

    } catch (err) {
      const mensagem =
        err instanceof Error ? err.message : 'Erro desconhecido.';
      setErroEnvio(mensagem);
      setEstadoModal('erro');
    }
  }, [audioUri, transcricao, contexto, duracaoGravacao, aoEnviarComSucesso]);

  // ─── Regravar: volta para o início ───────────────────────────
  const handleRegravar = useCallback(() => {
    setAudioUri(null);
    resetarTranscricao();
    setEstadoModal('idle');
  }, [resetarTranscricao]);

  // ─────────────────────────────────────────────────────────────
  //  RENDERIZAÇÃO DO CONTEÚDO POR ESTADO
  // ─────────────────────────────────────────────────────────────

  const renderConteudo = () => {

    // ── Consentimento LGPD (primeiro uso) ──
    if (estadoModal === 'consentimento') {
      return (
        <View style={styles.conteudo}>
          <Text style={styles.titulo}>Antes de continuar</Text>
          <Text style={styles.descricao}>
            Sua gravação será transcrita automaticamente e usada para melhorar o Méliuz.
            Os dados ficam armazenados de forma segura e você pode solicitar a exclusão
            a qualquer momento.
          </Text>
          {/* Link para política de privacidade — substituir pela navegação real */}
          <TouchableOpacity>
            <Text style={styles.linkLGPD}>Ver política de privacidade →</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.btnPrimario, styles.btnFull]}
            onPress={handleAceitarConsentimento}
          >
            <Text style={styles.btnPrimarioTexto}>Entendi e aceito</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.btnLink} onPress={handleFechar}>
            <Text style={styles.btnLinkTexto}>Não quero participar</Text>
          </TouchableOpacity>
        </View>
      );
    }

    // ── Gravação (delega para AudioRecorder) ──
    if (estadoModal === 'idle') {
      return (
        <AudioRecorder
          aoFinalizar={handleGravacaoFinalizada}
          aoDescartar={handleDescartarGravacao}
        />
      );
    }

    // ── Transcrevendo / Revisão (delega para TranscriptionPreview) ──
    if (estadoModal === 'transcrevendo' || estadoModal === 'revisao') {
      return (
        <TranscriptionPreview
          transcricao={transcricao}
          carregando={
            estadoModal === 'transcrevendo' ||
            estadoTranscricao === 'carregando'
          }
          erro={erroTranscricao}
          aoConfirmar={() => handleConfirmarEnvio(false)}
          aoRegravar={handleRegravar}
          aoEnviarSemTranscricao={() => handleConfirmarEnvio(true)}
        />
      );
    }

    // ── Enviando ──
    if (estadoModal === 'enviando') {
      return (
        <View style={styles.centrado}>
          <ActivityIndicator size="large" color={DS.cinza01} />
          <Text style={styles.titulo}>Enviando...</Text>
          <Text style={styles.descricao}>Estamos processando seu feedback.</Text>
        </View>
      );
    }

    // ── Sucesso ──
    if (estadoModal === 'sucesso') {
      return (
        <View style={styles.centrado}>
          <View style={styles.iconeSuccesso}>
            <Text style={styles.iconeSuccessoTexto}>✓</Text>
          </View>
          <Text style={styles.titulo}>Obrigado!</Text>
          <Text style={styles.descricao}>
            Seu feedback foi enviado com sucesso. Ele vai nos ajudar a melhorar o app.
          </Text>
          <TouchableOpacity
            style={[styles.btnPrimario, styles.btnFull]}
            onPress={handleFechar}
          >
            <Text style={styles.btnPrimarioTexto}>Fechar</Text>
          </TouchableOpacity>
        </View>
      );
    }

    // ── Erro no envio ──
    if (estadoModal === 'erro') {
      return (
        <View style={styles.centrado}>
          <Text style={{ fontSize: 40 }}>⚠️</Text>
          <Text style={styles.titulo}>Erro ao enviar</Text>
          <Text style={styles.descricao}>
            {erroEnvio ?? 'Verifique sua conexão e tente novamente.'}
          </Text>
          <TouchableOpacity
            style={[styles.btnPrimario, styles.btnFull]}
            onPress={() => handleConfirmarEnvio(false)}
          >
            <Text style={styles.btnPrimarioTexto}>Tentar novamente</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.btnLink} onPress={handleFechar}>
            <Text style={styles.btnLinkTexto}>Cancelar</Text>
          </TouchableOpacity>
        </View>
      );
    }

    return null;
  };

  // ─────────────────────────────────────────────────────────────
  //  RENDER PRINCIPAL
  // ─────────────────────────────────────────────────────────────

  return (
    <Modal
      visible={visivel}
      transparent
      animationType="slide"
      onRequestClose={handleFechar}
      statusBarTranslucent
    >
      {/* Overlay escurecido — toque fecha o modal (exceto durante envio) */}
      <TouchableOpacity
        style={styles.overlay}
        activeOpacity={1}
        onPress={estadoModal === 'enviando' ? undefined : handleFechar}
      />

      {/* Bottom sheet com KeyboardAvoidingView para Android */}
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.keyboardAvoid}
        pointerEvents="box-none"
      >
        <View style={styles.bottomSheet}>

          {/* Handle de arraste */}
          <View style={styles.handle} />

          {/* Botão fechar (oculto durante envio) */}
          {estadoModal !== 'enviando' && (
            <TouchableOpacity
              style={styles.btnFechar}
              onPress={handleFechar}
              accessibilityLabel="Fechar modal de feedback"
            >
              <Text style={styles.btnFecharTexto}>✕</Text>
            </TouchableOpacity>
          )}

          {/* Card decorativo rosa do Design System Méliuz */}
          <View style={styles.cardDecorativos} />

          {/* Conteúdo com scroll (acomoda transcrições longas) */}
          <ScrollView
            contentContainerStyle={styles.scrollContent}
            showsVerticalScrollIndicator={false}
            bounces={false}
            keyboardShouldPersistTaps="handled"
          >
            {renderConteudo()}
          </ScrollView>

        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

// ─────────────────────────────────────────────────────────────
//  Estilos
// ─────────────────────────────────────────────────────────────

const styles = StyleSheet.create({
  overlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
  },
  keyboardAvoid: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  bottomSheet: {
    backgroundColor: DS.branco,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    // Safe area inferior para iPhones com notch
    paddingBottom: Platform.OS === 'ios' ? 40 : 24,
    minHeight: 420,
    maxHeight: '92%',
    alignItems: 'center',
  },
  handle: {
    width: 36,
    height: 4,
    backgroundColor: '#E0E0E0',
    borderRadius: 2,
    marginTop: 12,
    marginBottom: 8,
  },
  btnFechar: {
    position: 'absolute',
    top: 8,
    right: 16,
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 22,
  },
  btnFecharTexto: {
    fontSize: 20,
    color: DS.cinza01,
    lineHeight: 24,
  },
  // Card rosa decorativo do Design System Méliuz
  cardDecorativos: {
    width: 327,
    height: 100,
    backgroundColor: DS.rosa04,
    borderRadius: 16,
    marginTop: 48,
    marginBottom: 4,
  },
  scrollContent: {
    paddingHorizontal: 24,
    paddingTop: 16,
    paddingBottom: 8,
    width: '100%',
    alignItems: 'center',
    gap: 20,
  },
  conteudo: {
    width: '100%',
    alignItems: 'center',
    gap: 16,
  },
  centrado: {
    width: '100%',
    alignItems: 'center',
    gap: 16,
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
    maxWidth: 297,
  },
  linkLGPD: {
    fontSize: 13,
    color: DS.suporte01,
    textDecorationLine: 'underline',
  },
  iconeSuccesso: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: DS.fundoVerde,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconeSuccessoTexto: {
    fontSize: 28,
    color: '#4CAF50',
    fontWeight: '700',
  },
  btnPrimario: {
    height: 56,
    backgroundColor: DS.cinza01,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 24,
  },
  btnFull: {
    width: '100%',
  },
  btnPrimarioTexto: {
    color: DS.branco,
    fontSize: 15,
    fontWeight: '700',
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
