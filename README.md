# ClassNET

Rede social educativa gamificada para iniciantes aprenderem inglês, em pt-PT.
Versão actual: **v1 local / PWA** (sem servidor; todos os dados ficam no dispositivo).

**Publicado em:** https://kilson1-t.github.io/ClassNET/ · repositório: https://github.com/kilson1-t/ClassNET

## Como abrir

- **Mais rápido:** abrir `index.html` com duplo clique no browser.
- **Recomendado:** VS Code + extensão **Live Server** → botão *Go Live* → abrir no telemóvel na mesma rede.
- **Android / PWA:** abrir https://kilson1-t.github.io/ClassNET/ no Chrome → **Instalar aplicação**. O `manifest.json` e o `sw.js` já estão prontos (o service worker só regista em HTTPS ou `localhost`); o Netlify Drop fica como plano B.

## Estrutura

```
index.html              Estrutura da app (cabeçalho, main, nav, sheet, toast)
manifest.json           Manifesto PWA
sw.js                   Service worker (cache offline)
css/styles.css          Temas claro/escuro e layout mobile-first
js/content.js           Conteúdo compilado (gerado — não editar à mão)
js/audio-map.js         Mapa frase → MP3 (gerado — não editar à mão)
js/state.js             Estado, localStorage (chave "classnet"), XP, streak, níveis, conquistas
js/cat-ai.js            Gatinho IA (Mimi): respostas locais em inglês para iniciantes
js/views.js             Vistas das 5 abas e componentes
js/app.js               Acções, navegação, áudio, registo do service worker
data/phrases.json       Frases do dia
data/topics.json        Tópicos e pares EN/PT
data/challenges.json    Desafios de escolha múltipla
data/stories.json       Histórias da barra superior
audio/                  73 ficheiros MP3 pré-gravados (frases, expressões, desafios, histórias)
fonts/                  WOFF2 locais (Bricolage Grotesque + Figtree)
netlify.toml            Configuração de publicação, funções e cache
netlify/functions/mimi.js Função de IA real (requer MIMI_API_KEY)
icons/                  Ícones 192 e 512 px
scripts/build-data.ps1  Regera js/content.js a partir de data/*.json
scripts/build-audio.ps1 Regera os MP3 e js/audio-map.js a partir de data/*.json
PLANO_CLASSNET.md       Checklist completo do projecto
```

## Editar conteúdo

1. Alterar os ficheiros em `data/`.
2. Executar:
   ```powershell
   powershell -ExecutionPolicy Bypass -File scripts/build-data.ps1
   ```
3. Se adicionaste frases novas em inglês, executar também (requer internet na geração):
   ```powershell
   powershell -ExecutionPolicy Bypass -File scripts/build-audio.ps1
   ```
4. Recarregar a página.

## Funcionalidades implementadas

- 5 abas: Início, Explorar, Criar, Desafios, Perfil.
- Frase do dia rotativa (30 frases), **áudio MP3 pré-gravado** para as 73 frases fixas com `speechSynthesis` como fallback (velocidade ajustável), gosto, guardar, copiar e comentários.
- Barra de histórias com conteúdo real e painel de visualização.
- Feed com publicações próprias, gostos, favoritos e comentários **por publicação**.
- 6 temas com 36 expressões e pesquisa/filtros em Explorar.
- 28 desafios A1/A2 com dicas, XP uma única vez por desafio e modo revisão.
- Revisão espaçada simples das frases guardadas (caixas de 1 a 30 dias).
- XP, níveis, 9 conquistas, meta diária, calendário de 14 dias e streak com data local.
- Visual branco inspirado no Duolingo: barra de navegação flutuante e translúcida, botões 3D, cartões de boas-vindas.
- Caminho de aprendizagem com 6 unidades desbloqueáveis e mini-lições interativas de **5 formatos**: ouvir e escolher tradução, traduzir para inglês, ditado (escrever o que o gatinho diz), preencher lacuna e ordenar palavras.
- Corações (5, recuperam 1 a cada 30 min ou por 20 XP), missões diárias (+15 XP cada) e ligas semanais Bronze/Prata/Ouro.
- **Gatinho da teacher.ana**: fala a frase do dia e das mini-lições em inglês; o participante repete pelo microfone (`SpeechRecognition`, com alternativa manual) e ganha +20 XP.
- **Mimi, Gatinho IA**: conversa em inglês (A1–A2) com tradução e dicas em pt-PT, voz seleccionada entre as melhores do dispositivo, microfone, sugestões e histórico guardado. Modo **local** por defeito (offline) e modo **IA real** opcional via `netlify/functions/mimi.js`, com fallback automático para o modo local.
- Tema automático/claro/escuro (branco por defeito), Mensagens e Atividade locais, exportação e reposição de dados.
- Compatibilidade com o estado do protótipo anterior (`classnet` em `localStorage` é migrado automaticamente).

## Regras de XP

| Acção | XP | Limite |
|---|---|---|
| Ouvir frase / história | 10 | 1× por frase por dia |
| Comentar | 10 | 1× por publicação por dia |
| Guardar / publicar frase nova | 10 | 1× por frase por dia |
| Rever palavra | 5 | 1× por palavra por dia |
| Gostar | 5 | 1× por publicação |
| Acertar desafio | 20 | 1× por desafio |
| Ver história | 5 | 1× por história por dia |
| Acertar passo de mini-lição | 10 | 1× por passo |
| Repetir frase do gatinho / conversar com a Mimi | 20 / 10 | 1× por frase/dia · 1× por mensagem |
| Concluir missão diária | 15 | 1× por missão por dia |

## Testes automatizados

Com **Node.js LTS** instalado:
```powershell
npm install
npm test
```
Usa `playwright-core` com o Edge/Chrome já presente no computador (não descarrega browsers). Para testar o site publicado:
```powershell
$env:CLASSNET_URL='https://kilson1-t.github.io/ClassNET/'; npm test
```

## Activar a Mimi com IA real (opcional)

1. Ligar o repositório `kilson1-t/ClassNET` ao Netlify (sem comando de build; pasta publicada `.`).
2. Em *Site configuration → Environment variables*, definir `MIMI_API_KEY` (ou `OPENAI_API_KEY`); opcionalmente `MIMI_MODEL` (por defeito `gpt-4o-mini`) e `MIMI_API_BASE` para outro provedor compatível com OpenAI.
3. No ClassNET → **Perfil → Preferências → Mimi**, escolher **IA real (Netlify)**.
4. Sem chave ou sem ligação, a app continua a funcionar em modo local sem erros.

## Próximos passos

Ver `PLANO_CLASSNET.md` — Fase 5 (testar instalação/offline no Chrome Android), Fase 6 (testes Playwright), Fase 7 (Supabase + contas e sincronização) e Fase 10 (Capacitor/APK).
