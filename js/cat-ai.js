/* ClassNET — Gatinho IA: conversação local em inglês para iniciantes (A1–A2) */
(function () {
  'use strict';
  const CN = window.CN;

  const norm = t => (t || '').toLowerCase()
    .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .replace(/[’']/g, "'")
    .replace(/[^a-z0-9'\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  const has = (t, words) => words.some(w => {
    const n = norm(w);
    return n && new RegExp('\\b' + n + '\\b', 'i').test(t);
  });
  const used = {};
  function pick(key, arr) {
    const seen = used[key] || (used[key] = new Set());
    let free = arr.map((_, i) => i).filter(i => !seen.has(i));
    if (!free.length) { seen.clear(); free = arr.map((_, i) => i); }
    const i = free[Math.floor(Math.random() * free.length)];
    seen.add(i);
    return arr[i];
  }

  function mistakeTip(t) {
    if (/\bi\s+am\s+name\b|\bmy\s+name\s+is\s+am\b/.test(t)) return 'Dica: diz «My name is Ana», não «I am name».';
    if (/\bi\s+have\s+\d+\s+years\b/.test(t)) return 'Dica: em inglês dizemos «I am 20 years old».';
    if (/\bi\s+am\s+like\b|\bi\s+am\s+want\b|\bi\s+am\s+need\b/.test(t)) return 'Dica: com gostos e vontades, não uses «am»: «I like…», «I want…».';
    if (/\bi\s+is\b|\bhe\s+am\b|\bshe\s+am\b/.test(t)) return 'Dica: I → am, he/she/it → is, we/you/they → are.';
    if (/\bi\s+no\s+like\b|\bi\s+not\s+like\b/.test(t)) return 'Dica: negação com «do»: «I don\'t like…».';
    if (/\bhow\s+old\s+are\s+you\b/.test(t) && /\bi\s+am\s+\d+\s+years\b/.test(t)) return '';
    return '';
  }

  const PT_HINTS = ['ola', 'bom dia', 'boa tarde', 'boa noite', 'como estas', 'tudo bem',
    'obrigado', 'obrigada', 'gosto', 'nao gosto', 'por favor', 'ajuda', 'ensina', 'palavra',
    'como se diz', 'tchau', 'adeus', 'hoje', 'amanha', 'ontem', 'eu sou', 'meu nome', 'portugal']
    .map(norm);

  function phraseCard(seed) {
    const list = CN.DATA && CN.DATA.phrases ? CN.DATA.phrases : [];
    if (!list.length) return { en: 'Practice every day.', pt: 'Pratica todos os dias.' };
    return pick('phrase:' + (seed % 7), list);
  }

  function reply(input, ctx = {}) {
    const t = norm(input);
    const turn = Number(ctx.turn) || 0;
    const name = ctx.name || '';
    const tip = mistakeTip(t);
    const call = name ? ', ' + name : '';

    if (!t) {
      return { en: 'Meow! Say something in English — I am listening 🐾', pt: 'Miau! Diz algo em inglês — estou a ouvir.', tip, prompt: 'Try: "Hello!"' };
    }

    if (has(t, PT_HINTS) && !has(t, ['hello', 'hi', 'ok', 'okay', 'yes', 'no', 'my name is', 'i like', 'i am'])) {
      return {
        en: 'Meow! Let us practise in English 😊 You can say: "Hello!", "I like coffee" or "How are you?"',
        pt: 'Vamos praticar em inglês! Podes dizer «Hello!», «I like coffee» ou «How are you?»',
        tip, prompt: 'Say: "Hello, cat!"'
      };
    }

    // Saudações
    if (has(t, ['hello', 'hi', 'hey', 'good morning', 'good afternoon', 'good evening', 'morning'])) {
      const r = [
        { en: `Meow! Hello${call}! I am Mimi, your English cat. How are you today?`, pt: 'Miau! Olá! Sou a Mimi, a tua gatinha de inglês. Como estás hoje?' },
        { en: `Hi${call}! 🐱 Ready to practise English with me? What did you do today?`, pt: 'Olá! Pronto para praticar inglês comigo? O que fizeste hoje?' },
        { en: `Meow-meow! Nice to see you${call}! Say one sentence in English for me.`, pt: 'Que bom ver-te! Diz uma frase em inglês para mim.' }
      ];
      return Object.assign(pick('greet', r), { tip, prompt: 'Try: "I am fine, thank you."' });
    }

    // Como estás
    if (has(t, ['how are you', 'how r u', 'hows it going', 'how is it going', 'are you ok', 'are you okay'])) {
      const r = [
        { en: 'I am fine, thank you! 🐾 And you? Are you happy today?', pt: 'Estou bem, obrigada! E tu? Estás feliz hoje?' },
        { en: 'Purrfect! 😺 I had a nap. How are you feeling?', pt: 'Perfeita! Tive uma sesta. Como te sentes?' },
        { en: 'I am great! Meow. Tell me: "I am ..." today.', pt: 'Estou ótima! Diz-me: «I am ...» hoje.' }
      ];
      return Object.assign(pick('how', r), { tip, prompt: 'Try: "I am good, thanks!"' });
    }

    // Nome
    if (has(t, ['what is your name', 'your name', 'who are you', 'como te chamas'])) {
      return { en: 'My name is Mimi! 🐱 I am your English cat. What is your name?', pt: 'Chamo-me Mimi! Sou a tua gatinha de inglês. Como te chamas?', tip, prompt: 'Try: "My name is ..."' };
    }
    const nameMatch = (input || t).match(/(?:my name is|i am called|call me|i'm|i am)\s+([A-Za-z]{2,})/i);
    if (nameMatch && !has(t, ['fine', 'good', 'happy', 'tired', 'sad', 'ok', 'okay', 'hungry', 'busy', 'afraid', 'old', 'from', 'a cat', 'a boy', 'a girl', 'learning', 'studying'])) {
      return { en: `Nice to meet you, ${nameMatch[1]}! 😺 What do you like?`, pt: `Muito prazer, ${nameMatch[1]}! O que gostas?`, tip, prompt: 'Try: "I like pizza."' };
    }

    // Idade
    if (has(t, ['how old', 'years old', 'idade', 'anos']) || /\bi\s+have\s+\d+\s+years\b/.test(t)) {
      return { en: 'I am 3 years old 🐱 (in cat years!). In English we say: "I am ... years old." How old are you?', pt: 'Tenho 3 anos (em anos de gato!). Em inglês dizemos «I am ... years old.» Quantos anos tens?', tip, prompt: 'Try: "I am 12 years old."' };
    }

    // Ajuda / ensinar / traduzir / nova frase
    if (has(t, ['help', 'teach', 'learn', 'word', 'phrase', 'translate', 'meaning', 'ajuda', 'ensina', 'palavra', 'como se diz', 'frase'])) {
      const p = phraseCard(turn + input.length);
      return {
        en: `Meow! Here is a useful phrase: "${p.en}" — it means "${p.pt}". Can you repeat it?`,
        pt: `Aqui tens uma frase útil: «${p.en}» — significa «${p.pt}». Consegues repetir?`,
        tip, prompt: 'Repeat the English phrase!'
      };
    }

    // Despedida
    if (has(t, ['bye', 'goodbye', 'see you', 'good night', 'night night', 'tchau', 'adeus'])) {
      return { en: `Bye${call}! 🐾 Come back tomorrow to practise. Meow!`, pt: 'Até já! Volta amanhã para praticar. Miau!', tip, prompt: 'See you soon!' };
    }

    // Agradecimentos / elogios
    if (has(t, ['thank', 'thanks', 'obrigado', 'obrigada', 'well done', 'good job', 'great', 'awesome', 'nice', 'cute', 'love you'])) {
      const r = [
        { en: `You are welcome${call}! 😊 You are doing great. Want another phrase?`, pt: 'De nada! Estás a correr muito bem. Queres outra frase?' },
        { en: 'Purr! Thank you! 🐱 Keep going — say one more English sentence.', pt: 'Ronron! Obrigada! Continua — diz mais uma frase em inglês.' }
      ];
      return Object.assign(pick('thanks', r), { tip, prompt: 'Try: "I like English."' });
    }

    // Gostos
    if (has(t, ['i like', 'i love', 'i enjoy', 'i dont like', "i don't like", 'gosto', 'não gosto', 'nao gosto'])) {
      const neg = has(t, ['dont like', "don't like", 'não gosto', 'nao gosto']);
      return {
        en: neg ? 'Really? Meow, I understand. What food do you like then?' : 'Yum! 🐱 I like fish too. What else do you like?',
        pt: neg ? 'Really? Miau, entendo. Que comida gostas então?' : 'Nhac! Eu também gosto de peixe. O que mais gostas?',
        tip, prompt: 'Try: "I like coffee and music."'
      };
    }

    // Comida / bebida
    if (has(t, ['food', 'eat', 'coffee', 'tea', 'pizza', 'water', 'milk', 'bread', 'fish', 'lunch', 'dinner', 'breakfast', 'hungry', 'comida', 'café'])) {
      return { en: 'Meow, I love fish! 🐟 Do you like coffee or tea? Say: "I like ..."', pt: 'Miau, adoro peixe! Gostas de café ou chá? Diz «I like ...»', tip, prompt: 'Try: "I like coffee."' };
    }

    // Tempo
    if (has(t, ['weather', 'rain', 'sunny', 'sun', 'cold', 'hot', 'wind', 'cloud', 'tempo', 'chuva'])) {
      return { en: 'Today is a good day to learn English! ☀️ Is it sunny or rainy where you are?', pt: 'Hoje é um bom dia para aprender inglês! Está sol ou chuva onde estás?', tip, prompt: 'Try: "It is sunny."' };
    }

    // Rotina / escola / trabalho / hoje
    if (has(t, ['today', 'yesterday', 'tomorrow', 'school', 'work', 'study', 'homework', 'busy', 'morning', 'hoje', 'amanhã', 'ontem', 'escola'])) {
      return { en: 'Nice! 🐾 Tell me more: "Today I ..." What did you do?', pt: 'Fixe! Conta-me mais: «Today I ...» O que fizeste?', tip, prompt: 'Try: "Today I study English."' };
    }

    // Origem / idiomas / morar
    if (has(t, ['from', 'portugal', 'portuguese', 'english', 'language', 'speak', 'live', 'moro', 'lisbon', 'brasil', 'brazil'])) {
      return { en: 'Cool! I speak Meow and English 😺 Where are you from? Say: "I am from ..."', pt: 'Fixe! Eu falo Miau e inglês. De onde és? Diz «I am from ...»', tip, prompt: 'Try: "I am from Portugal."' };
    }

    // Animais
    if (has(t, ['cat', 'dog', 'pet', 'animal', 'bird', 'gato', 'cão', 'cao'])) {
      return { en: 'Meow! 🐱 I am a cat! Do you have a pet? Say: "I have a ..."', pt: 'Miau! Eu sou uma gata! Tens um animal? Diz «I have a ...»', tip, prompt: 'Try: "I have a dog."' };
    }

    // Números
    if (has(t, ['number', 'count', 'one two three', 'how many', 'número', 'números'])) {
      return { en: 'Let us count: one, two, three, four, five! 🐾 Can you count to five in English?', pt: 'Vamos contar: one, two, three, four, five! Consegues contar até cinco em inglês?', tip, prompt: 'Try: "One, two, three, four, five."' };
    }

    // Cores
    if (has(t, ['color', 'colour', 'red', 'blue', 'green', 'yellow', 'black', 'white', 'cor', 'cores'])) {
      return { en: 'I like green and white! 💚 What is your favourite colour? Say: "My favourite colour is ..."', pt: 'Gosto de verde e branco! Qual é a tua cor favorita? Diz «My favourite colour is ...»', tip, prompt: 'Try: "My favourite colour is blue."' };
    }

    // Viagens
    if (has(t, ['travel', 'trip', 'holiday', 'vacation', 'plane', 'airport', 'london', 'new york', 'viajar', 'viagem'])) {
      return { en: 'Meow, adventure! ✈️ Where would you like to go? Say: "I want to go to ..."', pt: 'Miau, aventura! Onde gostarias de ir? Diz «I want to go to ...»', tip, prompt: 'Try: "I want to go to London."' };
    }

    // Perguntas genéricas
    if (/^(what|where|when|why|who|how|do|does|can|is|are|have)\b/.test(t)) {
      return {
        en: 'Good question! 🐱 Try to answer with a full sentence, and I will help you. What do you want to talk about?',
        pt: 'Boa pergunta! Tenta responder com uma frase completa e eu ajudo-te. Do que queres falar?',
        tip, prompt: 'Try: "I like music." or "Help me."'
      };
    }

    // Frase nova do conteúdo (sem repetir o mesmo molde)
    const p = phraseCard(turn + t.length);
    const fb = pick('fallback', [
      { en: `Meow! I like that. 🐾 New phrase: "${p.en}" (${p.pt}). Can you say it?`, pt: `Miau! Gostei. Nova frase: «${p.en}» (${p.pt}). Consegues dizer?` },
      { en: `Purr! Let us learn something new: "${p.en}" — "${p.pt}". Try repeating it!`, pt: `Ronron! Vamos aprender algo novo: «${p.en}» — «${p.pt}». Tenta repetir!` },
      { en: `Nice try! 🐱 Here is a useful sentence: "${p.en}" (${p.pt}). What do you think?`, pt: `Boa tentativa! Aqui tens uma frase útil: «${p.en}» (${p.pt}). O que achas?` },
      { en: `Meow-meow! 😺 Say "${p.en}" (${p.pt}) with me, then tell me something about you.`, pt: `Miau-miau! Diz «${p.en}» (${p.pt}) comigo e depois conta-me algo sobre ti.` }
    ]);
    return Object.assign({}, fb, { tip, prompt: 'Repeat the phrase or say "Help me"' });
  }

  // Modo IA real: função Netlify (/.netlify/functions/mimi) com chave no servidor.
  // Qualquer falha faz a app recair automaticamente no motor local.
  async function remoteReply(text, ctx = {}) {
    if (location.protocol === 'file:') throw new Error('IA real requer HTTPS/Netlify');
    const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
    const timer = controller ? setTimeout(() => controller.abort(), 9000) : null;
    try {
      const res = await fetch('/.netlify/functions/mimi', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: controller ? controller.signal : undefined,
        body: JSON.stringify({
          message: text,
          name: ctx.name || '',
          history: (ctx.history || []).slice(-6)
        })
      });
      if (!res.ok) throw new Error('HTTP ' + res.status);
      const d = await res.json();
      if (!d || !d.en) throw new Error('resposta vazia');
      return {
        en: String(d.en).slice(0, 400),
        pt: String(d.pt || '').slice(0, 400),
        tip: String(d.tip || '').slice(0, 240),
        prompt: String(d.prompt || '').slice(0, 140)
      };
    } finally {
      if (timer) clearTimeout(timer);
    }
  }

  window.CatAI = {
    reply,
    remoteReply,
    starterPrompts: ['Hello, Mimi!', 'How are you?', 'My name is...', 'I like pizza', 'Help me', 'Bye!']
  };
})();
