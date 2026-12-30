#!/usr/bin/env node
// Drives the built app in headless Chromium. Reads one command per line from stdin; see SKILL.md.
//   node .claude/skills/run-profit/driver.mjs [--url URL] [--out DIR] [--width N] [--height N] [--api] <<'CMDS'
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import net from 'node:net';
import readline from 'node:readline';
import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { stripVTControlCharacters } from 'node:util';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..');
const STORE_KEY = 'ce_money_tracker_standalone_v4'; // BASE_STORAGE_KEY in src/lib/localEngine.js
const LOCAL = new Set(['localhost', '127.0.0.1']);

const args = process.argv.slice(2);
const opt = (name, fallback) => (args.includes(name) ? args[args.indexOf(name) + 1] : fallback);
const OUT = path.resolve(opt('--out', '/tmp/profit-shots'));
const WIDTH = Number(opt('--width', 390));
const HEIGHT = Number(opt('--height', 844));
const API = args.includes('--api');
fs.mkdirSync(OUT, { recursive: true });

let baseUrl = opt('--url', '');
if (baseUrl && !LOCAL.has(new URL(baseUrl).hostname)) {
  console.error('--url must be localhost: the live site holds real data');
  process.exit(2);
}

let chromium;
try {
  ({ chromium } = createRequire(import.meta.url)('playwright'));
} catch {
  console.error('Playwright not found. Install it outside this repo and point NODE_PATH at its node_modules.');
  process.exit(2);
}

let server;
let dataDir;
async function startServer() {
  if (!fs.existsSync(path.join(ROOT, 'dist/index.html'))) throw new Error('dist/ is missing, run: npm run build');
  const port = await new Promise((resolve, reject) => {
    const s = net.createServer().once('error', reject);
    s.listen(0, '127.0.0.1', () => {
      const { port: free } = s.address();
      s.close(() => resolve(free));
    });
  });
  dataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'profit-run-'));
  // A minimal environment, so database, bot and AI keys from the shell never reach the server.
  const env = { PATH: process.env.PATH, HOME: process.env.HOME, PORT: String(port), DATA_DIR: dataDir, NODE_ENV: 'development', BOT_POLLING: 'false' };
  // Without this flag /api/bootstrap answers 401 as on the live site, and the app keeps data in localStorage.
  if (API) env.ALLOW_DEV_PREVIEW = 'true';
  const log = fs.openSync(path.join(OUT, 'server.log'), 'w');
  server = spawn(process.execPath, ['server/index.js'], { cwd: ROOT, env, stdio: ['ignore', log, log] });
  baseUrl = `http://127.0.0.1:${port}`;
  for (let i = 0; i < 50; i++) {
    if (server.exitCode !== null) break;
    if (await fetch(`${baseUrl}/api/health`).then((r) => r.ok, () => false)) return;
    await new Promise((r) => setTimeout(r, 200));
  }
  throw new Error(`server did not start, see ${OUT}/server.log`);
}

function demo(state) {
  const now = new Date();
  const iso = now.toISOString();
  const at = (days, h = 12) => {
    const d = new Date(now);
    d.setDate(d.getDate() + days);
    d.setHours(h, 0, 0, 0);
    return d;
  };
  const ymd = (days) => at(days).toLocaleDateString('en-CA');
  const meta = { createdAt: iso, updatedAt: iso, deletedAt: null };
  const opening = { 'w-cash-default': 3200, 'w-bank-default': 48500, 'w-truemoney-default': 850, 'w-usdt-default': 120 };
  state.wallets = state.wallets.map((w) => ({ ...w, initialBalance: opening[w.id] ?? 0, updatedAt: iso }));
  state.transactions = [
    [0, 'expense', 185, 'exp-food', 'ข้าวเที่ยง'],
    [0, 'expense', 1200, 'exp-travel', 'เติมน้ำมัน'],
    [-1, 'income', 32000, 'inc-salary', 'เงินเดือน'],
    [-2, 'expense', 2450, 'exp-utility', 'ค่าไฟ'],
    [-4, 'income', 4500, 'inc-sales', 'ขายของออนไลน์'],
    [-9, 'expense', 890, 'exp-shopping', 'เสื้อผ้า'],
    [-35, 'expense', 3100, 'exp-fun', 'เที่ยวทะเล'],
  ].map(([day, type, amount, categoryId, note], i) => ({
    id: `demo-tx-${i}`, type, amount, amountTHB: amount, currency: 'THB', fxRate: 1, categoryId, note, walletId: 'w-bank-default',
    toWalletId: null, toAmount: null, fee: 0, slipId: null, tags: [], date: (day ? at(day) : now).toISOString(), ...meta,
  }));
  // The overview ring reads this total; the budgets below are per category.
  state.settings = { ...state.settings, monthlySpendTarget: 20000 };
  state.budgets = [['exp-food', 6000], ['exp-travel', 1500]].map(([categoryId, amount]) => ({ id: `demo-${categoryId}`, categoryId, amount, period: 'monthly', ...meta }));
  // dueDate and deadline must be YYYY-MM-DD, never full ISO strings.
  state.lifeTasks = [['จ่ายค่าเน็ต', 1, 'high'], ['นัดหมอฟัน', 5, 'normal']].map(([title, day, priority], i) => ({
    id: `demo-task-${i}`, title, notes: '', area: 'personal', priority, status: 'todo', dueDate: ymd(day), dueTime: null, recurrence: 'none', subtasks: [], linkedTx: null, linkedTxId: null, completedAt: null, ...meta,
  }));
  state.lifeGoals = [{ id: 'demo-goal', title: 'เงินสำรองฉุกเฉิน', area: 'finance', targetValue: 100000, currentValue: 42000, unit: 'บาท', deadline: ymd(180), color: '#E4C98B', milestones: [], ...meta }];
  return state;
}

const errors = [];
const blocked = new Set();
let browser;
let page;
let shots = 0;

const visible = (selector) => page.locator(selector).filter({ visible: true });
const sheet = () => visible('section.sheet').last();

/** Playwright waits for motion to stop, which looping backgrounds never do, so animations are finished by hand. */
async function settle() {
  await page.evaluate(async () => {
    await new Promise((r) => setTimeout(r, 350));
    for (const a of document.getAnimations()) {
      if (a.effect?.getComputedTiming().iterations !== Infinity) a.finish();
    }
    await Promise.all([...document.images].filter((i) => i.getClientRects().length && i.loading !== 'lazy' && !i.complete).map((i) => i.decode().catch(() => {})));
  });
}

async function open() {
  await page.goto(baseUrl, { waitUntil: 'domcontentloaded' });
  await page.locator('.v17-dock').waitFor();
  await page.locator('#boot').waitFor({ state: 'detached' });
}

const readState = () => page.evaluate((k) => JSON.parse(localStorage.getItem(k) || 'null'), STORE_KEY);
async function editState(fn) {
  const state = await readState();
  if (API || !state) throw new Error('this needs local data mode (run without --api)');
  await page.evaluate(([k, v]) => localStorage.setItem(k, v), [STORE_KEY, JSON.stringify(fn(state))]);
  await open();
}

async function home() {
  for (let i = 0; i < 6; i++) {
    if (await visible('section.sheet').count()) await page.keyboard.press('Escape');
    else if (await visible('.legacy-overlay').count()) await visible('.legacy-bar button').first().click();
    else return;
    await page.waitForTimeout(150);
  }
  throw new Error('could not get back to the main tabs');
}

const commands = {
  open,
  home,
  async seed() {
    await editState(demo);
  },
  async theme(name) {
    if (!['slate', 'daylight'].includes(name)) throw new Error('theme slate|daylight');
    await editState((s) => ({ ...s, settings: { ...s.settings, theme: name } }));
  },
  async tab(id) {
    await home();
    await page.locator(`#nav-${id}`).click();
    await page.locator(`.v17-shell[data-tab="${id}"]`).waitFor();
  },
  async menu(text) {
    await home();
    await page.locator('.v17-top-actions .v17-pill-btn--icon').click();
    await sheet().waitFor();
    if (!text) return;
    // Prefer a row whose title starts with the text: the account row's subtitle mentions other pages.
    const rows = sheet().locator('.inset-row');
    const titled = rows.filter({ hasText: new RegExp(`^\\s*${text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}`) });
    const row = ((await titled.count()) ? titled : rows.filter({ hasText: text })).first();
    const isWallets = (await row.innerText()).startsWith('บัญชี & วอลเล็ท'); // switches to the wallets tab, opens no page
    await row.click();
    await page.getByRole('dialog', { name: 'เมนู', exact: true }).waitFor({ state: 'detached' });
    await visible(isWallets ? '.v17-shell[data-tab="wallets"]' : 'section.sheet, .legacy-overlay').first().waitFor();
  },
  async add(rest) {
    const [, type, amount, note] = rest.match(/^(income|expense)\s+([\d.]+)\s+(.+)$/) || [];
    if (!type) throw new Error('add income|expense AMOUNT NOTE');
    await home();
    await page.locator('#nav-plus').click();
    await page.locator(type === 'income' ? '.v17-radial-item--inc' : '.v17-radial-item--exp').click();
    await page.fill('#quick-amount', amount);
    await page.fill('#quick-note', note);
    // An unknown note leaves no category chosen, and the app then refuses to save.
    if (!(await sheet().locator('.c-chip-art.on').count())) await sheet().locator('.c-chip-art').first().click();
    await sheet().getByRole('button', { name: 'บันทึก', exact: true }).click();
    await page.locator('#quick-amount').waitFor({ state: 'detached' });
  },
  async click(target) {
    const byCss = /^[#.[]/.test(target);
    const scope = (await visible('section.sheet').count()) ? sheet() : (await visible('.legacy-overlay').count()) ? visible('.legacy-overlay').last() : page.locator('body');
    const found = byCss ? page.locator(target) : scope.locator('button, a, [role=button], label').filter({ hasText: target });
    await found.filter({ visible: true }).first().click();
  },
  async fill(rest) {
    const [, selector, value] = rest.match(/^(\S+)\s+(.*)$/) || [];
    if (!selector) throw new Error('fill SELECTOR VALUE');
    await visible(selector).first().fill(value);
  },
  async upload(rest) {
    const files = rest.split(/\s+/).map((f) => path.resolve(f));
    await page.locator('section.sheet input[type=file], .legacy-overlay input[type=file]').last().setInputFiles(files);
  },
  /** Makes a mock bank slip, scans it through the real on-device OCR and stops at the review step. */
  async slip(amount) {
    if (!(Number(amount) > 0)) throw new Error('slip AMOUNT');
    const file = path.join(OUT, `mock-slip-${amount}.png`);
    const paper = await browser.newPage({ viewport: { width: 500, height: 760 } });
    const today = new Date().toLocaleDateString('th-TH', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'Asia/Bangkok' });
    await paper.setContent(`<body style="margin:0;padding:30px;font:22px sans-serif;background:#fff;color:#111"><h2>โอนเงินสำเร็จ</h2><p>${today} 12:15 น.</p>
      <p>จาก นาย ทดสอบ ระบบ<br>K PLUS xxx-x-x1234-x</p><p>ไปยัง ร้านกาแฟตัวอย่าง<br>SCB xxx-x-x5678-x</p>
      <p>เลขที่รายการ: ${Date.now()}ABC</p><p>จำนวน: ${Number(amount).toFixed(2)} บาท</p><p>ค่าธรรมเนียม: 0.00 บาท</p></body>`);
    await paper.screenshot({ path: file });
    await paper.close();
    await commands.menu('สแกนสลิป');
    await commands.upload(file);
    await sheet().getByRole('button', { name: /^บันทึกทั้งหมด/ }).waitFor({ timeout: 70000 });
    return file;
  },
  async press(key) {
    await page.keyboard.press(key);
  },
  async wait(target) {
    if (/^\d+$/.test(target)) await page.waitForTimeout(Number(target));
    else await page.getByText(target).filter({ visible: true }).first().waitFor();
  },
  async size(rest) {
    const [width, height = HEIGHT] = rest.split(/\s+/).map(Number);
    await page.setViewportSize({ width, height });
  },
  async ss(name) {
    await settle();
    const file = path.join(OUT, `${name || `shot-${++shots}`}.png`);
    await page.screenshot({ path: file });
    return file;
  },
  async text() {
    const top = (await visible('section.sheet').count()) ? sheet() : (await visible('.legacy-overlay').count()) ? visible('.legacy-overlay').last() : page.locator('.v17-shell');
    return top.innerText();
  },
  async txs() {
    const list = API
      ? await page.evaluate(() => fetch('/api/bootstrap').then((r) => r.json()).then((d) => d.transactions))
      : (await readState())?.transactions;
    return (list || []).filter((t) => !t.deletedAt).map((t) => `${t.type}\t${t.amount} ${t.currency}\t${t.categoryId}\t${t.note}`).join('\n') || '(none)';
  },
  async overflow() {
    const bad = await page.evaluate(() => {
      const root = [...document.querySelectorAll('section.sheet, .legacy-overlay')].pop() || document.querySelector('.v17-shell');
      const inScroller = (e) => {
        for (let p = e.parentElement; p && p !== root; p = p.parentElement) if (/auto|scroll/.test(getComputedStyle(p).overflowX)) return true;
        return false;
      };
      return [...root.querySelectorAll('*')].filter((e) => e.children.length === 0 && e.textContent.trim() && e.getClientRects().length && e.getBoundingClientRect().right > innerWidth + 1 && !inScroller(e))
        .map((e) => `${e.tagName.toLowerCase()}.${String(e.className).split(' ')[0]} "${e.textContent.trim().slice(0, 40)}"`);
    });
    return bad.join('\n') || 'no text past the right edge';
  },
  async eval(js) {
    return JSON.stringify(await page.evaluate(js), null, 1);
  },
  async errors() {
    if (errors.length) throw new Error(`page errors:\n${errors.join('\n')}`);
    return `no page errors; blocked hosts: ${[...blocked].join(', ') || 'none'}`;
  },
};

async function cleanup() {
  await browser?.close().catch(() => {});
  server?.kill();
  if (dataDir) fs.rmSync(dataDir, { recursive: true, force: true });
}

let code = 0;
try {
  if (!baseUrl) await startServer();
  browser = await chromium.launch();
  const context = await browser.newContext({
    viewport: { width: WIDTH, height: HEIGHT },
    deviceScaleFactor: 2,
    hasTouch: true,
    locale: 'th-TH',
    timezoneId: 'Asia/Bangkok',
    // public/sw.js answers from its cache first and hides its requests from the route below.
    serviceWorkers: 'block',
  });
  context.setDefaultTimeout(8000);
  // The bundle points at the production Supabase project, so nothing but localhost is reachable.
  await context.route((url) => !LOCAL.has(url.hostname) && url.protocol.startsWith('http'), (route) => {
    blocked.add(new URL(route.request().url()).hostname);
    return route.abort();
  });
  page = await context.newPage();
  page.on('pageerror', (e) => errors.push(e.stack || String(e)));
  page.on('console', (m) => {
    const from = m.location().url;
    // tesseract reports harmless settings through console.error; a Vite server without the API fails every /api call.
    const expected = (args.includes('--url') ? /\/api\// : /\/api\/bootstrap/).test(from) || m.text().startsWith('Warning: Parameter not found') || (/^https?:/.test(from) && !LOCAL.has(new URL(from).hostname));
    if (m.type() === 'error' && !expected) errors.push(`console: ${m.text()} (${from})`);
  });
  await open();
  console.log(`ready ${baseUrl} (${API ? 'server data' : 'local data'})`);

  for await (const raw of readline.createInterface({ input: process.stdin })) {
    const line = raw.trim();
    if (!line || line.startsWith('#')) continue;
    if (line === 'quit') break;
    const [, name, rest] = line.match(/^(\S+)\s*(.*)$/);
    if (!Object.hasOwn(commands, name)) throw new Error(`unknown command "${name}". Known: ${Object.keys(commands).join(' ')} quit`);
    try {
      const out = await commands[name](rest);
      console.log(`ok ${line}${out ? `\n${out}` : ''}`);
    } catch (err) {
      code = 1;
      console.log(`FAIL ${line}\n${stripVTControlCharacters(err.message)}`);
      if (!process.stdin.isTTY) {
        await page.screenshot({ path: path.join(OUT, 'failure.png') }).catch(() => {});
        console.log(`stopped, screen saved to ${OUT}/failure.png`);
        break;
      }
    }
  }
} catch (err) {
  code = 1;
  console.error(err.message);
} finally {
  await cleanup();
}
process.exit(code);
