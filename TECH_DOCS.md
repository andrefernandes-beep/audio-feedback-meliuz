# Documentação Técnica — Feedback por Áudio
**Méliuz · Handoff para Engenharia · v1.0**
**Audiência:** Desenvolvedores seniores (Mobile e Backend)
**Última atualização:** Março 2026

---

## Índice

1. [Visão geral da arquitetura](#1-visão-geral-da-arquitetura)
2. [Stack e dependências](#2-stack-e-dependências)
3. [Instalação e configuração](#3-instalação-e-configuração)
4. [Variáveis de ambiente](#4-variáveis-de-ambiente)
5. [Componentes, hooks e serviços](#5-componentes-hooks-e-serviços)
6. [Integração com OpenAI Whisper](#6-integração-com-openai-whisper)
7. [Endpoints de backend](#7-endpoints-de-backend)
8. [Privacidade e LGPD](#8-privacidade-e-lgpd)
9. [Testes sugeridos](#9-testes-sugeridos)
10. [Decisões em aberto](#10-decisões-em-aberto)

---

## 1. Visão geral da arquitetura

### Fluxo de dados — do microfone ao backend

```
┌─────────────────────────────────────────────────────────────────────┐
│  DISPOSITIVO DO USUÁRIO (React Native — bare CLI)                   │
│                                                                     │
│  Microfone                                                          │
│     │ PCM stream                                                    │
│     ▼                                                               │
│  react-native-audio-recorder-player                                 │
│     │ Escreve arquivo .m4a (AAC, 44.1kHz, mono, 128kbps)           │
│     │ Fornece metering em dBFS via RecordBackListener → waveform   │
│     ▼                                                               │
│  useAudioRecorder (hook)                                            │
│     │ URI local: file:///var/mobile/.../gravacao.m4a               │
│     ▼                                                               │
│  AudioFeedbackModal (orquestrador)                                  │
│     │                                                               │
│     ├─── 1. POST /api/transcribe ──────────────────────────────────┼──▶ Backend
│     │         multipart/form-data: { audio: File }                 │
│     │         ◀── { transcricao: string, idioma: string }          │
│     │                                                               │
│     └─── 2. POST /api/feedback ───────────────────────────────────┼──▶ Backend
│               multipart/form-data: {                               │
│                 audio, duration, flowId,                           │
│                 flowName, transcricao?, userId?, sessionId?        │
│               }                                                     │
│               ◀── { id: string, success: true }                    │
└─────────────────────────────────────────────────────────────────────┘

┌─────────────────────────────────────────────────────────────────────┐
│  BACKEND (Node.js / Express — ou equivalente)                       │
│                                                                     │
│  POST /api/transcribe                                               │
│     │ Recebe multipart com o arquivo de áudio                      │
│     │ Envia para OpenAI Whisper API                                 │
│     │   POST https://api.openai.com/v1/audio/transcriptions        │
│     │   model: whisper-1, language: pt, response_format: json      │
│     ▼                                                               │
│  Retorna { transcricao, idioma, duracao }                          │
│                                                                     │
│  POST /api/feedback                                                 │
│     │ Recebe áudio + metadados + transcrição (opcional)            │
│     │ Salva arquivo de áudio em storage (S3 / GCS)                 │
│     │ Persiste registro no banco de dados                          │
│     ▼                                                               │
│  Retorna { id, success: true }                                     │
│                                                                     │
│  Banco de dados: tabela feedbacks_audio                            │
│  Storage: bucket privado (ex: s3://meliuz-feedback-audio/)         │
└─────────────────────────────────────────────────────────────────────┘
```

### Decisões de arquitetura

**Por que a transcrição é feita no backend e não no app?**
A chave da API do OpenAI não pode ficar no bundle do app (pode ser extraída via ferramentas de reverse engineering). Toda comunicação com APIs externas que exigem credenciais deve passar pelo backend do Méliuz.

**Por que dois endpoints separados (`/transcribe` e `/feedback`)?**
Separa responsabilidades: transcrever é uma operação de leitura/transformação, enquanto salvar feedback é uma operação de escrita com efeitos colaterais (storage, banco). Também permite que o frontend exiba a transcrição ao usuário *antes* de confirmar o envio, sem ter que salvar dados preliminares.

**Por que M4A/AAC e não WAV?**
WAV é PCM sem compressão — um áudio de 60s em 44.1kHz/16bit ocupa ~5MB. M4A/AAC com 128kbps ocupa ~1MB com qualidade idêntica para a tarefa de transcrição de voz. O limite do Whisper é 25MB; esse formato garante que jamais será atingido.

---

## 2. Stack e dependências

### Mobile (React Native / Expo)

| Dependência | Versão recomendada | Justificativa |
|-------------|-------------------|--------------|
| `react-native` | `0.76.x` | Bare CLI |
| `react` | `18.x` | Peer dep |
| `react-native-audio-recorder-player` | `^3.6.x` | Gravação de áudio com metering nativo para waveform. Suporte a bare RN (iOS + Android). Não requer Expo. |
| TypeScript | `5.x` | Tipagem completa |

> **Nota sobre a escolha da lib de áudio:**
> - `expo-av`: só funciona bem em Expo Managed Workflow; requer `expo` como peer dep
> - `react-native-audio-recorder-player`: suporte nativo completo para bare RN, metering via `RecordBackListener`, pause/resume em iOS 13+ e Android API 24+
> - `react-native-audio-toolkit`: abandonada, não usar
> - `@react-native-community/audio-toolkit`: fork mantido, mas menos popular e sem metering nativo

### Backend (referência — adaptar à stack existente do Méliuz)

| Dependência | Versão | Justificativa |
|-------------|--------|--------------|
| `express` | `^4.18` | Framework HTTP já em uso no MVP |
| `multer` | `^1.4.5-lts` | Parsing de multipart/form-data para upload de arquivos |
| `openai` | `^4.28` | SDK oficial OpenAI; evita implementar autenticação manualmente |
| `dotenv` | `^16.4` | Variáveis de ambiente |
| `@aws-sdk/client-s3` | `^3.x` | Upload de arquivos para S3 (se for a cloud escolhida) |

---

## 3. Instalação e configuração

### Mobile

```bash
# 1. Instalar a lib de áudio
npm install react-native-audio-recorder-player

# 2. Linkar os módulos nativos (React Native 0.60+ faz auto-link)
cd ios && pod install && cd ..

# 3. Copiar os arquivos desta entrega para o projeto
cp -r react-native/src/types       src/features/audio-feedback/types
cp -r react-native/src/services    src/features/audio-feedback/services
cp -r react-native/src/hooks       src/features/audio-feedback/hooks
cp -r react-native/src/components  src/features/audio-feedback/components
```

#### iOS — `ios/[Projeto]/Info.plist`

```xml
<key>NSMicrophoneUsageDescription</key>
<string>O Méliuz usa o microfone para gravar seu feedback de voz e melhorar o app.</string>
```

A permissão é solicitada pelo sistema automaticamente ao chamar `startRecorder()` pela primeira vez.

#### Android — `android/app/src/main/AndroidManifest.xml`

```xml
<uses-permission android:name="android.permission.RECORD_AUDIO" />
```

A solicitação em runtime via `PermissionsAndroid.request()` já está implementada no `useAudioRecorder.ts`.

### Backend

```bash
# 1. Clonar / navegar para o projeto de backend
cd meliuz-backend

# 2. Instalar dependências
npm install openai multer @aws-sdk/client-s3

# 3. Configurar variáveis de ambiente
cp .env.example .env
# Preencher OPENAI_API_KEY, AWS_BUCKET_NAME, etc.

# 4. Criar os endpoints (ver seção 7)
```

---

## 4. Variáveis de ambiente

### Mobile (`app.config.js` ou `.env` com `expo-constants`)

```bash
# URL do backend do Méliuz
# Em dev: http://localhost:3000
# Em prod: https://api.meliuz.com.br
EXPO_PUBLIC_API_URL=https://api.meliuz.com.br
```

> Variáveis prefixadas com `EXPO_PUBLIC_` são expostas ao bundle do app — **nunca colocar chaves secretas aqui**.

### Backend (`.env` — nunca commitar)

```bash
# Chave da API do OpenAI (NUNCA expor no app mobile)
OPENAI_API_KEY=sk-proj-...

# Storage de arquivos de áudio
AWS_ACCESS_KEY_ID=...
AWS_SECRET_ACCESS_KEY=...
AWS_REGION=sa-east-1
AWS_BUCKET_NAME=meliuz-feedback-audio-prod

# Banco de dados
DATABASE_URL=postgresql://user:pass@host:5432/meliuz_feedback

# Ambiente
NODE_ENV=production
PORT=3000
```

---

## 5. Componentes, hooks e serviços

### `src/types/index.ts`

Interfaces TypeScript centralizadas. Importar sempre a partir deste arquivo para evitar definições duplicadas.

**Tipos principais:**
- `ContextoFeedback` — metadados do ponto de trigger (flowId, flowName, userId, sessionId)
- `EstadoGravador` — máquina de estados do hook de gravação
- `EstadoModal` — máquina de estados do modal orquestrador
- `AudioFeedbackModalProps` — interface pública do componente de entrada

---

### `hooks/useAudioRecorder.ts`

Encapsula toda a lógica de gravação com `expo-av`. É stateful e gerencia o ciclo de vida da gravação.

**Interface pública:**
```typescript
{
  estado: EstadoGravador          // 'idle' | 'solicitando' | 'negado' | 'gravando' | 'pausado' | 'finalizado' | 'erro'
  duracaoSegundos: number         // Para exibir no timer
  nivelMetering: number[]         // Array[40] de 0..1 para o waveform
  audioUri: string | null         // URI local após gravar
  iniciarGravacao: () => Promise<void>
  pausarGravacao: () => Promise<void>
  retomarGravacao: () => Promise<void>
  finalizarGravacao: () => Promise<string | null>  // Retorna URI
  descartarGravacao: () => Promise<void>
  abrirConfiguracoes: () => void  // Abre Configurações do SO
}
```

**Pontos de atenção na implementação:**
- `duracaoRef` (useRef) é usado no lugar de `duracaoSegundos` (useState) dentro de `finalizarGravacao` para evitar stale closure no setInterval
- `isMeteringEnabled: true` deve ser passado nas `RecordingOptions` — sem isso, `status.metering` nunca é populado
- Após `stopAndUnloadAsync()`, chamar `Audio.setAudioModeAsync({ allowsRecordingIOS: false })` para restaurar o modo de áudio e não bloquear a reprodução de outros sons no app
- O cleanup do `useEffect` de desmontagem garante que não há memory leak se o componente for desmontado durante uma gravação

---

### `hooks/useTranscription.ts`

Gerencia o ciclo de vida da chamada de transcrição.

**Interface pública:**
```typescript
{
  transcricao: string | null
  estado: 'idle' | 'carregando' | 'sucesso' | 'erro'
  erro: string | null
  transcrever: (audioUri: string) => Promise<string | null>
  resetar: () => void
}
```

**Comportamento de erro:** Em caso de falha (após 3 tentativas no service), `estado` vai para `'erro'` e `erro` contém a mensagem. O componente `TranscriptionPreview` trata esse caso oferecendo envio sem transcrição.

---

### `services/transcriptionService.ts`

**Responsabilidade:** Enviar o arquivo de áudio para `POST /api/transcribe` e retornar o texto.

**Retry:** 3 tentativas com backoff exponencial: 1s → 2s → 4s. Só desiste após a terceira falha.

**Detalhe crítico para React Native:**
```typescript
// React Native exige esse formato para append de arquivo no FormData
formData.append('audio', {
  uri: Platform.OS === 'ios' ? uri.replace('file://', '') : uri,
  name: 'gravacao.m4a',
  type: 'audio/m4a',
} as unknown as Blob);
```
O cast `as unknown as Blob` é necessário porque o TypeScript espera um `Blob`, mas o React Native aceita esse objeto literal com `uri/name/type` — é o comportamento documentado e correto para RN.

---

### `services/feedbackService.ts`

**Responsabilidade:** Enviar o áudio + metadados + transcrição para `POST /api/feedback`.

Mesmo padrão de retry do `transcriptionService`. A `transcricao` pode ser `null` (fallback quando transcrição falhou) — o backend deve aceitar esse campo como opcional.

---

### `components/AudioRecorder.tsx`

Componente puramente visual. Usa `useAudioRecorder` internamente e expõe apenas dois callbacks:
- `aoFinalizar(uri, duracao)` — chamado quando a gravação termina com sucesso
- `aoDescartar()` — chamado quando o usuário cancela

**Estados renderizados:**
| `estado` do hook | UI exibida |
|-----------------|-----------|
| `idle` / `solicitando` | Tela inicial com botão gravar |
| `gravando` / `pausado` | Waveform + timer + controles |
| `negado` | Instrução + link para configurações |
| `erro` | Mensagem de erro + botão tentar novamente |

**Waveform:** As 40 barras são renderizadas como `View` com altura proporcional ao `nivelMetering[i]`. A altura mínima é 3px (silêncio) e máxima é 31px (pico). Quando pausado, `opacity: 0.35` indica visualmente o estado inativo.

---

### `components/TranscriptionPreview.tsx`

Exibe o resultado da transcrição. Não tem estado próprio — recebe tudo via props.

**Estados renderizados:**
| Condição | UI exibida |
|----------|-----------|
| `carregando = true` | Spinner + texto |
| `erro != null` | Aviso + botões (enviar sem transcrição / regravar) |
| Padrão | Caixa com texto + botões (confirmar / regravar) |

---

### `components/AudioFeedbackModal.tsx`

**Ponto de entrada da feature.** Orquestra todos os estados e é o único componente que o restante do app precisa importar.

**Máquina de estados (`EstadoModal`):**
```
consentimento → idle → transcrevendo → revisao → enviando → sucesso
                 ↑                        │                    │
                 └────── regravar ────────┘                    │
                 └──────────────────────── erro ───────────────┘
```

**Consentimento LGPD:** A lógica atual usa um `useState` local. Em produção, substituir por `AsyncStorage`:
```typescript
// Verificar se já aceitou (na montagem do componente)
const jaAceitou = await AsyncStorage.getItem('@meliuz:feedback_consentimento_v1');
if (jaAceitou) setEstadoModal('idle');

// Salvar ao aceitar
await AsyncStorage.setItem('@meliuz:feedback_consentimento_v1', JSON.stringify({
  aceito: true,
  timestamp: new Date().toISOString(),
  versaoTermo: '1.0',
}));
```

**KeyboardAvoidingView:** Necessário para evitar que o modal seja coberto pelo teclado no Android quando/se campos de texto forem adicionados futuramente.

---

## 6. Integração com OpenAI Whisper

### Endpoint usado

```
POST https://api.openai.com/v1/audio/transcriptions
```

### Parâmetros recomendados

```javascript
// Usando o SDK oficial da OpenAI no backend
const transcricao = await openai.audio.transcriptions.create({
  file: fs.createReadStream(caminhoArquivo),
  model: 'whisper-1',
  language: 'pt',           // Força português — melhora acurácia e velocidade
  response_format: 'json',  // Retorna { text: string }
  // temperature: 0,         // Opcional: 0 = mais determinístico
});
```

> **`language: 'pt'`** é importante. Sem ele, o Whisper tenta detectar o idioma automaticamente, o que adiciona latência e pode errar em áudios curtos ou com ruído.

### Autenticação

```http
Authorization: Bearer $OPENAI_API_KEY
Content-Type: multipart/form-data
```

A chave é passada automaticamente pelo SDK se configurada no construtor: `new OpenAI({ apiKey: process.env.OPENAI_API_KEY })`.

### Limites e SLA

| Limite | Valor |
|--------|-------|
| Tamanho máximo do arquivo | 25 MB |
| Duração máxima (prática) | ~60 min |
| Formatos aceitos | mp3, mp4, mpeg, mpga, m4a, wav, webm |
| Latência típica (60s de áudio) | 2–5 segundos |
| Rate limit (tier 1) | 50 requests/min |
| Rate limit (tier 2+) | 500 requests/min |

> Com 500 feedbacks/dia em horário de pico (~60/hora → 1/min), o tier 1 é suficiente. Monitorar e solicitar upgrade se necessário.

### Custos estimados

| Cenário | Feedbacks/mês | Duração média | Custo estimado |
|---------|--------------|---------------|---------------|
| Beta (5% da base) | 2.000 | 30s | ~R$ 18/mês |
| Rollout inicial | 10.000 | 30s | ~R$ 90/mês |
| Escala (100k feedbacks) | 100.000 | 30s | ~R$ 900/mês |

*Cálculo: $0.006/min × 0.5min × feedbacks × 5.5 (cotação USD→BRL)*

### Tratamento de erros da API

| Código HTTP | Causa | Ação no backend |
|-------------|-------|----------------|
| `400` | Arquivo corrompido ou formato inválido | Retornar erro ao cliente sem retry |
| `401` | Chave de API inválida ou expirada | Alertar time de infra; não retornar ao cliente |
| `413` | Arquivo maior que 25MB | Rejeitar antes de enviar ao Whisper |
| `429` | Rate limit atingido | Retry com backoff exponencial (já implementado) |
| `500` / `503` | Instabilidade OpenAI | Retry; após 3 tentativas, retornar erro ao cliente |

---

## 7. Endpoints de backend

### `POST /api/transcribe` *(criar)*

**Responsabilidade:** Receber o áudio, enviar ao Whisper, retornar o texto.

**Request:**
```
Content-Type: multipart/form-data
Body:
  audio  File   Arquivo de áudio (.m4a, .webm, etc.)
```

**Response 200:**
```json
{
  "transcricao": "O resgate de cashback ficou travado na última tela.",
  "idioma": "pt",
  "duracao": 8.4
}
```

**Response 4xx/5xx:**
```json
{
  "error": true,
  "message": "Não foi possível transcrever o áudio.",
  "code": "TRANSCRIPTION_FAILED"
}
```

**Implementação de referência (Node.js/Express):**
```javascript
const multer = require('multer');
const OpenAI = require('openai');
const fs = require('fs');

const upload = multer({ dest: '/tmp/audio-uploads/' });
const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

app.post('/api/transcribe', upload.single('audio'), async (req, res) => {
  const filePath = req.file.path;

  try {
    const resultado = await openai.audio.transcriptions.create({
      file: fs.createReadStream(filePath),
      model: 'whisper-1',
      language: 'pt',
      response_format: 'json',
    });

    res.json({
      transcricao: resultado.text,
      idioma: 'pt',
    });
  } catch (err) {
    console.error('[POST /api/transcribe] Erro:', err);
    res.status(500).json({ error: true, message: 'Falha na transcrição.' });
  } finally {
    // Apagar arquivo temporário — não persistir o áudio neste endpoint
    fs.unlink(filePath, () => {});
  }
});
```

> **Nota:** Este endpoint é apenas para transcrição. O arquivo de áudio é deletado após uso. O armazenamento permanente ocorre apenas no `/api/feedback`.

---

### `POST /api/feedback` *(modificar o existente)*

O endpoint atual (`server.js`) salva o áudio em disco local e em CSV. Em produção, precisa:
1. Fazer upload do arquivo para S3/GCS (não disco local)
2. Persistir no banco de dados (não CSV)
3. Aceitar o campo `transcricao` como opcional

**Request:**
```
Content-Type: multipart/form-data
Body:
  audio        File     Arquivo de áudio
  duration     string   Duração em segundos
  flowId       string   Identificador do fluxo (ex: 'checkout')
  flowName     string   Nome legível do fluxo
  transcricao  string?  Texto transcrito (opcional)
  userId       string?  ID do usuário logado
  sessionId    string?  ID da sessão
```

**Response 200:**
```json
{
  "success": true,
  "id": "k7f2a9x"
}
```

**Schema do banco de dados (PostgreSQL):**
```sql
CREATE TABLE feedbacks_audio (
  id              VARCHAR(20)   PRIMARY KEY,
  criado_em       TIMESTAMPTZ   NOT NULL DEFAULT NOW(),
  flow_id         VARCHAR(100)  NOT NULL,
  flow_name       VARCHAR(200),
  duracao_s       DECIMAL(5,1),
  audio_url       TEXT,         -- URL do arquivo no S3
  transcricao     TEXT,         -- Pode ser NULL (envio sem transcrição)
  user_id         VARCHAR(100), -- Pode ser NULL (anônimo)
  session_id      VARCHAR(100),
  status          VARCHAR(20)   NOT NULL DEFAULT 'novo',
                                -- 'novo' | 'analisado' | 'arquivado'
  sentimento      VARCHAR(20),  -- 'positivo' | 'negativo' | 'neutro' — preencher via análise posterior
  categoria       VARCHAR(100), -- preencher via análise posterior
  ip_hash         VARCHAR(64),  -- Hash do IP (não o IP em claro — LGPD)
  consentimento_v VARCHAR(10)   NOT NULL DEFAULT '1.0'
);

-- Índices para as queries mais comuns
CREATE INDEX idx_feedbacks_flow_id ON feedbacks_audio(flow_id);
CREATE INDEX idx_feedbacks_criado_em ON feedbacks_audio(criado_em DESC);
CREATE INDEX idx_feedbacks_user_id ON feedbacks_audio(user_id);
```

---

### `GET /api/feedbacks` *(para uso interno — proteger com autenticação)*

Listar feedbacks. Deve exigir token de autenticação — **não expor publicamente**.

**Query params sugeridos:**
```
?flowId=checkout
&de=2026-01-01
&ate=2026-03-31
&status=novo
&limit=50
&offset=0
```

---

## 8. Privacidade e LGPD

### Fluxo de consentimento

```
1. Usuário abre o modal pela primeira vez
2. Tela de consentimento exibe:
   - O que será coletado (áudio + transcrição)
   - Para que será usado
   - Por quanto tempo será retido
   - Link para a política de privacidade completa
3. Usuário toca em "Entendi e aceito"
4. App registra no AsyncStorage:
   {
     aceito: true,
     timestamp: "2026-03-11T14:23:00Z",
     versaoTermo: "1.0",
     userId: "u_abc123"  // se logado
   }
5. Backend registra o consentimento na tabela feedbacks_audio
   (campo consentimento_v)
```

**Se o usuário não aceitar:** nenhum dado é coletado, o modal fecha e o evento não é registrado.

### Retenção e exclusão

| Dado | Retenção | Exclusão automática |
|------|----------|-------------------|
| Arquivo de áudio (S3) | 12 meses | Lifecycle rule no bucket |
| Texto transcrito (DB) | 24 meses | Job de limpeza mensal |
| Metadados do feedback | 24 meses | Job de limpeza mensal |
| Registro de consentimento | Indefinido (obrigação legal) | Não deletar |

**Solicitação de exclusão pelo usuário (Art. 18 LGPD):**
- Canal: atendimento@meliuz.com.br ou área "Meus dados" no app
- SLA: 15 dias úteis
- Processo: deletar áudio do S3 + anonimizar registro no banco (não deletar — manter para fins de auditoria com campos pessoais zerados)

```sql
-- Anonimização (não deleção) para manter integridade dos dados agregados
UPDATE feedbacks_audio
SET transcricao = '[removido por solicitação do usuário]',
    audio_url   = NULL,
    user_id     = NULL,
    session_id  = NULL,
    ip_hash     = NULL
WHERE user_id = :userId;
```

### Segurança dos dados em trânsito e em repouso

| Camada | Controle |
|--------|---------|
| App → Backend | HTTPS obrigatório (TLS 1.2+). Rejeitar HTTP em produção. |
| Backend → OpenAI | HTTPS (garantido pelo SDK OpenAI) |
| Arquivos no S3 | Bucket privado (sem ACL pública). SSE-S3 ou SSE-KMS ativado. |
| Banco de dados | Conexão com TLS. Credenciais em variável de ambiente, nunca hardcoded. |
| Chave OpenAI | Apenas no servidor. Nunca no bundle do app. Rotacionar periodicamente. |
| IP do usuário | Armazenar apenas o hash (SHA-256) — não o IP em claro. |

### Controle de acesso aos dados

- Feedbacks de áudio devem ser acessíveis apenas a colaboradores com necessidade documentada (PM, Pesquisa de UX, Data)
- Implementar RBAC no endpoint `GET /api/feedbacks`
- Auditar acessos (quem consultou quais dados e quando)

---

## 9. Testes sugeridos

### Testes unitários (mobile)

#### `useAudioRecorder`
```typescript
// Testar a máquina de estados
it('deve ir para "negado" quando permissão for recusada')
it('deve incrementar duracaoSegundos a cada segundo durante gravação')
it('deve ir para "finalizado" com URI válida após finalizarGravacao()')
it('deve rejeitar com Alert quando duração for menor que 3 segundos')
it('deve chamar finalizarGravacao automaticamente ao atingir 60 segundos')
it('deve resetar completamente após descartarGravacao()')
```

#### `useTranscription`
```typescript
it('deve ir para "carregando" ao chamar transcrever()')
it('deve retornar o texto e ir para "sucesso" quando a API responde OK')
it('deve ir para "erro" após 3 tentativas falhadas')
it('deve resetar para "idle" ao chamar resetar()')
```

#### `transcriptionService`
```typescript
it('deve montar FormData corretamente com URI e tipo do arquivo')
it('deve normalizar URI para iOS removendo o prefixo file://')
it('deve tentar novamente até 3 vezes em caso de erro 500')
it('deve lançar erro após esgotar as tentativas')
```

### Testes de integração (mobile)

```typescript
// Renderizar o modal e simular o fluxo completo com mocks
it('deve completar o fluxo completo: idle → gravar → transcrever → revisar → enviar → sucesso')
it('deve mostrar tela de consentimento na primeira abertura')
it('deve pular consentimento nas aberturas seguintes')
it('deve ir para tela de erro de envio e permitir tentar novamente')
it('deve oferecer "enviar sem transcrição" quando transcrição falha')
it('deve mostrar tela de permissão negada ao recusar microfone')
```

**Mocking recomendado:**
```typescript
// Mockar react-native-audio-recorder-player para não precisar de microfone real
jest.mock('react-native-audio-recorder-player', () => {
  return jest.fn().mockImplementation(() => ({
    startRecorder: jest.fn().mockResolvedValue('file:///mock/audio.m4a'),
    stopRecorder: jest.fn().mockResolvedValue('file:///mock/audio.m4a'),
    pauseRecorder: jest.fn().mockResolvedValue('paused'),
    resumeRecorder: jest.fn().mockResolvedValue('resumed'),
    addRecordBackListener: jest.fn(),
    removeRecordBackListener: jest.fn(),
  }));
});

// Mockar PermissionsAndroid para simular permissão concedida
jest.mock('react-native', () => ({
  ...jest.requireActual('react-native'),
  PermissionsAndroid: {
    request: jest.fn().mockResolvedValue('granted'),
    PERMISSIONS: { RECORD_AUDIO: 'android.permission.RECORD_AUDIO' },
    RESULTS: { GRANTED: 'granted' },
  },
}));
```

### Testes de backend

```javascript
// POST /api/transcribe
it('deve retornar 400 se nenhum arquivo for enviado')
it('deve retornar a transcrição em texto quando o áudio é válido')
it('deve retornar 500 e logar o erro se o Whisper falhar')
it('deve deletar o arquivo temporário mesmo em caso de erro')

// POST /api/feedback
it('deve retornar 400 se nenhum arquivo for enviado')
it('deve aceitar feedback sem transcrição (campo opcional)')
it('deve persistir no banco com os campos corretos')
it('deve fazer upload do áudio para o S3')
it('deve retornar o id gerado no response')
```

### Checklist de QA antes do lançamento

- [ ] Testar gravação em iPhone 12, 14 e 16 (iOS 16, 17, 18)
- [ ] Testar em Android: Samsung Galaxy (Android 12, 14), Xiaomi (MIUI), Motorola
- [ ] Testar com modo silencioso ativado no iOS (deve gravar normalmente)
- [ ] Testar interrupção por chamada telefônica durante gravação
- [ ] Testar em conexão 3G simulada (modo desenvolvedor Android)
- [ ] Testar desconexão de rede durante o upload
- [ ] Testar com áudio de 1 segundo (deve rejeitar)
- [ ] Testar áudio de exatamente 60 segundos (deve parar automaticamente)
- [ ] Testar com VoiceOver (iOS) e TalkBack (Android)
- [ ] Verificar que a chave OpenAI não aparece no bundle do app (`npx react-native bundle` + `strings`)

---

## 10. Decisões em aberto

As seguintes decisões precisam ser tomadas antes de ir para produção:

| # | Decisão | Contexto | Responsável sugerido |
|---|---------|----------|---------------------|
| 1 | **Trigger de exibição do modal** | Como e quando o modal aparece: pós-evento automático, banner manual, ou ambos? Quem controla a frequência (CRM, feature flag)? | PM + Growth |
| 2 | **Frequência de exibição por usuário** | Quantas vezes por semana um usuário pode receber o convite? Evitar fadiga. | PM |
| 3 | **Stack de backend** | O código do backend deve ser escrito em Node.js (como o MVP) ou integrado à stack existente do Méliuz (Python, Go, Java)? | Tech Lead Backend |
| 4 | **Storage dos arquivos de áudio** | AWS S3, GCS ou Azure Blob? Qual bucket/região? Quem cria e configura? | Infra / DevOps |
| 5 | **Banco de dados** | Criar tabela no banco existente do Méliuz ou banco separado? | Tech Lead Backend + DBA |
| 6 | **Autenticação no endpoint de feedbacks** | O app envia um token JWT do usuário logado? Como o backend valida? | Engenharia Mobile + Backend |
| 7 | **Análise de sentimento** | Fazer on-the-fly no backend (GPT-4o mini) ou em batch diário? | PM + Data |
| 8 | **Dashboard de análise** | Onde o time de produto vai consumir os feedbacks? Metabase, Retool, planilha, ferramenta dedicada? | PM + Data |
| 9 | **Versão mínima do app** | A feature vai para qual versão mínima do app Méliuz? Força update obrigatório? | PM + Mobile |
| 10 | **Revogação de consentimento na UI** | Onde o usuário encontra a opção "parar de participar"? Configurações do app? | Design + Mobile |

---

*Documento gerado pelo time de Design de Produto. Para dúvidas técnicas, consultar o Tech Lead de Mobile e o Tech Lead de Backend.*
