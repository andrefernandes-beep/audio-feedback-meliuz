// ─────────────────────────────────────────────────────────────
//  transcriptionService.ts
//  Envia o áudio para o backend, que repassa ao Whisper (OpenAI).
//  Implementa retry automático com backoff exponencial.
// ─────────────────────────────────────────────────────────────

import { Platform } from 'react-native';
import { ResultadoTranscricao } from '../types';

// URL base do backend — definida via variável de ambiente do Expo
const API_BASE_URL = process.env.EXPO_PUBLIC_API_URL ?? 'http://localhost:3000';

// Máximo de tentativas antes de desistir
const MAX_TENTATIVAS = 3;

// Delay inicial em ms (dobra a cada tentativa: 1s → 2s → 4s)
const DELAY_BASE_MS = 1000;

/**
 * Aguarda N milissegundos (usado no retry com backoff).
 */
const aguardar = (ms: number): Promise<void> =>
  new Promise(resolve => setTimeout(resolve, ms));

/**
 * Transcreve um arquivo de áudio gravado localmente.
 *
 * Envia o arquivo para o endpoint /api/transcribe do backend,
 * que usa a API do Whisper (OpenAI) para transcrição em pt-BR.
 *
 * @param audioUri - URI local do arquivo de áudio (ex: file:///...)
 * @param tentativa - Número da tentativa atual (para retry interno)
 * @returns Objeto com o texto transcrito e metadados
 */
export async function transcreverAudio(
  audioUri: string,
  tentativa = 1,
): Promise<ResultadoTranscricao> {
  try {
    const formData = new FormData();

    // React Native exige formato específico para envio de arquivos via FormData.
    // No iOS, a URI pode vir com o prefixo "file://" — removemos para segurança.
    const uriNormalizada =
      Platform.OS === 'ios' ? audioUri.replace('file://', '') : audioUri;

    const extensao = audioUri.split('.').pop() ?? 'm4a';

    // Apendamos o arquivo como objeto com uri, name e type
    formData.append('audio', {
      uri: uriNormalizada,
      name: `gravacao.${extensao}`,
      type: `audio/${extensao}`,
    } as unknown as Blob);

    const resposta = await fetch(`${API_BASE_URL}/api/transcribe`, {
      method: 'POST',
      body: formData,
      // Não definir Content-Type manualmente —
      // o fetch define automaticamente com o boundary correto para multipart
    });

    if (!resposta.ok) {
      const corpo = await resposta.json().catch(() => ({}));
      throw new Error(corpo.message ?? `Erro HTTP ${resposta.status}`);
    }

    const dados = await resposta.json();

    return {
      texto: dados.transcricao,
      idioma: dados.idioma,
      duracaoSegundos: dados.duracao,
    };

  } catch (erro) {
    console.error(`[transcriptionService] Tentativa ${tentativa}/${MAX_TENTATIVAS} falhou:`, erro);

    // Retry com backoff exponencial
    if (tentativa < MAX_TENTATIVAS) {
      const delay = DELAY_BASE_MS * Math.pow(2, tentativa - 1);
      console.log(`[transcriptionService] Aguardando ${delay}ms antes da próxima tentativa...`);
      await aguardar(delay);
      return transcreverAudio(audioUri, tentativa + 1);
    }

    // Esgotou as tentativas
    throw new Error(
      erro instanceof Error
        ? erro.message
        : 'Não foi possível transcrever o áudio. Verifique sua conexão.',
    );
  }
}
