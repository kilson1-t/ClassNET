/* ClassNET — acções, navegação, áudio e PWA */
(function () {
  'use strict';
  const CN = window.CN;
  const V = window.ClassNetViews;
  const el = V.el;
  const btn = V.btn;
  let toastTimer = null;
  let currentAudio = null;
  let lesson = null;
  let speaking = null; // estado da prática com o gatinho
  let installPrompt = null; // beforeinstallprompt (PWA instalável)

  function audioFor(text) {
    const map = window.CLASSNET_AUDIO || {};
    const key = String(text || '').replace(/\s+/g, ' ').trim().toLowerCase();
    return map[key] || null;
  }

  const App = {
    exploreFilter: 'Todos',
    catHidden: {},
    catAiVoice: true,

    get installPrompt() { return installPrompt; },

    installApp() {
      if (!installPrompt) return;
      const ev = installPrompt;
      installPrompt = null;
      ev.prompt();
      if (ev.userChoice) ev.userChoice.then(() => this.render(true));
    },

    toast(msg) {
      const t = document.getElementById('toast');
      t.textContent = msg;
      clearTimeout(toastTimer);
      toastTimer = setTimeout(() => { t.textContent = ''; }, 2600);
    },

    feedback(msg, newBadges) {
      this.toast(msg);
      if (newBadges && newBadges.length) {
        const names = newBadges.map(b => `${b.icon} ${b.name}`).join(', ');
        setTimeout(() => this.toast('Conquista: ' + names), 2700);
      }
    },

    render(keepScroll) {
      const v = document.getElementById('view');
      const y = keepScroll ? v.scrollTop : 0;
      const sc = document.getElementById('streak-count');
      sc.textContent = `🔥 ${CN.streak()} · ${CN.state.xp} XP`;
      document.getElementById('btn-theme').textContent =
        CN.state.theme === 'dark' ? '☀' : CN.state.theme === 'light' ? '☾' : '◐';
      Array.from(document.getElementById('nav').children).forEach(b => {
        b.toggleAttribute('aria-current', b.dataset.tab === CN.state.tab);
      });
      V.render();
      v.scrollTop = y;
    },

    go(tab) {
      CN.state.tab = tab;
      CN.save();
      this.closeSheet();
      this.render();
      document.getElementById('view').scrollTop = 0;
    },

    speak(text, opts = {}) {
      const key = 'listen:' + (opts.id || text.toLowerCase().slice(0, 40)) + ':' + CN.today();
      const done = () => {
        const r = CN.award(key, 10);
        if (r.granted) this.feedback('+10 XP. Boa!', r.newBadges);
        this.render(true);
      };
      const src = opts.audio || audioFor(text);
      if (src) {
        try {
          if (currentAudio) { currentAudio.pause(); currentAudio = null; }
          let fellBack = false;
          const fallback = () => {
            if (fellBack) return;
            fellBack = true;
            setCatTalking(false);
            speakTTS(text, done);
          };
          const a = new Audio(src);
          a.playbackRate = CN.state.rate;
          a.onplaying = () => setCatTalking(true);
          a.onended = () => { setCatTalking(false); done(); };
          a.onerror = fallback;
          currentAudio = a;
          a.play().catch(fallback);
          return;
        } catch (e) { /* usa síntese de voz */ }
      }
      speakTTS(text, done);
    },

    // ---- Gatinho da teacher.ana: ouvir e repetir em inglês ----
    speakingFor(key) { return speaking && speaking.key === key ? speaking : null; },

    catToggleHide(key) {
      this.catHidden[key] = !this.catHidden[key];
      this.render(true);
    },

    catSpeak(en, opts = {}) {
      const key = opts.id || en;
      speaking = { key, en, status: 'idle', transcript: '', score: 0 };
      this.speak(en, Object.assign({}, opts, { id: 'cat:' + key }));
    },

    catRepeat(en, key) {
      const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
      if (!SR) { this.catFallback(en, key, 'Este navegador não suporta microfone para repetição.'); return; }
      if (speaking && speaking.rec) { try { speaking.rec.abort(); } catch (e) {} }
      if ('speechSynthesis' in window) speechSynthesis.cancel();
      try {
        const rec = new SR();
        rec.lang = 'en-US';
        rec.interimResults = false;
        rec.maxAlternatives = 1;
        speaking = { key, en, status: 'listening', transcript: '', score: 0, rec };
        this.render(true);
        rec.onresult = e => {
          const said = (e.results[0] && e.results[0][0] && e.results[0][0].transcript) || '';
          const score = catScore(said, en);
          const ok = score >= 60;
          speaking = { key, en, status: ok ? 'ok' : 'retry', transcript: said, score };
          if (ok) {
            const r = CN.award('speak:' + key + ':' + CN.today(), 20);
            this.feedback(r.granted ? `+${r.xp} XP. Falaste como o gatinho!` : 'Muito bem!', r.newBadges);
          } else {
            this.toast('Quase! O gatinho disse: ' + en);
          }
          this.render(true);
        };
        rec.onerror = e => {
          if (['not-allowed', 'service-not-allowed', 'audio-capture'].includes(e.error)) {
            this.catFallback(en, key, 'Não foi possível usar o microfone. Podes escrever ou confirmar que disseste a frase.');
            return;
          }
          speaking = { key, en, status: 'idle', transcript: '', score: 0 };
          this.toast('Não consegui ouvir. Tenta outra vez.');
          this.render(true);
        };
        rec.onend = () => {
          if (speaking && speaking.key === key && speaking.status === 'listening') {
            speaking.status = 'idle';
            this.render(true);
          }
        };
        rec.start();
      } catch (err) {
        this.catFallback(en, key, 'Não foi possível iniciar o microfone.');
      }
    },

    catFallback(en, key, reason) {
      speaking = { key, en, status: 'idle', transcript: '', score: 0 };
      const inp = el('input', '', '', null);
      inp.placeholder = 'Escreve a frase em inglês…';
      inp.setAttribute('aria-label', 'Frase dita pelo gatinho');
      const check = () => this.catCheck(en, key, inp.value.trim(), true);
      inp.onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); check(); } };
      this.openSheet('🐱 Repetir com o gatinho',
        el('p', reason || 'Ouve o gatinho e diz a mesma frase em inglês.', 'mut'),
        el('p', en, 'big'),
        btn('🔊 Ouvir o gatinho', 'pri', () => this.catSpeak(en, { id: key })),
        el('span', 'Ou escreve o que ouviste:', 'label'),
        V.box('', inp, btn('✓ Verificar', 'go small', check)),
        btn('✅ Eu disse em voz alta', 'small', () => this.catCheck(en, key, en, true)));
    },

    catCheck(en, key, said, close) {
      const score = catScore(said, en);
      const ok = score >= 60;
      speaking = { key, en, status: ok ? 'ok' : 'retry', transcript: said || '—', score };
      if (ok) {
        const r = CN.award('speak:' + key + ':' + CN.today(), 20);
        this.feedback(r.granted ? `+${r.xp} XP. Falaste como o gatinho!` : 'Muito bem!', r.newBadges);
        if (close) this.closeSheet();
      } else {
        this.toast('Quase! O gatinho disse: ' + en);
      }
      this.render(true);
    },

    // ---- Gatinho IA (Mimi): conversação em inglês ----
    catAiName() {
      const msgs = (CN.state.chat || []).filter(m => m.who === 'user');
      for (let i = msgs.length - 1; i >= 0; i--) {
        const m = (msgs[i].en || '').match(/(?:my name is|i am called|call me)\s+([a-z]{2,})/i);
        if (m) return m[1];
      }
      return '';
    },

    speakCat(text) {
      speakTTS(text);
    },

    renderCatAIMessages(typing) {
      const list = document.getElementById('ai-messages');
      if (!list) return;
      list.textContent = '';
      (CN.state.chat || []).slice(-40).forEach(m => {
        if (m.who === 'user') {
          list.append(V.box('bubble user', el('span', m.en)));
        } else {
          const prompt = m.prompt ? m.prompt.replace(/^Try:\s*/i, '').replace(/^"|"$/g, '') : '';
          const b = V.box('cat-msg',
            V.box('bubble cat', el('span', m.en)),
            m.pt ? el('p', m.pt, 'ai-pt') : null,
            m.tip ? el('p', '💡 ' + m.tip, 'ai-tip') : null,
            V.box('row wrap',
              btn('🔊 Ouvir', 'small ghost ai-say', () => this.speakCat(m.en)),
              prompt ? btn(prompt, 'chip ai-suggest', () => this.sendCatAI(prompt, null)) : null));
          list.append(b);
        }
      });
      if (typing) {
        list.append(V.box('cat-msg', V.box('bubble cat typing', '🐱 A Mimi está a escrever…')));
      }
      list.scrollTop = list.scrollHeight;
    },

    openCatAI() {
      if (!CN.state.chat || !CN.state.chat.length) {
        const hello = window.CatAI.reply('hello', { turn: 0 });
        CN.state.chat = [{ who: 'cat', en: hello.en, pt: hello.pt, prompt: hello.prompt }];
        CN.save();
      }
      const list = el('div', '', 'ai-messages');
      list.id = 'ai-messages';
      const input = el('input', '', '', null);
      input.id = 'ai-input';
      input.placeholder = 'Escreve em inglês…';
      input.maxLength = 220;
      input.setAttribute('aria-label', 'Mensagem para a Mimi');
      const send = () => this.sendCatAI(input.value.trim(), input);
      input.onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); send(); } };
      const mic = btn('🎤', 'small', () => this.catAiListen(input));
      mic.title = 'Falar com a Mimi';
      mic.setAttribute('aria-label', 'Falar com o microfone');
      const prompts = V.box('ai-prompts', ...(window.CatAI.starterPrompts || []).map(p =>
        btn(p, 'chip', () => this.sendCatAI(p, input))));
      this.openSheet('🐱 Mimi · Gatinho IA',
        V.box('ai-head-row',
          el('span', '🐱', 'ai-cat-avatar'),
          el('span', CN.state.aiMode === 'remote' ? 'Mimi IA (Netlify) · A1–A2' : 'Conversa local · A1–A2', 'tiny mut'),
          btn(this.catAiVoice ? '🔊 Voz ligada' : '🔇 Voz desligada', 'small ghost', () => {
            this.catAiVoice = !this.catAiVoice;
            this.openCatAI();
          }),
          btn('🗑 Limpar', 'small ghost', () => {
            CN.state.chat = [];
            CN.save();
            this.openCatAI();
          })),
        list,
        prompts,
        V.box('ai-input-row', input, mic, btn('➤', 'go small', send)));
      const card = document.querySelector('.sheet-card');
      if (card) card.classList.add('ai-card');
      this.renderCatAIMessages();
      setTimeout(() => { if (!document.getElementById('ai-messages')) return; const i = document.getElementById('ai-input'); if (i) i.focus(); }, 40);
    },

    setAiMode(mode) {
      CN.state.aiMode = mode === 'remote' ? 'remote' : 'local';
      CN.save();
      this.toast(CN.state.aiMode === 'remote'
        ? 'Mimi em modo IA real (requer Netlify com chave configurada).'
        : 'Mimi em modo local (funciona offline).');
      this.render(true);
    },

    sendCatAI(text, input) {
      if (!text) return;
      if (input) input.value = '';
      const chat = CN.state.chat || (CN.state.chat = []);
      chat.push({ who: 'user', en: text });
      const turn = chat.filter(m => m.who === 'user').length;
      CN.state.chat = chat.slice(-60);
      CN.save();
      this.renderCatAIMessages(true);
      clearTimeout(this.catAiTimer);
      const finish = r => {
        CN.state.chat.push({ who: 'cat', en: r.en, pt: r.pt, tip: r.tip, prompt: r.prompt });
        CN.state.chat = CN.state.chat.slice(-60);
        const a = CN.award('chat:' + CN.today() + ':' + turn, 10);
        this.renderCatAIMessages();
        this.render(true);
        if (this.catAiVoice) this.speakCat(r.en);
        if (a.granted) this.toast('+10 XP. A Mimi adorou conversar contigo!');
      };
      const local = () => window.CatAI.reply(text, { turn, name: this.catAiName() });
      if (CN.state.aiMode === 'remote' && window.CatAI.remoteReply) {
        const history = chat.slice(0, -2);
        this.catAiTimer = setTimeout(() => {
          window.CatAI.remoteReply(text, { name: this.catAiName(), history })
            .then(finish)
            .catch(() => {
              this.toast('IA real indisponível — a usar a Mimi local.');
              finish(local());
            });
        }, 280);
      } else {
        this.catAiTimer = setTimeout(() => finish(local()), 480 + Math.floor(Math.random() * 260));
      }
    },

    catAiListen(input) {
      const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
      if (!SR) { this.toast('Microfone indisponível neste navegador. Escreve a mensagem.'); return; }
      try {
        const rec = new SR();
        rec.lang = 'en-US';
        rec.interimResults = false;
        rec.maxAlternatives = 1;
        this.toast('🎙️ A ouvir… fala em inglês agora!');
        rec.onresult = e => {
          const said = (e.results[0] && e.results[0][0] && e.results[0][0].transcript) || '';
          if (said) this.sendCatAI(said, input);
        };
        rec.onerror = () => this.toast('Não consegui ouvir. Tenta outra vez ou escreve.');
        rec.start();
      } catch (e) {
        this.toast('Não foi possível iniciar o microfone.');
      }
    },

    cycleRate() {
      const rates = [0.75, 0.85, 1];
      const i = rates.findIndex(r => Math.abs(r - CN.state.rate) < 0.01);
      this.setRate(rates[(i + 1) % rates.length]);
    },
    setRate(r) { CN.state.rate = Number(r); CN.save(); this.render(true); this.toast('Velocidade: ' + CN.state.rate + '×'); },
    setTheme(t) { CN.state.theme = t; CN.applyTheme(); CN.save(); this.render(true); },
    setGoal(g) { CN.state.dailyGoal = Number(g); CN.checkBadges(); CN.save(); this.render(true); this.toast('Meta diária: ' + g + ' acções'); },

    async copy(text) {
      try {
        if (navigator.clipboard && window.isSecureContext) {
          await navigator.clipboard.writeText(text);
        } else {
          const ta = document.createElement('textarea');
          ta.value = text;
          ta.style.position = 'fixed';
          ta.style.opacity = '0';
          document.body.append(ta);
          ta.select();
          const ok = document.execCommand('copy');
          ta.remove();
          if (!ok) throw new Error('copy');
        }
        this.toast('Frase copiada.');
      } catch (e) {
        this.toast('Não foi possível copiar.');
      }
    },

    toggleLike(postId, xp) {
      const s = CN.state;
      if (s.likes[postId]) {
        delete s.likes[postId];
        CN.save();
        this.render(true);
        return;
      }
      s.likes[postId] = true;
      const r = CN.award('like:' + postId, xp || 5);
      this.feedback(r.granted ? `+${r.xp} XP. Boa!` : 'Gosto adicionado.', r.newBadges);
      this.render(true);
    },

    toggleBookmark(postId) {
      const s = CN.state;
      if (s.bookmarks[postId]) {
        delete s.bookmarks[postId];
        this.toast('Removido dos guardados.');
      } else {
        s.bookmarks[postId] = true;
        this.toast('Guardado nos favoritos.');
      }
      CN.save();
      this.render(true);
    },

    addComment(postId, text) {
      if (!CN.state.comments[postId]) CN.state.comments[postId] = [];
      CN.state.comments[postId].push(text);
      const r = CN.award('comment:' + postId + ':' + CN.today(), 10);
      this.feedback(r.granted ? `+${r.xp} XP. Boa!` : 'Comentário adicionado.', r.newBadges);
      this.render(true);
    },

    createPost(en, pt, topic, visibility) {
      const t = CN.today();
      const id = 'p' + Date.now() + Math.random().toString(36).slice(2, 6);
      CN.state.posts.unshift({
        id, en, pt, topic,
        visibility: visibility || 'public',
        day: t.slice(8, 10) + '/' + t.slice(5, 7),
        created: t
      });
      CN.addWord(en, pt, topic);
      const r = CN.award('word:' + t + ':' + en.toLowerCase(), 10);
      CN.notify('Publicação guardada', `«${en}» foi adicionada ao teu feed e vocabulário.`, 'activity');
      this.feedback(r.granted ? `+${r.xp} XP. Boa!` : 'Frase guardada.', r.newBadges);
      CN.save();
      this.go('home');
    },

    deletePost(id) {
      if (!window.confirm('Apagar esta publicação?')) return;
      CN.state.posts = CN.state.posts.filter(p => p.id !== id);
      CN.save();
      this.toast('Publicação apagada.');
      this.render(true);
    },

    deleteWord(id) {
      if (!window.confirm('Remover esta frase do vocabulário?')) return;
      CN.state.words = CN.state.words.filter(w => w.id !== id);
      CN.save();
      this.toast('Frase removida.');
      this.render(true);
    },

    reviewWord(id) {
      const w = CN.state.words.find(x => x.id === id);
      if (!w) return;
      w.box = Math.min(6, (w.box || 0) + 1);
      const intervals = [1, 2, 4, 7, 15, 30];
      w.nextReview = CN.day(intervals[w.box - 1] || 30);
      const r = CN.award('review:' + id + ':' + CN.today(), 5);
      this.feedback(r.granted ? `+${r.xp} XP. Revisão concluída!` : 'Revisão registada.', r.newBadges);
      CN.save();
      this.render(true);
    },

    currentChallenge() {
      const list = CN.DATA.challenges || [];
      if (!list.length) return null;
      const next = list.find(c => !CN.state.done.includes('q:' + c.id));
      if (next) return { ch: next, repeat: false };
      return { ch: list[CN.dayOfYear() % list.length], repeat: true };
    },

    pickAnswer(chId, n) {
      const ch = (CN.DATA.challenges || []).find(c => c.id === chId);
      if (!ch) return;
      CN.state.quizId = chId;
      CN.state.quizPicked = n;
      if (n === ch.a) {
        const r = CN.award('q:' + ch.id, 20);
        this.feedback(r.granted ? `+${r.xp} XP. Certo!` : 'Certo! Estás a evoluir.', r.newBadges);
      } else {
        CN.loseHeart();
        this.toast('Erraste — perdeste 1 coração. Dica: ' + ch.h);
      }
      CN.save();
      this.render(true);
    },

    claimQuest(id) {
      const r = CN.claimQuest(id);
      if (r.granted) this.feedback(`+${r.xp} XP. Missão concluída!`, r.newBadges);
      this.render(true);
    },

    refillHearts() {
      CN.regenHearts();
      if (CN.refillHearts()) {
        this.toast('❤️ Corações recarregados (-20 XP).');
        this.render(true);
      } else {
        this.toast('Precisas de 20 XP ou já tens todos os corações.');
      }
    },

    // ---- Mini-lições estilo Duolingo ----
    continueLesson() {
      const units = Object.keys(CN.DATA.topics || {});
      let target = units[0];
      for (let i = 0; i < units.length; i++) {
        const done = CN.state.lessonDone[units[i]] || 0;
        if (done < (CN.DATA.topics[units[i]] || []).length) {
          if (i === 0 || (CN.state.lessonDone[units[i - 1]] || 0) >= (CN.DATA.topics[units[i - 1]] || []).length) {
            target = units[i];
            break;
          }
        }
      }
      this.openLesson(target);
    },

    openLesson(unit) {
      const pairs = CN.DATA.topics[unit] || [];
      if (!pairs.length) return;
      const allPairs = Object.values(CN.DATA.topics || {}).flat();
      const shuffle = (arr, seed) => {
        const a = arr.slice();
        for (let i = a.length - 1; i > 0; i--) {
          const j = (i * 7 + seed * 13 + a.length) % (i + 1);
          [a[i], a[j]] = [a[j], a[i]];
        }
        return a;
      };
      const optsFor = (correct, pool, idx) => {
        const others = shuffle(pool.filter(x => x !== correct), idx + unit.length).slice(0, 2);
        return shuffle([correct, ...others], idx + 3);
      };
      const steps = [];
      const types = ['listen', 'say', 'dictation', 'gap', 'order'];
      const wordPool = Array.from(new Set(allPairs.flatMap(p => tokenize(p[0]))))
        .filter(w => w.length > 2);
      types.forEach((type, i) => {
        const [en, pt] = pairs[i % pairs.length];
        const words = tokenize(en);
        const st = { type, en, pt, key: unit + ':' + type + ':' + en };
        if (type === 'listen' || type === 'say') {
          st.correct = type === 'listen' ? pt : en;
          const pool = type === 'listen' ? allPairs.map(p => p[1]) : allPairs.map(p => p[0]);
          st.options = optsFor(st.correct, pool, i);
        } else if (type === 'gap') {
          const idx = Math.max(0, Math.floor(words.length / 2));
          st.missing = words[idx];
          st.before = words.slice(0, idx).join(' ');
          st.after = words.slice(idx + 1).join(' ');
          const others = shuffle(wordPool.filter(w => w.toLowerCase() !== st.missing.toLowerCase()), i + 5).slice(0, 2);
          st.options = shuffle([st.missing, ...others], i + 3);
          st.correct = st.missing;
        } else if (type === 'order') {
          st.pieces = words.map((w, idx) => ({ w, idx }));
          st.shuffled = shuffle(st.pieces, i + 11);
          st.right = words.join(' ');
        }
        steps.push(st);
      });
      lesson = { unit, steps, index: 0, picked: null, typed: '', built: [], earned: 0, finished: false };
      this.renderLesson();
    },

    renderLesson() {
      if (!lesson) return;
      if (lesson.finished) {
        this.openSheet('🎉 Lição concluída',
          el('p', '🥳', 'trophy'),
          el('h2', 'Muito bem!'),
          el('p', `Ganhaste ${lesson.earned} XP nesta lição de ${lesson.unit}.`, 'mut'),
          btn('Concluir', 'go', () => {
            const total = (CN.DATA.topics[lesson.unit] || []).length;
            const cur = CN.state.lessonDone[lesson.unit] || 0;
            CN.state.lessonDone[lesson.unit] = Math.min(total, cur + 2);
            CN.checkBadges();
            CN.save();
            this.closeSheet();
            this.render();
            this.toast(`Unidade ${lesson.unit}: ${CN.state.lessonDone[lesson.unit]}/${total} frases`);
          }));
        return;
      }
      const st = lesson.steps[lesson.index];
      const names = { listen: 'Ouvir', say: 'Traduzir', dictation: 'Ditado', gap: 'Lacuna', order: 'Ordenar' };
      const pct = Math.round(lesson.index / lesson.steps.length * 100);
      const bar = el('div', '', 'bar');
      const fill = el('i');
      fill.style.width = pct + '%';
      bar.append(fill);
      const top = V.box('lesson-top',
        btn('✕', 'small ghost', () => { this.closeSheet(); lesson = null; }),
        bar,
        heartsRowInline());
      const body = [top,
        el('p', `Passo ${lesson.index + 1} de ${lesson.steps.length} · ${names[st.type] || ''} · ${lesson.unit}`, 'label')];
      const picked = lesson.picked;
      if (st.type === 'listen') {
        body.push(el('h2', 'Ouve e escolhe a tradução'),
          V.catSpeaker(st.en, 'lesson:' + st.key, { label: '🐱 O gatinho da teacher.ana diz:' }));
        st.options.forEach(o => {
          const cls = picked !== null ? (o === st.correct ? 'ok' : picked === o ? 'no' : '') : '';
          body.push(btn(o, cls, () => this.answerLesson(o)));
        });
      } else if (st.type === 'say') {
        body.push(el('h2', 'Como se diz em inglês?'), el('p', st.pt, 'big'));
        st.options.forEach(o => {
          const cls = picked !== null ? (o === st.correct ? 'ok' : picked === o ? 'no' : '') : '';
          body.push(btn(o, cls, () => this.answerLesson(o)));
        });
      } else if (st.type === 'dictation') {
        body.push(el('h2', '🐱 Ditado: escreve o que o gatinho diz'),
          V.box('cat-head',
            btn('🐱', 'cat-avatar', () => this.speak(st.en, { id: 'lesson:' + st.key })),
            V.box('cat-bubble',
              el('span', 'O gatinho diz:', 'label'),
              el('p', picked !== null ? st.en : '🔊 Toca no gatinho e escreve a frase em inglês', 'big'))));
        if (picked === null) {
          const inp = el('input', lesson.typed || '', 'lesson-input');
          inp.placeholder = 'Escreve a frase em inglês…';
          inp.setAttribute('aria-label', 'Escreve o que o gatinho disse');
          inp.oninput = () => { lesson.typed = inp.value; };
          const check = () => this.answerLesson(inp.value.trim());
          inp.onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); check(); } };
          body.push(inp, btn('✓ Verificar', 'go', check));
        }
      } else if (st.type === 'gap') {
        body.push(el('h2', 'Preenche a lacuna'),
          el('p', `${st.before} ____ ${st.after}`, 'big'),
          el('p', st.pt, 'tr'));
        st.options.forEach(o => {
          const cls = picked !== null ? (o === st.correct ? 'ok' : picked === o ? 'no' : '') : '';
          body.push(btn(o, cls, () => this.answerLesson(o)));
        });
      } else if (st.type === 'order') {
        body.push(el('h2', 'Ordena as palavras'), el('p', st.pt, 'tr'));
        const slots = V.box('order-slots');
        if (lesson.built.length) {
          lesson.built.forEach((idx, pos) => {
            slots.append(btn(st.pieces[idx].w, '', () => this.removeOrderWord(pos)));
          });
        } else {
          slots.append(el('span', 'Toca nas palavras pela ordem certa…', 'tiny mut'));
        }
        body.push(slots);
        if (picked === null) {
          const pool = V.box('order-pool');
          st.shuffled.forEach(p => {
            if (!lesson.built.includes(p.idx)) pool.append(btn(p.w, 'pri', () => this.addOrderWord(p.idx)));
          });
          body.push(pool,
            V.box('row wrap',
              btn('✓ Verificar', 'go', () => this.answerLesson(lesson.built.map(i => st.pieces[i].w).join(' '))),
              btn('↺ Limpar', 'small ghost', () => { lesson.built = []; this.renderLesson(); })));
        }
      }
      if (picked !== null) {
        const ok = lesson.ok;
        body.push(V.box('feedback-bar ' + (ok ? 'good' : 'bad'),
          el('span', ok ? '✅' : '❌'),
          el('span', ok ? `Certo! +10 XP · ${st.en} = ${st.pt}` : `Correto: ${st.en} = ${st.pt}`)));
        body.push(btn('Continuar →', 'go', () => this.nextLessonStep()));
        if (st.type === 'say' && ok) {
          body.push(btn('🎤 Dizer em voz alta', 'go small', () => this.catRepeat(st.en, 'lesson:' + st.key)));
          const sp = this.speakingFor('lesson:' + st.key);
          if (sp && (sp.status === 'ok' || sp.status === 'retry')) {
            body.push(V.box('feedback-bar ' + (sp.status === 'ok' ? 'good' : 'bad'),
              el('span', sp.status === 'ok' ? '✅' : '🐾'),
              el('span', sp.status === 'ok' ? `Muito bem! ${sp.score}% de correspondência` : `Quase! Disseste: «${sp.transcript}»`)));
          }
        }
      }
      this.openSheet('📘 Lição · ' + lesson.unit, ...body);
    },

    answerLesson(choice) {
      if (!lesson || lesson.picked !== null) return;
      const st = lesson.steps[lesson.index];
      const freeText = st.type === 'dictation' || st.type === 'order';
      if (freeText && !String(choice || '').trim()) { this.toast('Escreve ou ordena a frase primeiro.'); return; }
      const ok = freeText ? phraseMatch(String(choice), st.en) : choice === st.correct;
      lesson.picked = freeText ? String(choice) : choice;
      lesson.ok = ok;
      if (ok) {
        const r = CN.award('lesson:' + st.key, 10);
        if (r.granted) lesson.earned += 10;
        this.feedback(r.granted ? '+10 XP. Boa!' : 'Certo!', r.newBadges);
      } else {
        CN.loseHeart();
        this.toast('Erraste — perdeste 1 coração.');
      }
      CN.save();
      this.renderLesson();
      this.render(true);
    },

    addOrderWord(idx) {
      if (!lesson || lesson.picked !== null) return;
      const st = lesson.steps[lesson.index];
      if (st.type !== 'order' || lesson.built.includes(idx)) return;
      lesson.built.push(idx);
      this.renderLesson();
    },

    removeOrderWord(pos) {
      if (!lesson || lesson.picked !== null) return;
      lesson.built.splice(pos, 1);
      this.renderLesson();
    },

    nextLessonStep() {
      if (!lesson) return;
      lesson.index++;
      lesson.picked = null;
      lesson.ok = false;
      lesson.typed = '';
      lesson.built = [];
      if (lesson.index >= lesson.steps.length) lesson.finished = true;
      this.renderLesson();
      this.render(true);
    },

    nextChallenge() {
      CN.state.quizPicked = null;
      CN.state.quizId = '';
      CN.save();
      this.render(true);
    },
    resetQuiz() { this.nextChallenge(); },

    openSheet(title, ...kids) {
      const sh = document.getElementById('sheet');
      sh.textContent = '';
      const c = V.box('sheet-card',
        V.box('sheet-head', el('strong', title), btn('✕', 'small', () => this.closeSheet())),
        ...kids);
      sh.append(c);
      sh.hidden = false;
    },
    closeSheet() {
      const sh = document.getElementById('sheet');
      sh.hidden = true;
      sh.textContent = '';
    },

    openStory(id) {
      const st = (CN.DATA.stories || []).find(x => x.id === id);
      if (!st) return;
      CN.state.seenStories[id] = true;
      if (st.action === 'create') { CN.save(); this.go('create'); return; }
      if (st.action === 'challenges') { CN.save(); this.go('challenges'); return; }
      const r = CN.award('story:' + id + ':' + CN.today(), 5);
      CN.save();
      this.openSheet(st.icon + ' ' + st.name,
        el('p', st.en, 'big'),
        el('p', st.pt, 'mut'),
        el('p', st.tip, 'comment'),
        btn('🔊 Ouvir pronúncia', 'pri', () => this.speak(st.en, { id: 'story:' + id })),
        btn('➕ Guardar esta frase', 'small', () => {
          CN.addWord(st.en, st.pt, 'No dia a dia');
          const a = CN.award('word:' + CN.today() + ':' + st.en.toLowerCase(), 10);
          this.feedback(a.granted ? `+${a.xp} XP. Guardada!` : 'Frase guardada.', a.newBadges);
          CN.save();
          this.closeSheet();
          this.go('create');
        }),
        btn('Fechar', 'small', () => this.closeSheet()));
      if (r.granted) this.feedback('+5 XP. Boa!', r.newBadges);
      this.render(true);
    },

    openMessages() {
      const items = CN.state.notifications.filter(n => n.type === 'activity' || n.type === 'info');
      this.openSheet('✉️ Mensagens',
        items.length ? V.box('', ...items.slice(0, 20).map(n => V.box('comment',
          el('strong', n.title), el('p', n.body, 'mut'), el('p', n.day, 'tiny mut'))))
          : el('p', 'Sem mensagens por agora. Publica uma frase para começar!', 'mut'),
        btn('Fechar', 'small', () => this.closeSheet()));
    },

    openActivity() {
      const items = CN.state.notifications.filter(n => n.type === 'badge');
      this.openSheet('🔔 Atividade',
        items.length ? V.box('', ...items.slice(0, 20).map(n => V.box('comment',
          el('strong', n.title), el('p', n.body, 'mut'), el('p', n.day, 'tiny mut'))))
          : el('p', `Já somaste ${CN.state.xp} XP. Continua assim!`, 'mut'),
        btn('Fechar', 'small', () => this.closeSheet()));
    },

    exportData() { this.copy(CN.exportData()); },

    confirmReset() {
      if (!window.confirm('Apagar todo o progresso guardado neste dispositivo? Esta acção não pode ser anulada.')) return;
      CN.reset();
      this.closeSheet();
      this.render();
      this.toast('Progresso reposto.');
    }
  };

  function heartsRowInline() {
    const h = V.box('hearts');
    for (let i = 0; i < 5; i++) h.append(V.el('span', '❤️', i < CN.state.hearts ? '' : 'off'));
    return h;
  }

  function normWords(t) {
    return (t || '').toLowerCase().replace(/[^a-z0-9\s']/g, ' ').split(/\s+/).filter(Boolean);
  }
  function tokenize(text) {
    return (text || '').replace(/[^A-Za-z0-9'\s]/g, ' ').replace(/\s+/g, ' ').trim().split(' ').filter(Boolean);
  }
  function phraseMatch(said, target) {
    const a = normWords(said).join(' ');
    const b = normWords(target).join(' ');
    return !!a && (a === b || catScore(said, target) >= 80);
  }
  function catScore(said, target) {
    const want = normWords(target);
    if (!want.length) return 0;
    const got = normWords(said);
    const used = new Set();
    let hit = 0;
    got.forEach(w => {
      const i = want.findIndex((x, idx) => x === w && !used.has(idx));
      if (i >= 0) { hit++; used.add(i); }
    });
    return Math.round(hit / want.length * 100);
  }

  let voices = [];
  function loadVoices() {
    if ('speechSynthesis' in window) voices = speechSynthesis.getVoices() || [];
  }
  function bestVoice() {
    if (!('speechSynthesis' in window)) return null;
    if (!voices.length) loadVoices();
    const en = voices.filter(v => /^en[-_]/i.test(v.lang || ''));
    if (!en.length) return null;
    const score = v => {
      const n = (v.name || '').toLowerCase();
      let s = /en-us/i.test(v.lang) ? 6 : 0;
      if (/natural|neural|online|premium|enhanced/.test(n)) s += 10;
      if (/google us english|samantha|aria|jenny|zira|ava|allison|susan|google uk english female/.test(n)) s += 6;
      if (/david|fred|mark|daniel|alex/.test(n)) s -= 2;
      if (/espeak|compact/.test(n)) s -= 3;
      return s;
    };
    return en.sort((a, b) => score(b) - score(a))[0] || null;
  }
  function setCatTalking(on) {
    document.querySelectorAll('.cat-avatar, .ai-cat-avatar').forEach(e => e.classList.toggle('speaking', on));
    document.querySelectorAll('.cat-lesson, .ai-messages').forEach(e => e.classList.toggle('talking', on));
  }
  if ('speechSynthesis' in window) {
    loadVoices();
    speechSynthesis.onvoiceschanged = loadVoices;
  }

  function speakTTS(text, done) {
    if (!('speechSynthesis' in window)) {
      App.toast('Este navegador não tem voz. Lê: ' + text);
      return;
    }
    const u = new SpeechSynthesisUtterance(text);
    const v = bestVoice();
    if (v) { u.voice = v; u.lang = v.lang; } else u.lang = 'en-US';
    const hash = Array.from(text || '').reduce((a, c) => (a * 31 + c.charCodeAt(0)) % 997, 7);
    u.rate = Math.max(0.6, Math.min(1.3, CN.state.rate * (0.97 + (hash % 7) * 0.01)));
    u.pitch = 1 + ((hash % 5) - 2) * 0.025;
    const finish = () => { setCatTalking(false); if (done) done(); };
    u.onstart = () => setCatTalking(true);
    u.onend = finish;
    u.onerror = () => { setCatTalking(false); App.toast('Não foi possível ouvir. Verifica a voz em inglês.'); };
    speechSynthesis.cancel();
    speechSynthesis.speak(u);
  }

  function buildNav() {
    const tabs = [['home', '🏠', 'Início'], ['explore', '🔎', 'Explorar'], ['create', '➕', 'Criar'],
      ['challenges', '🏆', 'Desafios'], ['profile', '👤', 'Perfil']];
    const nav = document.getElementById('nav');
    tabs.forEach(([id, icon, name]) => {
      const b = btn('', '', () => App.go(id));
      b.dataset.tab = id;
      b.append(el('span', icon), name);
      nav.append(b);
    });
  }

  function init() {
    CN.load();
    CN.regenHearts();
    CN.applyTheme();
    buildNav();
    document.getElementById('btn-theme').onclick = () =>
      App.setTheme(CN.state.theme === 'auto' ? 'light' : CN.state.theme === 'light' ? 'dark' : 'auto');
    document.getElementById('btn-messages').onclick = () => App.openMessages();
    document.getElementById('btn-activity').onclick = () => App.openActivity();
    document.getElementById('sheet').onclick = e => { if (e.target.id === 'sheet') App.closeSheet(); };
    document.addEventListener('keydown', e => { if (e.key === 'Escape') App.closeSheet(); });
    if (!CN.state.notifications.length) {
      CN.notify('Bem-vindo ao ClassNET', 'Ouve a frase do dia e ganha os teus primeiros 10 XP.', 'info');
      CN.save();
    }
    App.render();
    if ('serviceWorker' in navigator &&
        (location.protocol === 'https:' || location.hostname === 'localhost' || location.hostname === '127.0.0.1')) {
      window.addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));
    }
    window.addEventListener('beforeinstallprompt', e => {
      e.preventDefault();
      installPrompt = e;
      App.render(true);
    });
    window.addEventListener('appinstalled', () => {
      installPrompt = null;
      App.toast('ClassNET instalado no dispositivo! 🎉');
      App.render(true);
    });
  }

  window.App = App;
  init();
})();
