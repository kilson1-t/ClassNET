# ClassNET — Plano de Execução (Checklist Completo)

> Objectivo: passar do protótipo `ClassNET.html` a uma app educativa gamificada, instalável no telemóvel, com feed social real.
> Ordem de execução: Fase 0 → 11. Não avançar de fase sem fechar a anterior.
>
> **Localização actual do projecto:** `C:\Users\kilso\Desktop\ClasseNET`
>
> **Decisões tomadas ao iniciar:** v1 local/PWA (sem servidor ainda) · uso pessoal/teste · voz do sistema com suporte preparado para MP3 · identidade ClassNET mantida.
>
> **Estado actual (26/12/2026):** repositório `https://github.com/kilson1-t/ClassNET` criado e com GitHub Pages activo em `https://kilson1-t.github.io/ClassNET/`. Além do plano original, foram acrescentados: visual branco estilo Duolingo, barra flutuante translúcida, mini-lições por unidades, corações, missões diárias, ligas semanais, gatinho falante com repetição por microfone e Gatinho IA «Mimi».

## Fase 0 — Alinhamento e decisões (antes de tocar no código)
- [ ] Alinhar os dois documentos: decidir quais funcionalidades do `Briefing do Projeto` entram na v1 (o `Prompt Completo` descreve o protótipo actual).
- [ ] Fixar idioma único em toda a interface: **pt-PT** (sem misturar pt-BR).
- [ ] Definir público-alvo e faixa etária (define moderação, privacidade e LGPD).
- [ ] Confirmar plataforma inicial: **Web/PWA primeiro → Android depois**.
- [ ] Confirmar stack: **JS/ES6+ → TypeScript + React + Capacitor**; backend **Supabase** (ou Firebase).
- [ ] Definir critérios de aceitação do MVP (5 abas sem erros, dados persistem, foco por teclado, feedback claro).
- [x] Criar repositório Git no GitHub (`kilson1-t/ClassNET`, branch `main`).

## Fase 1 — Organizar o projecto no workspace
- [x] Copiar/migrar `C:\Users\kilso\Downloads\ClassNET.html` para a pasta do projecto (actual: `C:\Users\kilso\Desktop\ClasseNET`).
- [x] Separar o ficheiro único em: `index.html`, `css/styles.css`, `js/state.js`, `js/views.js`, `js/app.js`, `data/*.json`.
- [x] Criar `README.md` com instruções de execução e estrutura de pastas.
- [x] Instalar **Git** (portátil) e **GitHub CLI** na conta de utilizador.
- [ ] Instalar **Node.js LTS** e extensão **Live Server** no VS Code.
- [x] Validar abertura no browser e em emulação móvel (375 × 812 px).

## Fase 2 — Consolidar e corrigir o protótipo
- [x] Tornar `liked` e `comments` por publicação (actualmente são globais).
- [x] Remover ou implementar `s.done` (declarado mas sem uso).
- [x] Mover atribuição de XP do áudio de `u.onstart` para `u.onend` (só pontuar se a voz reproduzir).
- [x] Usar data **local** (não UTC) no cálculo de `streak` e `lastPracticeDay`.
- [x] Manter `try/catch` em `localStorage`, `speechSynthesis` e `navigator.clipboard`.
- [x] Verificar as 5 abas, `aria-label`, `aria-current`, `role="status"` e `:focus-visible`.
- [x] Testar persistência dos dados após recarregar a página (F5).

## Fase 3 — Conteúdo didáctico separado do código
- [x] Criar `data/phrases.json`: frases do dia (mín. 30), tradução, contexto, nível, ficheiro de áudio.
- [x] Criar `data/topics.json`: expandir Saudações, Cortesia, Dia a dia + Números, Comida, Viagem, Tempo, Casa, Trabalho.
- [x] Criar `data/challenges.json`: mín. 25 desafios A1/A2, 3–4 opções, dica educativa por erro.
- [x] Criar `data/stories.json`: conteúdo real por história (frase, tradução, áudio), não só `toast`.
- [x] Revisão linguística do inglês e do pt-PT.
- [x] Seleccionar frase do dia por dia do ano e rotacionar desafios sem repetir.
- [x] Implementar revisão espaçada simples das palavras/frases guardadas.

## Fase 4 — Completar as funcionalidades do MVP
- [x] "Criar": guardar frase + tradução + tópico e publicá-la no feed como post do utilizador.
- [x] Feed: suportar vários posts com gosto e comentários independentes por post.
- [x] Histórias com conteúdo navegável (não apenas mensagens temporárias).
- [x] Níveis por XP, conquistas/insígnias, meta diária e calendário de streak.
- [x] Mensagens e Atividade com conteúdo local real (antes de existir servidor).
- [x] Alternância manual de tema claro/escuro guardada em `localStorage` (mantendo o automático).
- [x] Áudio: 73 MP3 pré-gerados como fonte principal (`scripts/build-audio.ps1`, `js/audio-map.js`, `audio/`), `speechSynthesis` como fallback para texto dinâmico, gatinho animado e velocidade ajustável.

## Fase 5 — PWA (instalável e offline)
- [x] Criar `manifest.json` (nome, cores, `display: standalone`, `start_url`, ícones 192 e 512 px).
- [x] Criar logótipo e gerar os ícones PNG.
- [x] Criar `sw.js` com cache da app, do conteúdo e dos recursos estáticos.
- [x] Registar o service worker (em HTTPS/localhost) e oferecer botão/aviso "Instalar aplicação".
- [x] Garantir HTTPS (obrigatório para service worker e clipboard).
- [x] Publicar em **GitHub Pages** (`https://kilson1-t.github.io/ClassNET/`); Netlify Drop fica como plano B.
- [ ] Testar instalação no Chrome Android e funcionamento offline no telefone *(critérios validados no browser: HTTPS, manifesto, `beforeinstallprompt` e 85 recursos em cache, incluindo 73 MP3)*.

## Fase 6 — Qualidade e testes
- [x] Checklist funcional: 5 abas sem erros, dados sobrevivem a reload, foco por teclado, toasts claros.
- [ ] Testar em 3 tamanhos de ecrã e nos temas claro/escuro.
- [ ] Testar falhas controladas: sem voz TTS, sem permissão de clipboard, sem rede.
- [x] Testes automatizados (Playwright/Edge) em `tests/smoke.mjs`: 5 abas, tema, áudio, Mimi, XP, desafio, mini-lição, persistência e consola (`npm test`).
- [x] Passar Lighthouse (Performance, Acessibilidade, Boas Práticas e SEO ≥ 90); fontes locais, contraste WCAG AA e scripts `defer`.

## Fase 7 — Backend, contas e sincronização (v1 social)
- [ ] Criar projecto no **Supabase** (ou Firebase).
- [ ] Modelar tabelas: `users`, `posts`, `comments`, `likes`, `user_words`, `progress`, `follows`, `notifications`.
- [ ] Implementar autenticação (Google e/ou email magic link).
- [ ] Migrar o estado de `localStorage` para o servidor, com merge e fallback offline.
- [ ] Configurar regras de segurança (RLS) por utilizador.
- [ ] Feed real da comunidade e sistema de seguir utilizadores.
- [ ] Gostos, comentários e notificações persistidos em base de dados.
- [ ] Notificações push / lembrete diário de prática.
- [ ] Moderação: denúncia, bloqueio, filtro de conteúdo e registo de acções.

## Fase 8 — Gamificação social e descoberta
- [x] Ligas semanais locais (Bronze/Prata/Ouro); ranking entre utilizadores fica para Fase 7.
- [x] Missões diárias locais (+15 XP cada) e desafio do dia.
- [ ] Perfil completo: nível, metas, posts, salvados, curtidos, estatísticas por tema.
- [ ] Pesquisa e filtros em Explorar (Vocabulário, Gramática, Conversação, Pronúncia, Desafios).
- [ ] Comunidades para seguir e secção "Em alta".

## Fase 9 — Funcionalidades avançadas (v2, opcionais)
- [x] Prática de fala local (repetição da frase do gatinho + conversa com a Mimi, `SpeechRecognition` en-US); feedback de pronúncia detalhado pendente.
- [x] Novos formatos de exercício nas mini-lições: ditado, preencher lacuna e ordenar palavras (junto com listening e tradução).
- [x] Tutor IA «Mimi» local (regras + dicas em pt-PT) e modo opcional com modelo real via `netlify/functions/mimi.js` com fallback automático; limite de uso e moderação pendentes.
- [ ] Sincronização diferida (offline-first) robusta.

## Fase 10 — Empacotamento Android (APK)
- [ ] Instalar **Android Studio**, SDK Android e **Node.js LTS**.
- [ ] `npm install @capacitor/core @capacitor/cli`
- [ ] `npx cap init ClassNET com.classnet.app` e `npx cap add android`
- [ ] Configurar ícone, splash screen, package ID e permissões.
- [ ] `npx cap sync` e testar em emulador e dispositivo real.
- [ ] Ajustar safe-area, teclado virtual, reprodução de áudio e notificações na WebView.
- [ ] Gerar APK assinado de release e validar num telemóvel físico.
- [ ] (Opcional) Publicar na Google Play: política de privacidade, classificação etária, capturas de ecrã.

## Fase 11 — Lançamento e manutenção
- [ ] Escrever Política de Privacidade e Termos de Uso (LGPD/GDPR).
- [ ] Recolher feedback dos primeiros utilizadores e telemetria básica (sem dados sensíveis).
- [ ] Definir calendário editorial de novas frases, temas e desafios.
- [ ] Estabelecer rotina de backups da base de dados e versionamento de releases.

---

## Decisões a confirmar antes da Fase 1
1. **Âmbito da v1:** manter tudo local (PWA) ou já incluir contas/comunidade?
2. **Público:** uso pessoal/teste, ou público geral com menores (obriga moderação mais forte)?
3. **Áudio:** aceitar VOZ do sistema (`speechSynthesis`) na v1, ou investir já em MP3 pré-gerados?
4. **Identidade:** manter o nome `ClassNET`, cores roxo/índigo e as fontes Bricolage Grotesque + Figtree?
