/* ClassNET — estado, persistência, XP, streak, níveis e conquistas */
(function () {
  'use strict';
  const KEY = 'classnet';
  const DATA = window.CLASSNET_DATA || { phrases: [], topics: {}, challenges: [], stories: [] };
  const pad = n => String(n).padStart(2, '0');

  function day(n = 0) {
    const d = new Date();
    d.setHours(12, 0, 0, 0);
    d.setDate(d.getDate() + n);
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  }
  function shiftDate(iso, delta) {
    const [y, m, d] = iso.split('-').map(Number);
    const date = new Date(y, m - 1, d, 12);
    date.setDate(date.getDate() + delta);
    return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
  }
  function dayOfYear() {
    const now = new Date();
    return Math.floor((now - new Date(now.getFullYear(), 0, 0)) / 86400000);
  }
  function today() { return day(0); }

  function fresh() {
    return {
      version: 5,
      xp: 0,
      streak: 0,
      bestStreak: 0,
      lastPracticeDay: '',
      practiceDays: [],
      hearts: 5,
      lastHeartAt: 0,
      weeklyXp: {},
      lessonDone: {},
      dailyCounters: {},
      questsClaimed: [],
      likes: {},
      bookmarks: {},
      comments: {},
      words: [],
      posts: [],
      chat: [],
      done: [],
      rewards: [],
      tab: 'home',
      theme: 'light',
      rate: 0.85,
      aiMode: 'local',
      dailyGoal: 3,
      dailyActions: {},
      badges: [],
      notifications: [],
      seenStories: {},
      quizPicked: null,
      quizId: ''
    };
  }

  let s = fresh();

  function migrate(raw) {
    const f = fresh();
    if (!raw || typeof raw !== 'object') return f;
    Object.assign(f, raw);
    for (const k of ['likes', 'bookmarks', 'comments', 'dailyActions', 'seenStories', 'weeklyXp', 'lessonDone', 'dailyCounters']) {
      if (!f[k] || typeof f[k] !== 'object' || Array.isArray(f[k])) f[k] = {};
    }
    for (const k of ['words', 'posts', 'chat', 'done', 'rewards', 'practiceDays', 'badges', 'notifications', 'questsClaimed']) {
      if (!Array.isArray(f[k])) f[k] = [];
    }
    f.dailyGoal = Number(f.dailyGoal) || 3;
    f.rate = Number(f.rate) || 0.85;
    f.hearts = Math.max(0, Math.min(5, Number(f.hearts === undefined ? 5 : f.hearts)));
    f.lastHeartAt = Number(f.lastHeartAt) || 0;
    if (raw.version && raw.version < 4 && f.theme === 'auto') f.theme = 'light';
    if (!['auto', 'light', 'dark'].includes(f.theme)) f.theme = 'light';
    if (!['local', 'remote'].includes(f.aiMode)) f.aiMode = 'local';
    f.version = 5;
    // Compatibilidade com o protótipo v1 (chave "classnet")
    if (raw.liked) f.likes['phrase-of-the-day'] = true;
    if (Array.isArray(raw.comments)) {
      f.comments['phrase-of-the-day'] = raw.comments.map(c => typeof c === 'string' ? c : String(c));
    }
    if (Array.isArray(raw.words)) {
      f.words = raw.words.map((w, i) => typeof w === 'string'
        ? { id: 'm' + i + '-' + Date.now(), text: w, translation: '', topic: '', day: today(), box: 0, nextReview: today() }
        : w);
    }
    if (raw.lastPracticeDay && !f.practiceDays.includes(raw.lastPracticeDay)) f.practiceDays.push(raw.lastPracticeDay);
    return f;
  }

  function load() {
    try {
      const raw = JSON.parse(localStorage.getItem(KEY));
      s = migrate(raw);
    } catch (e) {
      s = fresh();
    }
    return s;
  }
  function save() {
    try { localStorage.setItem(KEY, JSON.stringify(s)); } catch (e) { /* modo privado / sem espaço */ }
  }
  function reset() { s = fresh(); save(); }

  function streak() {
    const set = new Set(s.practiceDays);
    if (s.lastPracticeDay) set.add(s.lastPracticeDay);
    let cursor = today();
    if (!set.has(cursor)) cursor = day(-1);
    let n = 0;
    while (set.has(cursor)) { n++; cursor = shiftDate(cursor, -1); }
    return n;
  }
  function practice() {
    const t = today();
    s.lastPracticeDay = t;
    if (!s.practiceDays.includes(t)) s.practiceDays.push(t);
    s.practiceDays = s.practiceDays.slice(-400);
    const st = streak();
    s.streak = st;
    if (st > s.bestStreak) s.bestStreak = st;
  }

  // Corações: recupera 1 a cada 30 minutos
  function regenHearts() {
    if (s.hearts >= 5) { if (s.lastHeartAt) { s.lastHeartAt = 0; save(); } return; }
    if (!s.lastHeartAt) { s.lastHeartAt = Date.now(); save(); return; }
    const gained = Math.floor((Date.now() - s.lastHeartAt) / 1800000);
    if (gained > 0) {
      s.hearts = Math.min(5, s.hearts + gained);
      s.lastHeartAt = s.hearts >= 5 ? 0 : s.lastHeartAt + gained * 1800000;
      save();
    }
  }
  function loseHeart() {
    regenHearts();
    if (s.hearts > 0) {
      if (s.hearts === 5 && !s.lastHeartAt) s.lastHeartAt = Date.now();
      s.hearts--;
      save();
    }
    return s.hearts;
  }
  function refillHearts() {
    regenHearts();
    if (s.hearts >= 5) return false;
    if (s.xp < 20) return false;
    s.xp -= 20;
    s.hearts = 5;
    s.lastHeartAt = 0;
    save();
    return true;
  }

  function weekKey() {
    const d = new Date();
    d.setHours(12, 0, 0, 0);
    const dow = (d.getDay() + 6) % 7; // segunda = 0
    d.setDate(d.getDate() - dow);
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  }
  function weeklyXp() { return s.weeklyXp[weekKey()] || 0; }
  function league() {
    const x = weeklyXp();
    if (x >= 300) return { name: 'Ouro', icon: '🥇', next: 600, pct: 100 };
    if (x >= 150) return { name: 'Prata', icon: '🥈', next: 300, pct: Math.min(100, Math.round((x - 150) / 150 * 100)) };
    return { name: 'Bronze', icon: '🥉', next: 150, pct: Math.min(100, Math.round(x / 150 * 100)) };
  }

  const QUESTS = [
    { id: 'listen', icon: '🎧', title: 'Ouve 2 frases',       target: 2, reward: 15, counter: 'listen' },
    { id: 'quiz',   icon: '🧠', title: 'Acerta 2 desafios',   target: 2, reward: 15, counter: 'challenge' },
    { id: 'word',   icon: '✍️', title: 'Guarda 1 frase nova', target: 1, reward: 15, counter: 'word' }
  ];
  function quests() {
    const c = s.dailyCounters[today()] || {};
    return QUESTS.map(q => ({
      ...q,
      current: Math.min(q.target, c[q.counter] || 0),
      claimed: s.questsClaimed.includes(today() + ':' + q.id)
    }));
  }
  function claimQuest(id) {
    const q = quests().find(x => x.id === id);
    if (!q || q.current < q.target || q.claimed) return { granted: false, newBadges: [] };
    const key = today() + ':' + id;
    s.questsClaimed.push(key);
    const r = award('quest:' + key, q.reward, true);
    return r;
  }

  const BADGES = [
    { id: 'first',    icon: '🌱', name: 'Primeiro passo',   desc: 'Primeira acção de estudo', test: () => s.done.length >= 1 },
    { id: 'words5',   icon: '📚', name: 'Colecionador',     desc: '5 frases guardadas',       test: () => s.words.length >= 5 },
    { id: 'quiz5',    icon: '🧠', name: 'Mente curiosa',    desc: '5 desafios acertados',     test: () => s.done.filter(k => k.indexOf('q:') === 0).length >= 5 },
    { id: 'streak3',  icon: '🔥', name: '3 dias seguidos',  desc: 'Constância a ganhar',      test: () => streak() >= 3 },
    { id: 'streak7',  icon: '⚡', name: 'Semana completa',  desc: '7 dias seguidos',          test: () => streak() >= 7 },
    { id: 'xp100',    icon: '💯', name: '100 XP',           desc: 'Primeiros 100 pontos',     test: () => s.xp >= 100 },
    { id: 'xp500',    icon: '🏆', name: '500 XP',           desc: 'Meio caminho andado',      test: () => s.xp >= 500 },
    { id: 'creator',  icon: '✍️', name: 'Criador',          desc: 'Primeira publicação',      test: () => s.posts.length >= 1 },
    { id: 'goal',     icon: '🎯', name: 'Meta cumprida',    desc: 'Meta diária atingida',     test: () => (s.dailyActions[today()] || 0) >= s.dailyGoal }
  ];

  function notify(title, body, type = 'info') {
    s.notifications.unshift({ id: 'n' + Date.now() + Math.random().toString(36).slice(2, 6), day: today(), title, body, type, read: false });
    s.notifications = s.notifications.slice(0, 50);
  }
  function checkBadges() {
    const unlocked = [];
    for (const b of BADGES) {
      if (!s.badges.includes(b.id) && b.test()) {
        s.badges.push(b.id);
        notify('Conquista desbloqueada', `${b.icon} ${b.name} — ${b.desc}`, 'badge');
        unlocked.push(b);
      }
    }
    return unlocked;
  }
  function award(id, xp, skipCounters) {
    if (s.done.includes(id)) return { granted: false, xp: 0, newBadges: [] };
    s.done.push(id);
    s.rewards.push(id);
    s.xp += xp;
    const t = today();
    s.dailyActions[t] = (s.dailyActions[t] || 0) + 1;
    if (!skipCounters) {
      const wk = weekKey();
      s.weeklyXp[wk] = (s.weeklyXp[wk] || 0) + xp;
      const c = s.dailyCounters[t] || (s.dailyCounters[t] = {});
      if (id.indexOf('listen:') === 0) c.listen = (c.listen || 0) + 1;
      if (id.indexOf('q:') === 0 || id.indexOf('lesson:') === 0) c.challenge = (c.challenge || 0) + 1;
      if (id.indexOf('word:') === 0) c.word = (c.word || 0) + 1;
    }
    practice();
    const newBadges = checkBadges();
    save();
    return { granted: true, xp, newBadges };
  }
  function levelInfo() {
    let level = 1, need = 100, acc = 0;
    while (s.xp >= acc + need) { acc += need; level++; need = 100 + (level - 1) * 50; }
    return {
      level,
      current: s.xp - acc,
      need,
      pct: Math.min(100, Math.round((s.xp - acc) / need * 100)),
      toNext: Math.max(0, acc + need - s.xp)
    };
  }
  function addWord(text, translation = '', topic = '') {
    const clean = String(text || '').trim();
    if (!clean) return null;
    const existing = s.words.find(w => w.text.toLowerCase() === clean.toLowerCase());
    if (existing) return existing;
    const word = {
      id: 'w' + Date.now() + Math.random().toString(36).slice(2, 6),
      text: clean,
      translation: String(translation || '').trim(),
      topic: topic || '',
      day: today(),
      box: 0,
      nextReview: today()
    };
    s.words.unshift(word);
    return word;
  }
  function applyTheme() {
    const root = document.documentElement;
    if (s.theme === 'auto') root.removeAttribute('data-theme');
    else root.setAttribute('data-theme', s.theme);
  }
  function exportData() { return JSON.stringify(s, null, 2); }

  window.CN = {
    DATA, KEY, day, today, shiftDate, dayOfYear,
    get state() { return s; },
    load, save, reset, practice, streak, award,
    regenHearts, loseHeart, refillHearts, weeklyXp, league, quests, claimQuest,
    BADGES, checkBadges, notify, levelInfo, addWord, applyTheme, exportData
  };
})();
