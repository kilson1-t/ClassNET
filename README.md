# ClassNET

Rede social educativa gamificada para iniciantes aprenderem inglês, em pt-PT.
Versão actual: **v1 local / PWA** (sem servidor; todos os dados ficam no dispositivo).

## Como abrir

- **Mais rápido:** abrir `index.html` com duplo clique no browser.
- **Recomendado:** VS Code + extensão **Live Server** → botão *Go Live* → abrir no telemóvel na mesma rede.
- Para instalar no Android: publicar esta pasta no **Netlify Drop** (ou GitHub Pages / Vercel) e abrir o URL no Chrome → **Instalar aplicação**. O `manifest.json` e o `sw.js` já estão prontos (o service worker só regista em HTTPS ou `localhost`).

## Estrutura

```
index.html              Estrutura da app (cabeçalho, main, nav, sheet, toast)
manifest.json           Manifesto PWA
sw.js                   Service worker (cache offline)
css/styles.css          Temas claro/escuro e layout mobile-first
js/content.js           Conteúdo compilado (gerado — não editar à mão)
js/state.js             Estado, localStorage (chave "classnet"), XP, streak, níveis, conquistas
js/views.js             Vistas das 5 abas e componentes
js/app.js               Acções, navegação, áudio, registo do service worker
data/phrases.json       Frases do dia
data/topics.json        Tópicos e pares EN/PT
data/challenges.json    Desafios de escolha múltipla
data/stories.json       Histórias da barra superior
icons/                  Ícones 192 e 512 px
scripts/build-data.ps1  Regera js/content.js a partir de data/*.json
PLANO_CLASSNET.md       Checklist completo do projecto
```

## Editar conteúdo

1. Alterar os ficheiros em `data/`.
2. Executar:
   ```powershell
   powershell -ExecutionPolicy Bypass -File scripts/build-data.ps1
   ```
3. Recarregar a página.

## Funcionalidades implementadas

- 5 abas: Início, Explorar, Criar, Desafios, Perfil.
- Frase do dia rotativa (30 frases), áudio por `speechSynthesis` (en-US, velocidade ajustável), gosto, guardar, copiar e comentários.
- Barra de histórias com conteúdo real e painel de visualização.
- Feed com publicações próprias, gostos, favoritos e comentários **por publicação**.
- 6 temas com 36 expressões e pesquisa/filtros em Explorar.
- 28 desafios A1/A2 com dicas, XP uma única vez por desafio e modo revisão.
- Revisão espaçada simples das frases guardadas (caixas de 1 a 30 dias).
- XP, níveis, 9 conquistas, meta diária, calendário de 14 dias e streak com data local.
- Tema automático/claro/escuro, Mensagens e Atividade locais, exportação e reposição de dados.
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

## Próximos passos

Ver `PLANO_CLASSNET.md` — Fase 5 (publicar e testar PWA no Android), Fase 6 (Lighthouse/Playwright), Fase 7 (Supabase + contas) e Fase 10 (Capacitor/APK).
