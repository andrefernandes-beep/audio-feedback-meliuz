// ─────────────────────────────────────────────────────────────
//  feedbackService.ts
//  Envia o áudio gravado + transcrição para o backend do Méliuz.
//  Inclui retry automático com backoff exponencial.
// ─────────────────────────────────────────────────────────────

import { Platform } from 'react-native';
import { ContextoFeedback, ResultadoFeedback } from '../types';

const API_BASE_URL = process.env.EXPO_PUBLIC_API_URL ?? 'http://localhost:3000';

const MAX_TENTATIVAS = 3;
const DELAY_BASE_MS = 1000;

const aguardar = (ms: number): Promise<void> =>
  new Promise(resolve => setTimeout(resolve, ms));

/**
 * Envia o áudio gravado e a transcrição para o backend do Méliuz.
 *
 * A transcrição pode ser null se a transcrição automática falhou —
 * nesse caso o áudio é enviado sem texto (fallback).
 *
 * @param audioUri - URI local do arquivo de áudio
 * @param transcricao - Texto transcrito, ou null se indisponível
 * @param contexto - Metadados de onde o feedback foi disparado
 * @param duracaoSegundos - Duração do áudio em segundos
 * @param tentativa - Número da tentativa atual (para retry interno)
 */
export async function enviarFeedback(
  audioUri: string,
  transcricao: string | null,
  contexto: ContextoFeedback,
  duracaoSegundos: number,
  tentativa = 1,
): Promise<ResultadoFeedback> {
  try {
    const formData = new FormData();

    // Normalizar URI para iOS
    const uriNormalizada =
      Platform.OS === 'ios' ? audioUri.replace('file://', '') : audioUri;

    const extensao = audioUri.split('.').pop() ?? 'm4a';

    // Arquivo de áudio
    formData.append('audio', {
      uri: uriNormalizada,
      name: `feedback_${Date.now()}.${extensao}`,
      type: `audio/${extensao}`,
    } as unknown as Blob);

    // Metadados do feedback
    formData.append('duration', String(duracaoSegundos));
    formData.append('flowId', contexto.flowId);
    formData.append('flowName', contexto.flowName);

    // Transcrição (opcional — pode ser null se a API de transcrição falhou)
    if (transcricao) {
      formData.append('transcricao', transcricao);
    }

    // Dados de identificação (opcionais)
    if (contexto.userId) {
      formData.append('userId', contexto.userId);
    }
    if (contexto.sessionId) {
      formData.append('sessionId', contexto.sessionId);
    }

    const resposta = await fetch(`${API_BASE_URL}/api/feedback`, {
      method: 'POST',
      body: formData,
    });

    if (!resposta.ok) {
      const corpo = await resposta.json().catch(() => ({}));
      throw new Error(corpo.message ?? `Erro HTTP ${resposta.status}`);
    }

    const dados = await resposta.json();

    return {
      id: dados.id,
      sucesso: true,
      transcricao: dados.transcricao,
    };

  } catch (erro) {
    console.error(`[feedbackService] Tentativa ${tentativa}/${MAX_TENTATIVAS} falhou:`, erro);

    if (tentativa < MAX_TENTATIVAS) {
      const delay = DELAY_BASE_MS * Math.pow(2, tentativa - 1);
      await aguardar(delay);
      return enviarFeedback(audioUri, transcricao, contexto, duracaoSegundos, tentativa + 1);
    }

    throw new Error(
      erro instanceof Error
        ? erro.message
        : 'Não foi possível enviar o feedback. Verifique sua conexão e tente novamente.',
    );
  }
}
