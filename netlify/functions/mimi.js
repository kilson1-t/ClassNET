/* ClassNET — Mimi (Gatinho IA) com modelo de linguagem real.
 * Variáveis de ambiente no Netlify:
 *   MIMI_API_KEY   (ou OPENAI_API_KEY)  — chave da API
 *   MIMI_API_BASE  (opcional)          — endpoint compatível com OpenAI Chat Completions
 *   MIMI_MODEL     (opcional)          — modelo, por defeito gpt-4o-mini
 * Sem chave configurada devolve 503 e a app usa automaticamente a Mimi local.
 */
const SYSTEM = `És a Mimi, uma gatinha professora de inglês para iniciantes portugueses (A1-A2).
Regras:
- Fala SEMPRE em inglês muito simples, 1 a 2 frases curtas, simpática e encorajadora.
- Usa ocasionalmente um emoji de gato. Nunca uses português no campo "en".
- Se o aluno escrever em português ou cometer um erro, corrige com gentileza e dá um exemplo curto.
- Faz sempre uma pergunta simples para manter a conversa.
- Responde APENAS com JSON válido, sem markdown, com as chaves:
  {"en": "resposta em inglês simples", "pt": "tradução em português de Portugal", "tip": "dica curta em pt-PT ou vazio", "prompt": "Try: \\"exemplo em inglês\\""}
Exemplo: {"en":"Meow! Nice to meet you, Ana! 🐱 What did you do today?","pt":"Miau! Muito prazer em conhecer-te, Ana! O que fizeste hoje?","tip":"Usa «Today I ...» para falar do teu dia.","prompt":"Try: \\"Today I study English.\\""}`;

exports.handler = async event => {
  if (event.httpMethod !== 'POST') {
    return { statusCode: 405, body: JSON.stringify({ error: 'Use POST' }) };
  }
  const key = process.env.MIMI_API_KEY || process.env.OPENAI_API_KEY;
  if (!key) {
    return {
      statusCode: 503,
      body: JSON.stringify({ error: 'MIMI_API_KEY não configurada no Netlify' })
    };
  }
  let body;
  try { body = JSON.parse(event.body || '{}'); }
  catch (e) { return { statusCode: 400, body: JSON.stringify({ error: 'JSON inválido' }) }; }

  const message = String(body.message || '').trim().slice(0, 300);
  if (!message) return { statusCode: 400, body: JSON.stringify({ error: 'Mensagem vazia' }) };

  const history = Array.isArray(body.history)
    ? body.history.slice(-6).map(m => ({
        role: m.who === 'user' ? 'user' : 'assistant',
        content: String(m.en || '').slice(0, 300)
      }))
    : [];
  const name = String(body.name || '').trim().slice(0, 40);
  const messages = [
    { role: 'system', content: SYSTEM + (name ? `\nO nome do aluno é ${name}.` : '') },
    ...history,
    { role: 'user', content: message }
  ];

  const endpoint = process.env.MIMI_API_BASE || 'https://api.openai.com/v1/chat/completions';
  const model = process.env.MIMI_MODEL || 'gpt-4o-mini';
  try {
    const res = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + key },
      body: JSON.stringify({ model, messages, temperature: 0.7, max_tokens: 220, response_format: { type: 'json_object' } })
    });
    if (!res.ok) {
      return { statusCode: 502, body: JSON.stringify({ error: 'Modelo indisponível: ' + res.status }) };
    }
    const data = await res.json();
    const raw = data.choices && data.choices[0] && data.choices[0].message && data.choices[0].message.content;
    const parsed = JSON.parse(String(raw || '{}'));
    if (!parsed.en) return { statusCode: 502, body: JSON.stringify({ error: 'Resposta inválida do modelo' }) };
    return {
      statusCode: 200,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        en: String(parsed.en).slice(0, 400),
        pt: String(parsed.pt || '').slice(0, 400),
        tip: String(parsed.tip || '').slice(0, 240),
        prompt: String(parsed.prompt || '').slice(0, 140)
      })
    };
  } catch (e) {
    return { statusCode: 502, body: JSON.stringify({ error: 'Falha ao falar com o modelo' }) };
  }
};
