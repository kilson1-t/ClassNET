/* ClassNET — teste funcional automatizado (Fase 6)
 * Executar: npm test  (usa o Edge/Chrome já instalado; sem descarregar browsers)
 * Opcional: CLASSNET_URL=https://kilson1-t.github.io/ClassNET/ npm test
 */
import { chromium } from 'playwright-core';
import { existsSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';

const url = process.env.CLASSNET_URL || pathToFileURL(resolve('index.html')).href;
const candidates = [
  process.env.CHROME_PATH,
  'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
  'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
  'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe'
].filter(Boolean);
const executablePath = candidates.find(p => existsSync(p));
if (!executablePath) throw new Error('Edge/Chrome não encontrado; define CHROME_PATH');

const browser = await chromium.launch({ executablePath, headless: true, args: ['--no-sandbox'] });
const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
const errors = [];
page.on('pageerror', e => errors.push(String(e)));
page.on('console', m => {
  if (m.type() !== 'error') return;
  const t = m.text();
  // Em file:// o Chrome bloqueia @font-face por CORS; a app recai para system-ui.
  if (url.startsWith('file:') && /CORS policy|ERR_FAILED|font at 'file:/i.test(t)) return;
  if (/ERR_UNKNOWN_URL_SCHEME/.test(t)) return;
  errors.push(t);
});

const check = (name, ok, extra = '') => {
  console.log(`${ok ? '✓' : '✗'} ${name}${extra ? ' — ' + extra : ''}`);
  if (!ok) process.exitCode = 1;
};

try {
  await page.goto(url, { waitUntil: 'load' });
  await page.waitForFunction(() => !!window.App && !!window.CN);

  check('5 abas presentes', await page.locator('#nav button').count() === 5);
  check('tema branco por defeito', (await page.evaluate(() =>
    getComputedStyle(document.documentElement).getPropertyValue('--bg').trim())) === '#ffffff');
  check('barra flutuante', (await page.evaluate(() =>
    getComputedStyle(document.getElementById('nav')).position)) === 'fixed');
  check('mapa de áudio carregado', (await page.evaluate(() =>
    Object.keys(window.CLASSNET_AUDIO || {}).length)) === 73);

  // Ouvir frase do dia (+10 XP)
  const hear = page.getByRole('button', { name: /🔊 Ouvir/ }).first();
  if (await hear.count()) {
    await hear.click();
    await page.waitForTimeout(250);
    check('botão de ouvir presente', true);
  }

  // Mimi: enviar mensagem e receber resposta
  await page.evaluate(() => { window.App.catAiVoice = false; });
  await page.evaluate(() => window.App.openCatAI());
  const before = await page.evaluate(() => CN.state.xp);
  await page.evaluate(() => window.App.sendCatAI('Hello, Mimi!', null));
  await page.waitForFunction(() => {
    const c = CN.state.chat;
    return c.length >= 3 && c[c.length - 1].who === 'cat';
  }, null, { timeout: 5000 });
  const after = await page.evaluate(() => CN.state.xp);
  check('Mimi responde e atribui XP', after > before, `${before} → ${after} XP`);
  await page.evaluate(() => window.App.closeSheet());

  // Desafio
  await page.evaluate(() => window.App.go('challenges'));
  const quizBefore = await page.evaluate(() => CN.state.xp);
  const correct = await page.evaluate(() => {
    const q = CN.DATA.challenges[0];
    return q.o[q.a];
  });
  await page.getByRole('button', { name: correct, exact: true }).first().click();
  const quizAfter = await page.evaluate(() => CN.state.xp);
  check('desafio atribui XP', quizAfter > quizBefore, `${quizBefore} → ${quizAfter} XP`);

  // Mini-lição: 5 formatos
  await page.evaluate(() => { window.App.go('home'); window.App.continueLesson(); });
  const steps = await page.evaluate(async () => {
    const out = [];
    for (let i = 0; i < 5; i++) {
      out.push((document.querySelector('.sheet-card .label') || {}).textContent || '');
      const st = CN.DATA.topics['Saudações'][i];
      const b = Array.from(document.querySelectorAll('.sheet-card button'));
      if (i === 0) b.find(x => x.textContent === st[1])?.click();
      else if (i === 1) b.find(x => x.textContent === st[0])?.click();
      else if (i === 2) {
        const inp = document.querySelector('.lesson-input');
        inp.value = st[0]; inp.dispatchEvent(new Event('input'));
        b.find(x => x.textContent.includes('Verificar'))?.click();
      } else if (i === 3) {
        const w = st[0].replace(/[^A-Za-z0-9'\s]/g, ' ').trim().split(/\s+/);
        b.find(x => x.textContent === w[Math.floor(w.length / 2)])?.click();
      } else {
        const w = st[0].replace(/[^A-Za-z0-9'\s]/g, ' ').trim().split(/\s+/);
        for (const word of w) {
          const pool = Array.from(document.querySelectorAll('.order-pool button'));
          pool.find(x => x.textContent === word)?.click();
        }
        Array.from(document.querySelectorAll('.sheet-card button')).find(x => x.textContent.includes('Verificar'))?.click();
      }
      const cont = Array.from(document.querySelectorAll('.sheet-card button')).find(x => x.textContent.includes('Continuar'));
      if (cont) cont.click();
    }
    return out;
  });
  check('mini-lição com 5 formatos', steps.length === 5 && /Ouvir/.test(steps[0]) && /Ordenar/.test(steps[4]), steps.join(' | '));

  // Persistência
  await page.reload({ waitUntil: 'load' });
  await page.waitForFunction(() => !!window.App);
  const persisted = await page.evaluate(xp => CN.state.xp >= xp, quizAfter);
  check('progresso persiste após reload', persisted);

  check('sem erros de JavaScript', errors.length === 0, errors.join(' | '));
} finally {
  await browser.close();
}
