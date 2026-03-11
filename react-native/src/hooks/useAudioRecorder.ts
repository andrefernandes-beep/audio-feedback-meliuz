// ─────────────────────────────────────────────────────────────
//  useAudioRecorder.ts
//  Hook de gravação de áudio usando react-native-audio-recorder-player.
//  Compatível com bare React Native (sem Expo).
//  Gerencia: permissões, estados, waveform via metering, timer.
// ─────────────────────────────────────────────────────────────

import { useState, useRef, useCallback, useEffect } from 'react';
import { Alert, Linking, Platform, PermissionsAndroid } from 'react-native';
import AudioRecorderPlayer, {
  AudioEncoderAndroidType,
  AudioSourceAndroidType,
  AVEncoderAudioQualityIOSType,
  AVEncodingOption,
  OutputFormatAndroidType,
  type RecordBackType,
} from 'react-native-audio-recorder-player';
import { EstadoGravador } from '../types';

// ─── Constantes ──────────────────────────────────────────────

/** Duração mínima em segundos para aceitar a gravação */
const DURACAO_MINIMA_S = 3;

/** Duração máxima em segundos — gravação para automaticamente */
const DURACAO_MAXIMA_S = 60;

/** Número de barras do waveform animado */
const NUM_BARRAS_WAVEFORM = 40;

/**
 * Configuração de áudio otimizada para voz em pt-BR.
 * Formato M4A/AAC: boa qualidade, ~1MB por minuto, aceito pelo Whisper.
 *
 * Nota: pauseRecorder/resumeRecorder exigem:
 *   - iOS 13+
 *   - Android API 24+ (Android 7.0+)
 */
const AUDIO_SETS = {
  // Android
  AudioEncoderAndroid: AudioEncoderAndroidType.AAC,
  AudioSourceAndroid: AudioSourceAndroidType.MIC,
  OutputFormatAndroid: OutputFormatAndroidType.MPEG_4,
  // iOS
  AVEncoderAudioQualityKeyIOS: AVEncoderAudioQualityIOSType.high,
  AVNumberOfChannelsKeyIOS: 1, // Mono — suficiente para voz, reduz tamanho
  AVFormatIDKeyIOS: AVEncodingOption.aac,
};

// ─── Interface de retorno do hook ─────────────────────────────
// Mantida idêntica à versão anterior — nenhum componente precisa mudar.

interface UseAudioRecorderReturn {
  /** Estado atual do gravador */
  estado: EstadoGravador;
  /** Duração em segundos (para exibir no timer) */
  duracaoSegundos: number;
  /** Array de 0..1 para animar as barras do waveform */
  nivelMetering: number[];
  /** URI do arquivo gravado (disponível após finalizar) */
  audioUri: string | null;
  /** Solicita permissão e inicia gravação */
  iniciarGravacao: () => Promise<void>;
  /** Pausa a gravação em andamento */
  pausarGravacao: () => Promise<void>;
  /** Retoma a gravação pausada */
  retomarGravacao: () => Promise<void>;
  /** Finaliza a gravação e retorna a URI do arquivo */
  finalizarGravacao: () => Promise<string | null>;
  /** Descarta a gravação e reseta para idle */
  descartarGravacao: () => Promise<void>;
  /** Abre as Configurações do celular para habilitar microfone */
  abrirConfiguracoes: () => void;
}

// ─── Instância do gravador ────────────────────────────────────
// Singleton no nível de módulo — a lib não suporta múltiplas
// instâncias simultâneas gravando.
const audioRecorderPlayer = new AudioRecorderPlayer();

// ─── Hook ─────────────────────────────────────────────────────

export function useAudioRecorder(): UseAudioRecorderReturn {
  const [estado, setEstado] = useState<EstadoGravador>('idle');
  const [duracaoSegundos, setDuracaoSegundos] = useState(0);
  const [nivelMetering, setNivelMetering] = useState<number[]>(
    () => Array(NUM_BARRAS_WAVEFORM).fill(0),
  );
  const [audioUri, setAudioUri] = useState<string | null>(null);

  // duracaoRef evita stale closure dentro de callbacks
  const duracaoRef = useRef(0);
  const meteringBufferRef = useRef<number[]>(Array(NUM_BARRAS_WAVEFORM).fill(0));
  // Controla se há uma gravação ativa (para cleanup no unmount)
  const gravandoRef = useRef(false);

  // Limpar recursos ao desmontar
  useEffect(() => {
    return () => {
      if (gravandoRef.current) {
        audioRecorderPlayer.stopRecorder().catch(() => {});
        audioRecorderPlayer.removeRecordBackListener();
        gravandoRef.current = false;
      }
    };
  }, []);

  /**
   * Normaliza metering de dBFS para 0~1.
   * react-native-audio-recorder-player retorna valores de -160 a 0 dBFS.
   * Tratamos < -60 dBFS como silêncio para melhor visualização do waveform.
   */
  const normalizarMetering = (dbFS: number): number => {
    const minDB = -60;
    const maxDB = 0;
    return Math.max(0, Math.min(1, (dbFS - minDB) / (maxDB - minDB)));
  };

  /**
   * Callback chamado pela lib a cada ~100ms durante a gravação.
   * Recebe posição em ms e nível de metering em dBFS.
   * Usamos currentPosition para o timer — sem setInterval separado.
   */
  const onRecordBack = useCallback((e: RecordBackType) => {
    // Atualizar timer (currentPosition está em milissegundos)
    const segundos = Math.floor(e.currentPosition / 1000);
    duracaoRef.current = segundos;
    setDuracaoSegundos(segundos);

    // Atualizar waveform com o nível de metering atual
    if (e.currentMetering !== undefined) {
      const nivel = normalizarMetering(e.currentMetering);
      // Desloca o buffer para criar efeito de "rolagem" no waveform
      meteringBufferRef.current = [
        ...meteringBufferRef.current.slice(1),
        nivel,
      ];
      setNivelMetering([...meteringBufferRef.current]);
    }

    // Auto-finalizar ao atingir duração máxima
    if (segundos >= DURACAO_MAXIMA_S) {
      finalizarGravacao();
    }
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  // finalizarGravacao é omitido das deps intencionalmente para evitar
  // re-registro do listener a cada render. É seguro porque acessa
  // somente duracaoRef (ref estável) e chama stopRecorder.

  // ─── Solicitar permissão no Android ──────────────────────────
  const solicitarPermissaoAndroid = async (): Promise<boolean> => {
    const resultado = await PermissionsAndroid.request(
      PermissionsAndroid.PERMISSIONS.RECORD_AUDIO,
      {
        title: 'Permissão de microfone',
        message: 'O Méliuz precisa acessar o microfone para gravar seu feedback.',
        buttonPositive: 'Permitir',
        buttonNegative: 'Recusar',
      },
    );
    return resultado === PermissionsAndroid.RESULTS.GRANTED;
  };

  // ─── Iniciar gravação ────────────────────────────────────────
  const iniciarGravacao = useCallback(async () => {
    try {
      setEstado('solicitando');

      // Android: solicitar permissão via PermissionsAndroid
      // iOS: a permissão é solicitada pelo sistema ao chamar startRecorder
      //      (Info.plist deve ter NSMicrophoneUsageDescription)
      if (Platform.OS === 'android') {
        const concedida = await solicitarPermissaoAndroid();
        if (!concedida) {
          setEstado('negado');
          return;
        }
      }

      // Resetar estado antes de iniciar
      duracaoRef.current = 0;
      setDuracaoSegundos(0);
      setAudioUri(null);
      meteringBufferRef.current = Array(NUM_BARRAS_WAVEFORM).fill(0);
      setNivelMetering(Array(NUM_BARRAS_WAVEFORM).fill(0));

      // Registrar o listener de status (metering + posição)
      audioRecorderPlayer.addRecordBackListener(onRecordBack);

      // Iniciar gravação
      // - undefined como path → lib gera um path temporário automaticamente
      // - AUDIO_SETS → configurações de codec e qualidade
      // - true → habilita metering (necessário para o waveform)
      await audioRecorderPlayer.startRecorder(undefined, AUDIO_SETS, true);

      gravandoRef.current = true;
      setEstado('gravando');

    } catch (erro) {
      // No iOS, se a permissão for negada, startRecorder lança erro aqui
      const mensagem = String(erro);
      if (mensagem.includes('permission') || mensagem.includes('denied')) {
        setEstado('negado');
      } else {
        console.error('[useAudioRecorder] Erro ao iniciar gravação:', erro);
        setEstado('erro');
      }
      audioRecorderPlayer.removeRecordBackListener();
    }
  }, [onRecordBack]);

  // ─── Pausar ──────────────────────────────────────────────────
  // Requer iOS 13+ e Android API 24+
  const pausarGravacao = useCallback(async () => {
    if (estado !== 'gravando') return;
    try {
      await audioRecorderPlayer.pauseRecorder();
      setEstado('pausado');
    } catch (erro) {
      console.error('[useAudioRecorder] Erro ao pausar:', erro);
    }
  }, [estado]);

  // ─── Retomar ─────────────────────────────────────────────────
  const retomarGravacao = useCallback(async () => {
    if (estado !== 'pausado') return;
    try {
      await audioRecorderPlayer.resumeRecorder();
      setEstado('gravando');
    } catch (erro) {
      console.error('[useAudioRecorder] Erro ao retomar:', erro);
    }
  }, [estado]);

  // ─── Finalizar ────────────────────────────────────────────────
  const finalizarGravacao = useCallback(async (): Promise<string | null> => {
    if (!gravandoRef.current) return null;
    try {
      // Validar duração mínima antes de parar
      if (duracaoRef.current < DURACAO_MINIMA_S) {
        Alert.alert(
          'Gravação muito curta',
          `Grave pelo menos ${DURACAO_MINIMA_S} segundos para enviar seu feedback.`,
          [{
            text: 'OK',
            onPress: async () => {
              await audioRecorderPlayer.stopRecorder().catch(() => {});
              audioRecorderPlayer.removeRecordBackListener();
              gravandoRef.current = false;
              duracaoRef.current = 0;
              setDuracaoSegundos(0);
              setEstado('idle');
            },
          }],
        );
        return null;
      }

      // stopRecorder retorna a URI do arquivo gravado diretamente
      const uri = await audioRecorderPlayer.stopRecorder();
      audioRecorderPlayer.removeRecordBackListener();
      gravandoRef.current = false;

      if (uri && uri !== 'already stopped') {
        setAudioUri(uri);
        setEstado('finalizado');
        return uri;
      }

      setEstado('erro');
      return null;

    } catch (erro) {
      console.error('[useAudioRecorder] Erro ao finalizar gravação:', erro);
      audioRecorderPlayer.removeRecordBackListener();
      gravandoRef.current = false;
      setEstado('erro');
      return null;
    }
  }, []);

  // ─── Descartar ────────────────────────────────────────────────
  const descartarGravacao = useCallback(async () => {
    try {
      if (gravandoRef.current) {
        await audioRecorderPlayer.stopRecorder().catch(() => {});
        audioRecorderPlayer.removeRecordBackListener();
        gravandoRef.current = false;
      }
      // Resetar tudo
      duracaoRef.current = 0;
      setDuracaoSegundos(0);
      setAudioUri(null);
      setEstado('idle');
      meteringBufferRef.current = Array(NUM_BARRAS_WAVEFORM).fill(0);
      setNivelMetering(Array(NUM_BARRAS_WAVEFORM).fill(0));
    } catch (erro) {
      console.error('[useAudioRecorder] Erro ao descartar:', erro);
    }
  }, []);

  // ─── Abrir configurações do sistema ──────────────────────────
  const abrirConfiguracoes = useCallback(() => {
    Linking.openSettings();
  }, []);

  return {
    estado,
    duracaoSegundos,
    nivelMetering,
    audioUri,
    iniciarGravacao,
    pausarGravacao,
    retomarGravacao,
    finalizarGravacao,
    descartarGravacao,
    abrirConfiguracoes,
  };
}
