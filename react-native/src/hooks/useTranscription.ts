// ─────────────────────────────────────────────────────────────
//  useTranscription.ts
//  Hook que encapsula o ciclo de vida da transcrição de áudio.
//  Chama o transcriptionService e expõe estados para a UI.
// ─────────────────────────────────────────────────────────────

import { useState, useCallback } from 'react';
import { transcreverAudio } from '../services/transcriptionService';
import { ResultadoTranscricao } from '../types';

type EstadoTranscricao = 'idle' | 'carregando' | 'sucesso' | 'erro';

interface UseTranscriptionReturn {
  /** Texto da transcrição (disponível após sucesso) */
  transcricao: string | null;
  /** Estado atual do processo de transcrição */
  estado: EstadoTranscricao;
  /** Mensagem de erro, caso a transcrição falhe */
  erro: string | null;
  /**
   * Inicia a transcrição de um arquivo de áudio.
   * @returns O texto transcrito, ou null em caso de falha
   */
  transcrever: (audioUri: string) => Promise<string | null>;
  /** Reseta o estado para idle (útil ao regravar) */
  resetar: () => void;
}

export function useTranscription(): UseTranscriptionReturn {
  const [transcricao, setTranscricao] = useState<string | null>(null);
  const [estado, setEstado] = useState<EstadoTranscricao>('idle');
  const [erro, setErro] = useState<string | null>(null);

  const transcrever = useCallback(async (audioUri: string): Promise<string | null> => {
    setEstado('carregando');
    setErro(null);
    setTranscricao(null);

    try {
      const resultado: ResultadoTranscricao = await transcreverAudio(audioUri);
      setTranscricao(resultado.texto);
      setEstado('sucesso');
      return resultado.texto;

    } catch (err) {
      const mensagem =
        err instanceof Error
          ? err.message
          : 'Não foi possível transcrever o áudio.';
      console.error('[useTranscription] Erro:', mensagem);
      setErro(mensagem);
      setEstado('erro');
      return null;
    }
  }, []);

  const resetar = useCallback(() => {
    setTranscricao(null);
    setEstado('idle');
    setErro(null);
  }, []);

  return { transcricao, estado, erro, transcrever, resetar };
}
