// ─────────────────────────────────────────────────────────────
//  Tipos e interfaces — Feature de Feedback por Áudio
//  Méliuz · React Native (Expo) · TypeScript
// ─────────────────────────────────────────────────────────────

/**
 * Contexto de onde o feedback foi disparado no app.
 * Enviado junto com o áudio para análise posterior.
 */
export interface ContextoFeedback {
  /** Identificador do fluxo, ex: 'checkout', 'cashback_resgate', 'cartao_credito' */
  flowId: string;
  /** Nome legível para exibir ao usuário, ex: 'Resgate de cashback' */
  flowName: string;
  /** ID do usuário logado (opcional, para correlação) */
  userId?: string;
  /** ID da sessão atual (opcional) */
  sessionId?: string;
}

/**
 * Estado interno do gravador de áudio.
 * Gerenciado pelo hook useAudioRecorder.
 */
export type EstadoGravador =
  | 'idle'        // Aguardando início
  | 'solicitando' // Pedindo permissão de microfone
  | 'negado'      // Permissão negada pelo usuário
  | 'gravando'    // Gravando ativamente
  | 'pausado'     // Gravação pausada
  | 'finalizado'  // Gravação concluída com sucesso
  | 'erro';       // Erro durante a gravação

/**
 * Estado macro do fluxo completo dentro do modal.
 * Gerenciado pelo AudioFeedbackModal.
 */
export type EstadoModal =
  | 'consentimento' // Primeiro uso: tela de aceite LGPD
  | 'idle'          // Tela inicial com botão "Gravar"
  | 'transcrevendo' // Áudio finalizado, transcrevendo
  | 'revisao'       // Exibindo transcrição para o usuário revisar
  | 'enviando'      // Enviando áudio + transcrição para o backend
  | 'sucesso'       // Envio bem-sucedido
  | 'erro';         // Erro no envio

/**
 * Resultado da transcrição retornado pelo backend.
 */
export interface ResultadoTranscricao {
  texto: string;
  idioma?: string;
  duracaoSegundos?: number;
}

/**
 * Resultado do envio de feedback retornado pelo backend.
 */
export interface ResultadoFeedback {
  id: string;
  sucesso: boolean;
  transcricao?: string;
}

// ─── Props dos componentes ───────────────────────────────────

export interface AudioFeedbackModalProps {
  /** Controla a visibilidade do modal */
  visivel: boolean;
  /** Chamado quando o usuário fecha ou cancela */
  aoFechar: () => void;
  /** Contexto de onde o feedback foi disparado */
  contexto: ContextoFeedback;
  /** Chamado após envio bem-sucedido */
  aoEnviarComSucesso?: (resultado: ResultadoFeedback) => void;
}

export interface AudioRecorderProps {
  /** Chamado quando gravação finaliza; recebe URI e duração em segundos */
  aoFinalizar: (audioUri: string, duracaoSegundos: number) => void;
  /** Chamado quando o usuário cancela/descarta */
  aoDescartar: () => void;
}

export interface TranscriptionPreviewProps {
  /** Texto transcrito (null enquanto carrega ou em caso de erro) */
  transcricao: string | null;
  /** Indica se a transcrição está sendo processada */
  carregando: boolean;
  /** Mensagem de erro da transcrição, se houver */
  erro: string | null;
  /** Chamado quando o usuário confirma e quer enviar */
  aoConfirmar: () => void;
  /** Chamado quando o usuário quer regravar */
  aoRegravar: () => void;
  /** Chamado quando quer enviar sem transcrição (fallback de erro) */
  aoEnviarSemTranscricao?: () => void;
}
