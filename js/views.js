/* ClassNET — componentes e vistas */
(function () {
  'use strict';
  const CN = window.CN;
  const D = CN.DATA;
  const el = (tag, text = '', cls = '', click) => {
    const e = document.createElement(tag);
    if (text !== '' && text !== null && text !== undefined) e.textContent = text;
    if (cls) e.className = cls;
    if (click) e.onclick = click;
    return e;
  };
  const box = (cls, ...kids) => { const d = el('div', '', cls); d.append(...kids.filter(Boolean)); return d; };
  const card = (...kids) => box('card', ...kids);
  const btn = (text, cls = '', click) => el('button', text, cls, click);
  const muted = text => el('p', text, 'mut');
  const label = text => el('span', text, 'label');

  function phraseOfDay() {
    if (!D.phrases.length) return null;
    return D.phrases[CN.dayOfYear() % D.phrases.length];
  }
  function topicList() { return Object.keys(D.topics || {}); }

  function form(inputs, submitLabel, onSubmit) {
    const f = el('form', '', 'col');
    f.style.display = 'flex';
    f.style.flexDirection = 'column';
    f.style.gap = '8px';
    const fields = inputs.map(spec => {
      const wrap = box('field');
      if (spec.label) wrap.append(el('label', spec.label));
      const inp = spec.options
        ? el('select', '', '', null)
        : el('input', '', '', null);
      if (spec.options) spec.options.forEach(o => {
        const opt = el('option', o);
        opt.value = o;
        inp.append(opt);
      });
      inp.placeholder = spec.placeholder || '';
      inp.setAttribute('aria-label', spec.label || spec.placeholder || 'Campo');
      if (spec.maxLength) inp.maxLength = spec.maxLength;
      if (spec.value) inp.value = spec.value;
      wrap.append(inp);
      return { spec, inp };
    });
    f.append(...fields.map(x => x.inp.parentElement));
    f.append(btn(submitLabel, 'pri', e => {
      e.preventDefault();
      const values = fields.map(x => x.inp.value.trim());
      if (values.some(v => !v)) return window.App.toast('Preenche todos os campos.');
      onSubmit(...values);
    }));
    return f;
  }

  function commentSection(postId) {
    const list = CN.state.comments[postId] || [];
    const wrap = box('', ...list.map(c => box('comment', c)));
    const input = el('input', '', '', null);
    input.placeholder = 'Comenta em inglês…';
    input.maxLength = 140;
    input.setAttribute('aria-label', 'Escrever comentário');
    const send = () => {
      const v = input.value.trim();
      if (!v) return;
      window.App.addComment(postId, v);
    };
    input.onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); send(); } };
    wrap.append(box('row', input, btn('Enviar', 'pri small', send)));
    return wrap;
  }

  function likeButton(postId, xp) {
    const liked = !!CN.state.likes[postId];
    return btn(liked ? '♥ Gostei' : '♡ Gosto', 'small', () => window.App.toggleLike(postId, xp));
  }
  function bookmarkButton(postId) {
    const saved = !!CN.state.bookmarks[postId];
    return btn(saved ? '★ Guardado' : '☆ Guardar', 'small', () => window.App.toggleBookmark(postId));
  }

  function postCard(post) {
    const c = card(
      box('row between',
        box('', el('strong', 'Tu · ' + post.day), post.topic ? el('span', post.topic, 'chip') : null),
        post.visibility === 'private' ? el('span', '🔒 Só eu', 'tiny mut') : null),
      el('p', post.en, 'big'),
      post.pt ? el('p', post.pt, 'mut') : null,
      box('row wrap',
        btn('🔊 Ouvir', 'small', () => window.App.speak(post.en, { id: 'post:' + post.id })),
        likeButton('post:' + post.id, 5),
        bookmarkButton('post:' + post.id),
        btn('➤ Copiar', 'small', () => window.App.copy(post.en)),
        btn('🗑', 'small', () => window.App.deletePost(post.id))),
      commentSection('post:' + post.id)
    );
    return c;
  }

  function goalCard() {
    const t = CN.today();
    const done = CN.state.dailyActions[t] || 0;
    const goal = CN.state.dailyGoal;
    const lvl = CN.levelInfo();
    const bar = el('div', '', 'bar');
    const fill = el('i');
    fill.style.width = Math.min(100, Math.round(done / goal * 100)) + '%';
    bar.append(fill);
    return card(
      box('row between', el('strong', `Nível ${lvl.level} · Meta diária`), el('span', `${done}/${goal} acções`, 'chip')),
      bar,
      muted(`Faltam ${lvl.toNext} XP para o nível ${lvl.level + 1}`)
    );
  }

  function quizCard() {
    const current = window.App.currentChallenge();
    if (!current) return card(el('h2', 'Todos os desafios concluídos! 🎉'), btn('Repetir desafios', 'pri', () => window.App.resetQuiz()));
    const { ch, repeat } = current;
    const key = 'q:' + ch.id;
    const picked = CN.state.quizPicked;
    const isCurrent = CN.state.quizId === ch.id;
    const sel = isCurrent ? picked : null;
    const c = card(
      box('row between',
        el('p', repeat ? 'Modo revisão (sem XP extra)' : `Desafio · ${ch.topic} · ${ch.level}`, 'mut'),
        el('span', '+20 XP', 'chip')),
      el('h2', ch.q)
    );
    ch.o.forEach((o, n) => {
      const cls = sel === n ? (n === ch.a ? 'ok' : 'no') : '';
      c.append(btn(o, cls, () => window.App.pickAnswer(ch.id, n)));
    });
    if (sel !== null) {
      const ok = sel === ch.a;
      c.append(box('feedback-bar ' + (ok ? 'good' : 'bad'),
        el('span', ok ? '✅' : '❌'),
        el('span', ok ? 'Certo! Estás a evoluir.' : 'Quase! ' + ch.h)));
      if (ok) c.append(btn('Continuar →', 'go', () => window.App.nextChallenge()));
    }
    c.append(btn('Saltar este', 'small ghost', () => window.App.nextChallenge()));
    return c;
  }

  function stories() {
    const st = box('stories');
    (D.stories || []).forEach(s => {
      const b = btn('', '', () => window.App.openStory(s.id));
      b.append(el('i', s.icon), s.name);
      if (CN.state.seenStories[s.id]) b.classList.add('seen');
      st.append(b);
    });
    return st;
  }

  function catSpeaker(en, key, opts = {}) {
    const sp = window.App.speakingFor ? window.App.speakingFor(key) : null;
    const hidden = window.App.catHidden && window.App.catHidden[key] &&
      !(sp && (sp.status === 'ok' || sp.status === 'retry'));
    const wrap = box('cat-lesson');
    const speak = () => window.App.catSpeak(en, { id: key, audio: opts.audio });
    wrap.append(box('cat-head',
      btn('🐱', 'cat-avatar', speak),
      box('cat-bubble',
        el('span', opts.label || '🐱 O gatinho diz em inglês:', 'label'),
        el('p', hidden ? '🔊 Toca no gatinho para ouvir a frase…' : en, 'big'))));
    wrap.append(box('row wrap',
      btn('🔊 Ouvir o gatinho', 'pri small', speak),
      btn('🎤 Dizer o que o gatinho disse', 'go small', () => window.App.catRepeat(en, key)),
      btn(hidden ? '👁 Mostrar texto' : '🙈 Esconder texto', 'small ghost', () => window.App.catToggleHide(key)),
      btn(`${CN.state.rate.toFixed(2).replace(/0$/, '')}×`, 'small', () => window.App.cycleRate())));
    if (sp && sp.status === 'listening') {
      wrap.append(box('feedback-bar good', el('span', '🎙️'), el('span', 'A ouvir… diz a frase em inglês agora!')));
    } else if (sp && sp.status === 'ok') {
      wrap.append(box('feedback-bar good', el('span', '✅'),
        el('span', `Muito bem! Disseste: «${sp.transcript}» · ${sp.score}% de correspondência`)));
    } else if (sp && sp.status === 'retry') {
      wrap.append(box('feedback-bar bad', el('span', '🐾'),
        el('span', `Quase! Disseste: «${sp.transcript}». Ouve o gatinho e tenta outra vez.`)));
    }
    return wrap;
  }

  function heartsRow() {
    const n = CN.state.hearts;
    const h = box('hearts');
    for (let i = 0; i < 5; i++) h.append(el('span', '❤️', i < n ? '' : 'off'));
    return h;
  }

  function heroCard() {
    const lvl = CN.levelInfo();
    const bar = el('div', '', 'bar blue');
    const fill = el('i');
    fill.style.width = lvl.pct + '%';
    bar.append(fill);
    return box('hero',
      box('hero-head',
        box('mascot', '🦉'),
        box('', el('h2', 'Vamos aprender inglês?'), el('p', `Nível ${lvl.level} · ${lvl.toNext} XP para o próximo`, 'mut'))),
      box('stat-row',
        box('stat fire', el('div', `🔥 ${CN.streak()}`), el('small', 'dias')),
        box('stat heart', el('div', `❤️ ${CN.state.hearts}/5`), el('small', 'corações')),
        box('stat xp', el('div', `⚡ ${CN.state.xp}`), el('small', 'XP'))),
      bar,
      btn('▶ Continuar a lição', 'go', () => window.App.continueLesson()));
  }

  function catAiCard() {
    const n = (CN.state.chat || []).filter(m => m.who === 'user').length;
    return box('ai-teaser',
      box('ai-teaser-head',
        box('cat-avatar small', '🐱'),
        box('', el('h2', 'Gatinho IA · Mimi'), el('p', 'Conversa em inglês com a tua gatinha professora.', 'mut'))),
      box('row wrap',
        btn('💬 Falar com a Mimi', 'go small', () => window.App.openCatAI()),
        el('span', n ? `${n} mensagens trocadas` : 'A1–A2 · sem servidor', 'chip')));
  }

  function questsCard() {
    const qs = CN.quests();
    const wrap = card(box('row between', el('h2', 'Missões de hoje'), el('span', '🎯 +45 XP', 'chip')));
    qs.forEach(q => {
      const bar = el('div', '', 'bar orange');
      const fill = el('i');
      fill.style.width = Math.min(100, Math.round(q.current / q.target * 100)) + '%';
      bar.append(fill);
      const done = q.current >= q.target;
      wrap.append(box('quest',
        el('span', q.icon, 'qi'),
        box('qbody', box('row between', el('strong', q.title), el('span', `${q.current}/${q.target}`, 'tiny mut')), bar),
        done && !q.claimed
          ? btn('+15', 'go small', () => window.App.claimQuest(q.id))
          : el('span', q.claimed ? '✓' : `${q.reward} XP`, 'chip')));
    });
    return wrap;
  }

  const UNIT_ICONS = ['👋', '🙏', '☕', '🔢', '🍽️', '✈️'];

  function pathCard() {
    const units = topicList();
    const donePerUnit = name => (CN.state.lessonDone[name] || 0);
    const pairsPerUnit = name => (D.topics[name] || []).length;
    const firstOpen = units.findIndex((name, i) => i === 0 || donePerUnit(units[i - 1]) > 0);
    const wrap = card(
      box('row between', el('h2', 'Caminho de aprendizagem'), el('span', `${units.filter(u => donePerUnit(u) >= pairsPerUnit(u)).length}/${units.length} unidades`, 'chip')),
      el('p', 'Completa mini-lições para desbloquear a unidade seguinte.', 'mut'));
    const path = box('path');
    units.forEach((name, i) => {
      const total = pairsPerUnit(name);
      const done = donePerUnit(name);
      const unlocked = i <= firstOpen;
      const finished = done >= total;
      const node = btn('', 'node ' + (finished ? 'done' : unlocked ? 'current' : 'locked'),
        unlocked ? () => window.App.openLesson(name) : () => window.App.toast('Completa a unidade anterior para desbloquear.'));
      node.append(
        el('span', finished ? '✓' : (UNIT_ICONS[i] || '📘'), 'disk'),
        box('ninfo', el('strong', `Unidade ${i + 1} · ${name}`), el('small', finished ? 'Concluída · toca para rever' : unlocked ? `${done}/${total} frases · toca para praticar` : 'Bloqueada')));
      path.append(node);
    });
    wrap.append(path);
    return wrap;
  }

  const views = {
    home(v) {
      const p = phraseOfDay();
      v.append(stories(), heroCard(), catAiCard(), questsCard(), pathCard());
      v.append(box('row between', el('h2', 'Frase do dia'), el('span', p ? p.level : '', 'chip')));
      if (p) {
        const actions = box('row wrap',
          likeButton('phrase-of-the-day', 5),
          bookmarkButton('phrase-of-the-day'),
          btn('➤ Partilhar', 'small', () => window.App.copy(`${p.en} (${p.pt})`)));
        const post = card(
          box('row between', el('strong', '👩‍🏫 teacher.ana · Lição do dia'), el('span', p.level, 'chip')),
          catSpeaker(p.en, 'phrase:' + p.id, { audio: p.audio, label: '🐱 Gatinho da teacher.ana · ' + p.topic }),
          el('p', p.pt, 'tr'),
          actions,
          p.context ? el('p', p.context, 'mut') : null,
          commentSection('phrase-of-the-day')
        );
        v.append(post);
      }
      const posts = CN.state.posts;
      if (posts.length) {
        v.append(box('row between', el('h2', 'O teu feed'), el('span', `${posts.length} publicações`, 'tiny mut')));
        posts.forEach(p => v.append(postCard(p)));
      } else {
        v.append(card(el('p', 'Ainda não partilhaste nada. Escreve a tua primeira frase no separador Criar!', 'mut'),
          btn('➕ Criar publicação', 'pri', () => window.App.go('create'))));
      }
      v.append(box('row between', el('h2', 'Desafio rápido'), btn('Ver todos →', 'small', () => window.App.go('challenges'))));
      v.append(quizCard());
    },

    explore(v) {
      v.append(el('h2', 'Explorar'));
      const cats = [
        ['📖', 'Vocabulário', '6 temas', 'Vocabulário'],
        ['🗣️', 'Conversação', 'Frases úteis', 'Conversação'],
        ['🎧', 'Pronúncia', 'Ouvir e repetir', 'Pronúncia'],
        ['🧠', 'Gramática', 'Regras rápidas', 'Gramática'],
        ['🏆', 'Desafios', '28 perguntas', 'Desafios'],
        ['✍️', 'O teu caderno', 'Guardar frases', 'create']
      ];
      v.append(box('category-grid', ...cats.map(([ic, t, sub, f]) => {
        const b = btn('', 'tile', () => {
          if (f === 'create') window.App.go('create');
          else { window.App.exploreFilter = f; window.App.render(); }
        });
        b.append(el('span', ic), el('strong', t), el('small', sub));
        return b;
      })));
      const search = el('input', '', '', null);
      search.placeholder = 'Pesquisar palavra ou frase…';
      search.setAttribute('aria-label', 'Pesquisar');
      const chips = ['Todos', 'Vocabulário', 'Conversação', 'Pronúncia', 'Gramática', 'Desafios'];
      const filters = box('chips', ...chips.map(name => btn(name, 'chip' + (window.App.exploreFilter === name ? ' active' : ''), () => {
        window.App.exploreFilter = name;
        window.App.render();
      })));
      const results = box('', '', 'col');
      results.style.display = 'flex';
      results.style.flexDirection = 'column';
      results.style.gap = '14px';
      v.append(card(search, filters), results);
      search.oninput = () => fillResults(search.value.trim().toLowerCase());

      function topicCard(name, pairs, q) {
        const filtered = pairs.filter(([en, pt]) => !q || (en + ' ' + pt + ' ' + name).toLowerCase().includes(q));
        if (!filtered.length) return null;
        return card(el('h2', name), ...filtered.map(([en, pt]) =>
          btn(`🔊 ${en} (${pt})`, 'small', () => window.App.speak(en, { id: 'topic:' + name + ':' + en }))));
      }
      function fillResults(q) {
        results.textContent = '';
        const f = window.App.exploreFilter;
        if (f === 'Desafios') {
          results.append(card(el('p', 'Pratica gramática e vocabulário com desafios rápidos.', 'mut'),
            btn('Ir para Desafios 🏆', 'pri', () => window.App.go('challenges'))));
        }
        if (f === 'Pronúncia') {
          const sample = (D.phrases || []).slice(0, 8);
          results.append(card(el('h2', 'Ouvir e repetir'), muted('Ouve com atenção e repete em voz alta. Usa o botão de velocidade no Início.'),
            ...sample.map(p => btn(`🔊 ${p.en}`, 'small', () => window.App.speak(p.en, { id: p.id, audio: p.audio })))));
        }
        if (f === 'Gramática') {
          const gs = (D.challenges || []).filter(c => c.topic === 'Gramática');
          results.append(card(el('h2', 'Mini-gramática'), muted('Regra rápida: com I → am, he/she/it → is, we/you/they → are.'),
            ...gs.slice(0, 4).map(c => el('p', '• ' + c.h, 'mut'))));
        }
        if (f === 'Todos' || f === 'Vocabulário' || f === 'Conversação') {
          if (f === 'Todos' && !q) {
            results.append(card(el('h2', 'Em alta 🔥'),
              ...(D.phrases || []).slice(0, 3).map(p => btn(`🔊 ${p.en} — ${p.pt}`, 'small', () => window.App.speak(p.en, { id: p.id, audio: p.audio })))));
          }
          for (const [name, pairs] of Object.entries(D.topics || {})) {
            if (f === 'Conversação' && name !== 'Conversação') continue;
            const tc = topicCard(name, pairs, q);
            if (tc) results.append(tc);
          }
          if (q) {
            const phraseHits = (D.phrases || []).filter(p => (p.en + ' ' + p.pt).toLowerCase().includes(q));
            if (phraseHits.length) results.append(card(el('h2', 'Frases'), ...phraseHits.map(p =>
              btn(`🔊 ${p.en} (${p.pt})`, 'small', () => window.App.speak(p.en, { id: p.id, audio: p.audio })))));
          }
        }
        if (!results.children.length) results.append(el('p', 'Sem resultados. Experimenta outra pesquisa.', 'mut'));
      }
      fillResults('');
    },

    create(v) {
      v.append(el('h2', 'O que aprendeste hoje?'));
      v.append(card(
        muted('Escreve uma frase ou palavra nova em inglês, a tradução e o tema. Ela é guardada no teu vocabulário e aparece no feed.'),
        form([
          { label: 'Inglês', placeholder: 'Ex.: I learned a new word.', maxLength: 140 },
          { label: 'Português', placeholder: 'Ex.: Aprendi uma palavra nova.', maxLength: 140 },
          { label: 'Tema', options: topicList() },
          { label: 'Visibilidade', options: ['Público', 'Só eu'] }
        ], 'Guardar e publicar', (en, pt, topic, vis) => window.App.createPost(en, pt, topic, vis === 'Só eu' ? 'private' : 'public'))));

      const due = CN.state.words.filter(w => !w.nextReview || w.nextReview <= CN.today());
      v.append(box('row between', el('h2', 'Revisão'), el('span', `${due.length} para rever`, 'chip')));
      if (!CN.state.words.length) {
        v.append(el('p', 'Ainda não guardaste nada. Começa com uma palavra.', 'mut'));
      } else {
        CN.state.words.slice(0, 20).forEach(w => {
          const isDue = !w.nextReview || w.nextReview <= CN.today();
          const c = card(
            box('row between', el('strong', w.text), el('span', `caixa ${w.box || 0}`, 'chip')),
            w.translation ? el('p', w.translation, 'mut') : null,
            box('row wrap',
              btn('🔊 Ouvir', 'small', () => window.App.speak(w.text, { id: 'word:' + w.id })),
              btn(isDue ? '✓ Revi e lembro-me' : 'Rever', isDue ? 'pri small' : 'small', () => window.App.reviewWord(w.id)),
              btn('🗑', 'small', () => window.App.deleteWord(w.id))));
          v.append(c);
        });
      }
    },

    challenges(v) {
      const total = (D.challenges || []).length;
      const solved = CN.state.done.filter(k => k.indexOf('q:') === 0).length;
      const bar = el('div', '', 'bar');
      const fill = el('i');
      fill.style.width = Math.min(100, Math.round(solved / Math.max(1, total) * 100)) + '%';
      bar.append(fill);
      v.append(card(box('row between', el('h2', `Desafios · ${CN.state.xp} XP`), el('span', `${solved}/${total}`, 'chip')), bar));
      const lg = CN.league();
      const lbar = el('div', '', 'bar orange');
      const lfill = el('i');
      lfill.style.width = lg.pct + '%';
      lbar.append(lfill);
      v.append(card(
        box('row between', el('h2', `Liga ${lg.icon} ${lg.name}`), el('span', `${CN.weeklyXp()} XP esta semana`, 'chip')),
        lbar,
        muted(`Faltam ${Math.max(0, lg.next - CN.weeklyXp())} XP para subir de liga`)));
      v.append(quizCard());
      v.append(card(el('h2', 'Conquistas'), box('badges', ...CN.BADGES.map(b => {
        const on = CN.state.badges.includes(b.id);
        return box('badge-item' + (on ? '' : ' locked'), el('span', b.icon, 'ic'), box('', el('strong', b.name), el('span', b.desc, 'tiny mut')));
      }))));
    },

    profile(v) {
      const s = CN.state;
      const lvl = CN.levelInfo();
      const bar = el('div', '', 'bar');
      const fill = el('i');
      fill.style.width = lvl.pct + '%';
      bar.append(fill);
      v.append(card(
        label(`Nível ${lvl.level}`),
        el('p', `${s.xp} XP`, 'big'),
        bar,
        muted(`Faltam ${lvl.toNext} XP para o nível ${lvl.level + 1}`)));

      v.append(card(
        box('row between', el('h2', '❤️ Corações'), heartsRow()),
        el('p', 'Perdes 1 coração ao errar. Recuperam-se 1 a cada 30 minutos.', 'mut'),
        s.hearts < 5 ? btn('💎 Recarregar corações (20 XP)', 'warn-btn small', () => window.App.refillHearts()) : null));

      v.append(card(
        box('row', box('', el('p', `🔥 ${CN.streak()}`, 'big'), muted('Dias seguidos')),
                   box('', el('p', `🏅 ${s.bestStreak}`, 'big'), muted('Recorde')),
                   box('', el('p', `⚡ ${CN.weeklyXp()}`, 'big'), muted('XP/semana'))),
        box('row', box('', el('strong', `${s.words.length}`), muted('frases guardadas')),
                   box('', el('strong', `${s.posts.length}`), muted('publicações')),
                   box('', el('strong', `${s.done.filter(k => k.indexOf('q:') === 0).length}`), muted('desafios')))));

      const cal = box('calendar');
      const wd = ['D', 'S', 'T', 'Q', 'Q', 'S', 'S'];
      for (let i = 13; i >= 0; i--) {
        const iso = CN.day(-i);
        const d = new Date(iso + 'T12:00:00');
        cal.append(el('span', (s.practiceDays.includes(iso) ? '✓ ' : '') + wd[d.getDay()] + ' ' + d.getDate(),
          s.practiceDays.includes(iso) ? 'on' : ''));
      }
      v.append(card(el('h2', 'Últimos 14 dias'), cal));

      v.append(card(el('h2', 'Preferências'),
        el('p', 'Tema', 'tiny mut'),
        box('chips', ...['auto', 'light', 'dark'].map(t => btn(
          { auto: 'Automático', light: '☀ Claro', dark: '☾ Escuro' }[t],
          'chip' + (s.theme === t ? ' active' : ''), () => window.App.setTheme(t)))),
        el('p', 'Meta diária', 'tiny mut'),
        box('chips', ...[2, 3, 5].map(g => btn(`${g} acções`, 'chip' + (s.dailyGoal === g ? ' active' : ''), () => window.App.setGoal(g)))),
        el('p', 'Velocidade da voz', 'tiny mut'),
        box('chips', ...[0.75, 0.85, 1].map(r => btn(`${r}×`, 'chip' + (Math.abs(s.rate - r) < 0.01 ? ' active' : ''), () => window.App.setRate(r)))),
        el('p', 'Mimi · Gatinho IA', 'tiny mut'),
        box('chips', ...[['local', 'Local (offline)'], ['remote', 'IA real (Netlify)']].map(([m, label]) =>
          btn(label, 'chip' + (s.aiMode === m ? ' active' : ''), () => window.App.setAiMode(m)))),
        muted('A IA real requer publicar no Netlify com MIMI_API_KEY configurada; sem isso a Mimi usa o modo local automaticamente.')));

      if (window.App && window.App.installPrompt) {
        v.append(card(el('h2', '📲 Instalar aplicação'),
          muted('Coloca o ClassNET no ecrã principal: abre sem browser e funciona offline.'),
          btn('Instalar aplicação', 'go small', () => window.App.installApp())));
      }

      v.append(card(el('h2', 'Dados'),
        muted('Tudo fica guardado neste dispositivo. Exporta uma cópia se quiseres guardar o progresso.'),
        box('row wrap',
          btn('⬇ Exportar dados', 'small', () => window.App.exportData()),
          btn('↺ Repor progresso', 'small', () => window.App.confirmReset()))));
    }
  };

  window.ClassNetViews = {
    render(savedY) {
      const v = document.getElementById('view');
      const y = savedY === undefined ? v.scrollTop : savedY;
      v.textContent = '';
      const fn = views[CN.state.tab] || views.home;
      fn(v);
      if (y) requestAnimationFrame(() => { v.scrollTop = y; });
    },
    phraseOfDay, catSpeaker, postCard, quizCard, el, box, card, btn, muted, label
  };
})();
