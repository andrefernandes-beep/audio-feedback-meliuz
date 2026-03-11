# PRD — Feedback por Áudio
**Méliuz · Produto · v1.0**
**Autor:** Time de Design de Produto
**Status:** Em revisão
**Última atualização:** Março 2026

---

## Índice

1. [Resumo executivo](#1-resumo-executivo)
2. [Objetivos e métricas de sucesso](#2-objetivos-e-métricas-de-sucesso)
3. [Contexto — por que áudio?](#3-contexto--por-que-áudio)
4. [Personas](#4-personas)
5. [Casos de uso principais](#5-casos-de-uso-principais)
6. [Requisitos funcionais — v1](#6-requisitos-funcionais--v1)
7. [Requisitos não-funcionais](#7-requisitos-não-funcionais)
8. [Fluxo do usuário detalhado](#8-fluxo-do-usuário-detalhado)
9. [Fora de escopo — v1](#9-fora-de-escopo--v1)
10. [Dependências](#10-dependências)
11. [Riscos e mitigações](#11-riscos-e-mitigações)
12. [Próximos passos](#12-próximos-passos)

---

## 1. Resumo executivo

### Problema

O Méliuz coleta feedback de usuários principalmente por formulários de texto e avaliações com estrelas. Esses mecanismos têm limitações sérias: a taxa de resposta é baixa (tipicamente abaixo de 5%), o esforço para digitar uma resposta detalhada num celular é alto, e as respostas curtas ("ótimo", "ruim") raramente revelam o *porquê* por trás da experiência.

O resultado é que o time de produto toma decisões com dados racionalizados e incompletos — e os problemas reais que os usuários encontram ficam invisíveis até virarem reclamações públicas ou churn.

### Solução

Uma funcionalidade nativa no app Méliuz que permite ao usuário **gravar um áudio de até 1 minuto** para contar sua experiência após interações importantes (como resgatar cashback, usar o cartão ou concluir uma compra).

O áudio é transcrito automaticamente com inteligência artificial, o texto fica disponível para análise pelo time de produto, e o usuário tem uma experiência simples, rápida e natural — falar é mais fácil do que digitar.

### Impacto esperado

- **Mais volume:** a barreira de dar feedback cai significativamente com a voz
- **Mais qualidade:** áudios livres revelam contexto, emoção e detalhes que campos de texto não capturam
- **Mais velocidade de insight:** a transcrição automática e a análise de sentimento permitem processar centenas de feedbacks sem esforço humano

---

## 2. Objetivos e métricas de sucesso

### Objetivo principal

Aumentar a quantidade e qualidade dos feedbacks coletados no app Méliuz, de forma que o time de produto consiga identificar problemas e oportunidades de melhoria com mais rapidez.

### KPIs de adoção

| Métrica | Linha de base atual | Meta após 90 dias |
|---------|--------------------|--------------------|
| Taxa de resposta ao convite de feedback | ~5% (formulário texto) | ≥ 20% |
| Feedbacks coletados por semana | — | ≥ 500 |
| Taxa de conclusão do fluxo (iniciou → enviou) | — | ≥ 70% |
| Duração média do áudio | — | ≥ 25 segundos |

### KPIs de qualidade do dado

| Métrica | Meta |
|---------|------|
| Acurácia da transcrição em pt-BR | ≥ 90% (avaliação manual em amostra) |
| Taxa de feedbacks com sentimento identificável | ≥ 80% |
| Tempo médio até o insight estar disponível para o PM | ≤ 2 minutos após envio |

### KPIs de experiência

| Métrica | Meta |
|---------|------|
| NPS da funcionalidade de feedback | ≥ 40 |
| Taxa de reclamações sobre privacidade | < 0,1% dos usuários |
| Crashes ou erros na gravação | < 1% das sessões |

---

## 3. Contexto — por que áudio?

### O problema com texto

Digitar num celular tem fricção. A maioria dos usuários abandona formulários longos, e os que respondem tendem a escrever o mínimo possível. Isso cria um viés de seleção: apenas usuários muito satisfeitos ou muito insatisfeitos respondem, e ambos tendem a exagerar.

### O que muda com o áudio

**1. Barreira menor = mais volume**
Falar é de 3 a 5 vezes mais rápido do que digitar no celular. Um usuário que não escreveria nada pode facilmente falar 30 segundos sobre sua experiência.

**2. Contexto rico = dado melhor**
No áudio, os usuários narram situações completas: "Eu tentei resgatar meu cashback mas o botão sumiu, aí fui no suporte, aí desisti..." — esse tipo de caminho nunca aparece num formulário de 1 a 5 estrelas.

**3. Emoção detectável**
A prosódia (tom, ritmo, pausas) e as palavras escolhidas livremente revelam frustração ou satisfação de forma muito mais fiel do que uma nota numérica.

**4. Velocidade de análise com IA**
A transcrição automática via Whisper (OpenAI) transforma áudio em texto em segundos. A análise de sentimento e categorização automática permite que o time de produto consuma insights sem ouvir cada áudio manualmente.

### Benchmark de mercado

Empresas como Spotify, Nubank e iFood já usam pesquisa qualitativa via áudio e vídeo em contextos de pesquisa. A proposta do Méliuz é trazer esse nível de qualidade diretamente para dentro do fluxo do produto, de forma assíncrona e em escala.

---

## 4. Personas

### Persona 1 — Rafael, 34 anos · Usuário ativo de cashback

**Perfil:** Trabalha como autônomo, usa o Méliuz 3x por semana para compras online, especialmente em eletrônicos. Tem paciência limitada para formulários.

**Comportamento atual:** Raramente responde pesquisas. Quando tem um problema, desabafa nas redes sociais ou no Reclame Aqui.

**Com o feedback por áudio:** Se a experiência foi marcante (boa ou ruim), ele vai falar. É rápido e natural para ele — como um voice message no WhatsApp.

**Frase representativa:** *"Se eu pudesse mandar um áudio rápido explicando o problema, eu mandaria. Ficar digitando num telefone é chato demais."*

---

### Persona 2 — Carla, 52 anos · Usuária do cartão Méliuz

**Perfil:** Professora aposentada, usa o app principalmente para acompanhar o saldo do cashback e pagar contas com o cartão. Não é muito técnica.

**Comportamento atual:** Quando tem dúvida ou problema, liga para o atendimento. Já tentou preencher um formulário de feedback, mas desistiu no meio.

**Com o feedback por áudio:** O botão de microfone é familiar (ela já usa o áudio do WhatsApp). A tela simples com "Gravar áudio" reduz a insegurança de não saber o que escrever.

**Frase representativa:** *"Eu sei falar o que aconteceu, só não sei escrever de um jeito organizado."*

---

### Persona 3 — Lucas, 26 anos · Heavy user do app

**Perfil:** Desenvolvedor, usa o Méliuz para acumular cashback em todas as compras e acompanha novidades do app de perto. Já deu feedback por texto outras vezes.

**Comportamento atual:** Responde pesquisas quando são rápidas. Tem opiniões bem formadas sobre a UX do app.

**Com o feedback por áudio:** Prefere detalhar problemas específicos de UX que seriam longos demais para digitar. Aprecia que o texto transcrito fica disponível para ele revisar antes de enviar.

**Frase representativa:** *"Tenho muito a falar mas digitar no celular é lento. Se puder falar e corrigir o texto antes de enviar, uso sempre."*

---

## 5. Casos de uso principais

### UC-01 · Feedback pós-resgate de cashback
**Trigger:** Usuário conclui o resgate de cashback.
**Contexto:** `flowId: 'cashback_resgate'`
**Por que é importante:** É o momento de maior valor percebido — e também onde mais ocorrem frustrações com demora no crédito.

---

### UC-02 · Feedback pós-compra com cashback
**Trigger:** Usuário recebe confirmação de cashback de uma compra.
**Contexto:** `flowId: 'cashback_confirmado'`
**Por que é importante:** Usuário está engajado e acabou de viver a proposta de valor central do app.

---

### UC-03 · Feedback sobre o cartão Méliuz
**Trigger:** Após uso do cartão (fatura, pagamento, aprovação).
**Contexto:** `flowId: 'cartao_meliuz'`
**Por que é importante:** O cartão é produto de alta receita e retenção — entender atrito é crítico.

---

### UC-04 · Feedback espontâneo (banner na home)
**Trigger:** Banner ou quick action na home, disponível a qualquer momento.
**Contexto:** `flowId: 'espontaneo_home'`
**Por que é importante:** Captura feedbacks não correlacionados a uma ação específica — reclamações gerais, sugestões, elogios.

---

### UC-05 · Feedback sobre onboarding
**Trigger:** Após o usuário completar o cadastro ou o primeiro cashback.
**Contexto:** `flowId: 'onboarding_concluido'`
**Por que é importante:** Identifica barreiras de ativação para novos usuários.

---

## 6. Requisitos funcionais — v1

### RF-01 · Gravação de áudio
- O usuário deve conseguir iniciar, pausar, retomar e finalizar uma gravação de áudio
- Duração máxima: **60 segundos**
- Duração mínima: **3 segundos** (gravações menores são rejeitadas com feedback visual)
- O app deve exibir um timer em tempo real mostrando o tempo decorrido
- O app deve exibir uma animação de waveform durante a gravação
- Ao atingir 60 segundos, a gravação deve ser encerrada automaticamente

### RF-02 · Transcrição automática
- Após finalizar a gravação, o áudio deve ser transcrito automaticamente
- O usuário deve ver uma tela de carregamento com feedback visual enquanto aguarda
- A transcrição deve ser exibida em texto para revisão antes do envio
- Idioma padrão: **português brasileiro**

### RF-03 · Revisão e confirmação
- O usuário deve poder ler a transcrição antes de enviar
- O usuário deve ter a opção de **regravar** (descarta a gravação atual e volta ao início)
- O usuário deve ter a opção de **confirmar e enviar**
- Se a transcrição falhar, o usuário deve poder enviar **somente o áudio** como fallback

### RF-04 · Permissão de microfone
- O app deve solicitar permissão de microfone antes da primeira gravação
- Se a permissão for negada, o app deve exibir instrução clara e link direto para as configurações do celular
- O app não deve gravar áudio sem permissão explícita

### RF-05 · Consentimento LGPD
- Na primeira vez que o usuário abre o modal, deve ser exibida uma tela de consentimento explicando o uso dos dados
- O usuário deve aceitar explicitamente antes de poder gravar
- O aceite deve ser registrado com data, hora e versão do termo
- O usuário deve ter acesso à política de privacidade completa a partir desta tela

### RF-06 · Confirmação de envio
- Após o envio bem-sucedido, o usuário deve ver uma tela de confirmação ("Obrigado!")
- O modal deve fechar automaticamente ou exibir botão de fechar

### RF-07 · Tratamento de erros
- Erro na transcrição → oferecer envio sem transcrição
- Erro no envio → exibir mensagem clara e botão "Tentar novamente"
- Gravação muito curta → alerta e opção de regravar
- Sem internet → o erro deve ser comunicado com linguagem simples (sem termos técnicos)

---

## 7. Requisitos não-funcionais

### Performance
- O app não deve travar ou apresentar lentidão durante a gravação
- A transcrição deve retornar em **menos de 10 segundos** para áudios de até 1 minuto
- O envio do áudio deve acontecer em **menos de 5 segundos** em conexão 4G

### Compatibilidade
- iOS 14+ e Android 10+
- Deve funcionar em dispositivos com pouco espaço de armazenamento (arquivo M4A de 60s ≈ 1 MB)
- Deve funcionar em redes lentas (3G) com retry automático

### Privacidade e LGPD

#### Consentimento
- O consentimento deve ser **granular e específico** para esta funcionalidade (não basta o consentimento geral do app)
- O aceite deve ser **livre, informado e inequívoco**, conforme Art. 8º da LGPD
- O usuário deve poder **revogar o consentimento** nas configurações do app

#### Dados coletados e finalidade
| Dado | Finalidade | Base legal |
|------|-----------|-----------|
| Arquivo de áudio | Transcrição e análise de qualidade | Consentimento |
| Texto transcrito | Análise de produto e melhoria do app | Consentimento |
| ID do usuário | Correlação entre feedbacks do mesmo usuário | Legítimo interesse |
| Contexto do fluxo | Associar feedback ao momento da experiência | Legítimo interesse |
| Data e hora | Análise temporal de tendências | Legítimo interesse |

#### Retenção
- Arquivos de áudio: **retidos por 12 meses**, depois deletados automaticamente
- Texto transcrito: **retidos por 24 meses**
- O usuário pode solicitar exclusão a qualquer momento via canal de atendimento (Art. 18, LGPD)

#### Acesso e segurança
- Os dados devem ser acessíveis apenas a colaboradores com necessidade justificada (princípio do menor privilégio)
- Os arquivos de áudio devem ser armazenados em bucket com criptografia em repouso (ex: S3 + SSE)
- O tráfego entre o app e o backend deve usar **HTTPS obrigatório**
- A chave da API do Whisper (OpenAI) nunca deve estar no código do app — deve ficar no backend

### Acessibilidade
- Todos os botões devem ter `accessibilityLabel` descritivos
- O fluxo deve funcionar com VoiceOver (iOS) e TalkBack (Android)
- O contraste de cores deve seguir WCAG 2.1 AA

---

## 8. Fluxo do usuário detalhado

```
┌─────────────────────────────────────────────────────────────┐
│  TRIGGER                                                     │
│  Usuário conclui ação importante (resgate, compra, etc.)    │
│  OU toca no banner/quick action da home                     │
└───────────────────────────┬─────────────────────────────────┘
                            │
                            ▼
┌─────────────────────────────────────────────────────────────┐
│  PRIMEIRO USO: Tela de Consentimento LGPD                   │
│  "Antes de continuar..."                                    │
│  [Entendi e aceito]  [Não quero participar]                 │
└───────┬─────────────────────────────────────────────────────┘
        │ Aceita              │ Recusa
        │                     ▼
        │              Modal fecha. Sem dados coletados.
        ▼
┌─────────────────────────────────────────────────────────────┐
│  TELA INICIAL                                               │
│  "Envie seu feedback"                                       │
│  "Conte sua experiência em até 1 minuto"                    │
│  [🎙️ Gravar áudio]  [Agora não]                            │
└───────┬─────────────────────────────────────────────────────┘
        │ Toca em "Gravar"
        ▼
┌─────────────────────────────────────────────────────────────┐
│  PERMISSÃO DE MICROFONE (somente na primeira vez)           │
│  Dialog nativo do iOS/Android                               │
└───────┬──────────────────────────┬──────────────────────────┘
        │ Permitiu                  │ Negou
        │                           ▼
        │              ┌────────────────────────────┐
        │              │ Tela: "Precisamos do mic." │
        │              │ [Abrir configurações]      │
        │              └────────────────────────────┘
        ▼
┌─────────────────────────────────────────────────────────────┐
│  GRAVANDO                                                   │
│  • Indicador piscando vermelho                              │
│  • Waveform animado em tempo real                           │
│  • Timer: 0:07 / 1:00                                       │
│  [⏸️ Pausar]  [Enviar ✈️]  [Recomeçar]                     │
└───────┬─────────────────────────────────────────────────────┘
        │ Toca em "Enviar" (ou chega em 1:00)
        ▼
┌─────────────────────────────────────────────────────────────┐
│  TRANSCREVENDO...                                           │
│  Spinner + "Convertendo seu áudio em texto"                 │
│  (Duração típica: 2–4 segundos)                             │
└───────┬──────────────────────────┬──────────────────────────┘
        │ Sucesso                   │ Falha
        ▼                           ▼
┌───────────────────┐   ┌──────────────────────────────────┐
│  REVISÃO          │   │  "Texto não disponível"          │
│  Transcrição em   │   │  [Enviar só o áudio]             │
│  caixa de texto   │   │  [Regravar]                      │
│  [🔄]  [Confirmar]│   └──────────────────────────────────┘
│  [Regravar]       │
└───────┬───────────┘
        │ Confirma
        ▼
┌─────────────────────────────────────────────────────────────┐
│  ENVIANDO...                                                │
│  Spinner + "Estamos processando seu feedback"               │
└───────┬──────────────────────────┬──────────────────────────┘
        │ Sucesso                   │ Falha
        ▼                           ▼
┌────────────────────┐   ┌──────────────────────────────────┐
│  OBRIGADO! ✓       │   │  "Erro ao enviar"                │
│  "Seu feedback foi │   │  Mensagem de erro                │
│  enviado com       │   │  [Tentar novamente]              │
│  sucesso."         │   │  [Cancelar]                      │
│  [Fechar]          │   └──────────────────────────────────┘
└────────────────────┘
```

---

## 9. Fora de escopo — v1

Os itens abaixo foram conscientemente deixados para versões futuras para manter o escopo gerenciável:

| Item | Justificativa |
|------|--------------|
| Edição manual da transcrição pelo usuário | Aumenta complexidade e tempo de desenvolvimento. Usuário já pode regravar. |
| Transcrição em outros idiomas além de pt-BR | Baixa relevância para a base atual de usuários |
| Análise de sentimento automática com IA (no backend) | Pode ser adicionado ao backend sem impacto no app |
| Dashboard de análise para o time de produto | Fase seguinte após validar coleta |
| Notificação push convidando ao feedback | Requer orquestração separada (CRM/push) |
| Integração com ferramentas de análise (Amplitude, Mixpanel) | Simples de adicionar após validação da feature |
| Feedback por vídeo | Fora do escopo de MVP |
| Opção de ouvir o próprio áudio antes de enviar | Pode ser adicionado na v1.1 se houver demanda |

---

## 10. Dependências

### Times internos

| Time | Dependência | O que precisamos |
|------|-------------|-----------------|
| **Engenharia Mobile** | Implementação dos componentes RN | Integração do código entregue neste PRD |
| **Engenharia Backend** | Criação dos endpoints `/api/transcribe` e `/api/feedback` (v2) | Documentação técnica (Entregável 3) |
| **Jurídico / DPO** | Aprovação do texto de consentimento LGPD | Revisão e aprovação antes do lançamento |
| **Design** | Alinhamento de tokens e componentes do Design System | Revisão dos componentes gerados |
| **CRM / Growth** | Definição dos triggers de exibição do modal | Quando e para quem exibir |
| **Data / Analytics** | Definição do schema de dados e dashboard | Após aprovação do backend |

### Sistemas e APIs externas

| Sistema | Uso | Responsável |
|---------|-----|------------|
| **OpenAI Whisper API** | Transcrição de áudio em pt-BR | Backend |
| **Armazenamento de arquivos** (S3 ou equivalente) | Guardar os arquivos de áudio | Infraestrutura |
| **expo-av** | Gravação de áudio no app | Mobile |

---

## 11. Riscos e mitigações

| # | Risco | Probabilidade | Impacto | Mitigação |
|---|-------|--------------|---------|-----------|
| 1 | **Taxa de adoção baixa** — usuários não querem gravar a voz | Média | Alto | Teste A/B do copy do convite. Tornar o gesto familiar ("como um áudio do WhatsApp") |
| 2 | **Qualidade da transcrição abaixo do esperado** | Baixa | Alto | Teste com amostra de usuários reais antes do lançamento. Avaliar manualmente 100 transcrições. |
| 3 | **Resistência à coleta de áudio por privacidade** | Média | Alto | Consentimento claro e específico. Política de exclusão de dados acessível. Comunicação transparente. |
| 4 | **Custo da API do Whisper acima do esperado** | Baixa | Médio | Monitorar custo por feedback. A ~R$ 0,03/feedback, 10.000 feedbacks/mês = ~R$ 300/mês. Aceitável. |
| 5 | **Bugs na gravação em dispositivos Android antigos** | Média | Médio | Testes em dispositivos Android 10+ variados. Foco especial em Xiaomi e Samsung (maiores bases no Brasil). |
| 6 | **Exposição de dados de usuários** | Baixa | Muito alto | HTTPS obrigatório. Chave OpenAI apenas no backend. Controle de acesso aos dados. Auditoria antes do lançamento. |
| 7 | **Feature não usada por desconhecimento** | Alta | Médio | Entry points visíveis: quick action na home + banner contextual pós-ação + campanha de comunicação no lançamento. |

---

## 12. Próximos passos

### Fase 1 — Pré-lançamento (Semanas 1–4)

| Tarefa | Responsável sugerido | Prazo |
|--------|---------------------|-------|
| Revisão jurídica do texto de consentimento LGPD | Jurídico + DPO | Semana 1 |
| Aprovação dos endpoints de backend pelo time de engenharia | Tech Lead Backend | Semana 1 |
| Implementação dos componentes RN no app | Engenharia Mobile | Semanas 1–3 |
| Criação dos endpoints de backend | Engenharia Backend | Semanas 1–3 |
| Testes internos (dogfooding) com time de produto | PM + Design | Semana 3 |
| Testes em dispositivos Android e iOS variados | QA | Semana 3–4 |
| Revisão de acessibilidade (VoiceOver / TalkBack) | QA + Design | Semana 4 |

### Fase 2 — Beta fechado (Semanas 5–6)

| Tarefa | Responsável sugerido | Prazo |
|--------|---------------------|-------|
| Lançamento para 5% da base (feature flag) | Engenharia + Growth | Semana 5 |
| Monitoramento de métricas de adoção e erros | PM + Analytics | Semana 5–6 |
| Avaliação manual de amostra de transcrições (100 áudios) | PM + Design | Semana 6 |
| Coleta de NPS da funcionalidade | CRM | Semana 6 |

### Fase 3 — Rollout geral (Semana 7+)

| Tarefa | Responsável sugerido | Prazo |
|--------|---------------------|-------|
| Análise dos resultados do beta e ajustes | PM + Engenharia | Semana 7 |
| Rollout para 100% da base | Engenharia | Semana 8 |
| Comunicação de lançamento (in-app + e-mail) | CRM + Marketing | Semana 8 |
| Configuração do dashboard de análise de feedbacks | Data + PM | Semana 9 |
| Retrospectiva e planejamento da v1.1 | Time de Produto | Semana 10 |

---

*Documento elaborado pelo time de Design de Produto do Méliuz. Dúvidas e contribuições devem ser encaminhadas ao PM responsável pela feature.*
