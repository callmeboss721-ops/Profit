---
name: run-profit
description: Build, run, start, screenshot, test and drive the Profit app (CE EMPIRE / CE Money Tracker, the Thai income and expense tracker). Use when asked to open the app, check a change in the real app, take screenshots of its pages in the dark or light theme, try the slip scan or add entries, look for layout overflow on narrow phones, or run its smoke tests.
---

Profit is a React and Vite phone web app served by a small Node server (`server/index.js`). Drive it with
`.claude/skills/run-profit/driver.mjs`: it starts the server on a free port with a throwaway database, opens the
built app in headless Chromium at iPhone size, and runs the commands you pipe in. Paths are relative to the repo root.

**Never drive the live site or sign in to a cloud account.** The bundle points at the owner's production Supabase
project, which holds real money records. The driver blocks every host except localhost and refuses any other `--url`.

## Prerequisites

Node 22.5 or newer (the server uses the built-in `node:sqlite`) and Playwright with its Chromium. In Claude Code
cloud containers both are already installed. Don't add Playwright to this repo.

## Setup and build

```bash
npm ci --no-audit --no-fund
git checkout yarn.lock   # npm ci strips about 370 lines from it, and the deploy workflows install with yarn
npm run build            # about 8 seconds; rerun after every change in src/ or public/
```

## Run (agent path)

```bash
node .claude/skills/run-profit/driver.mjs <<'CMDS'
seed
ss overview
add expense 95 กาแฟ
txs
tab wallets
ss wallets
menu นัดหมาย
ss appointments
theme daylight
ss overview-light
errors
CMDS
```

Screenshots go to `/tmp/profit-shots/` (change with `--out DIR`). **Open them and look.** The run stops at the first
failing command, saves `failure.png` there and exits 1. The server, its data and the browser go away at the end, so
each run starts empty.

| Command | What it does |
|---|---|
| `seed` | Demo balances, entries, budgets, appointments and a goal |
| `tab overview\|wallets\|goals\|ai` | Go to a main tab |
| `menu TEXT` | Open a page by part of its Thai name in the menu; `menu` alone just opens the menu |
| `add income\|expense AMOUNT NOTE` | Save an entry through the + button and quick-add sheet |
| `slip AMOUNT` | Make a mock bank slip, scan it with the real on-device OCR, stop at the review step |
| `txs` | List the saved entries, to check that a save really stuck |
| `theme slate\|daylight` | Dark or light theme |
| `size WIDTH [HEIGHT]` | Resize; 320 is the narrowest phone worth checking |
| `overflow` | List text that runs past the right edge of the top screen (sideways scrollers are skipped) |
| `click TEXT-or-SELECTOR`, `fill SELECTOR VALUE`, `press KEY`, `upload FILE...` | Act on the top sheet or page |
| `wait MS-or-TEXT`, `text`, `eval JS`, `ss [NAME]`, `home`, `open` | Wait, read text, run JS, screenshot, close sheets, reload |
| `errors` | Fail if the page threw or logged an error. End every script with it |

Menu names that work with `menu`: `บัญชี & ตั้งค่า`, `รายการทั้งหมด`, `นัดหมาย`, `ตู้เซฟ`, `การแจ้งเตือน`,
`บัญชี & วอลเล็ท` (goes to the wallets tab), `งบรายเดือน`, `หมวดหมู่`, `กฎจัดหมวด`, `รายการประจำ`, `รายงานขั้นสูง`, `สรุปรายสัปดาห์`, `ค้นหา`,
`สแกนสลิป`, `สิ่งที่ต้องทำ`, `เป้าหมาย`, `พยากรณ์`, `การ์ดสรุป`, `บอท`, `PIN`, `ถังขยะ`, `AI & Cloud`, `โปรไฟล์`, `เสียง`.

Slip scan, from picture to saved entry (about 10 seconds):

```bash
node .claude/skills/run-profit/driver.mjs <<'CMDS'
slip 145
ss slip-review
click บันทึกทั้งหมด
wait 800
txs
errors
CMDS
```

### Which data mode

- **Default: local data.** `/api/bootstrap` answers 401 and the app keeps everything in `localStorage`, exactly as on
  the live site outside Telegram. Use this unless the change is in `server/`.
- **`--api`: server data.** Entries go through the REST API into the throwaway SQLite file. `seed` and `theme` only
  work in local mode.

### Against the Vite dev server

Saves the rebuild while iterating on styles:

```bash
npx vite --port 5173 --strictPort > /tmp/vite.log 2>&1 &
timeout 30 bash -c 'until curl -sf http://localhost:5173 >/dev/null; do sleep 0.5; done'
node .claude/skills/run-profit/driver.mjs --url http://localhost:5173 <<'CMDS'
seed
size 320 640
overflow
ss narrow
errors
CMDS
lsof -ti:5173 -sTCP:LISTEN | xargs -r kill
```

## Direct invocation

Most of `src/lib` that has no `@/` or browser imports loads straight into Node:

```bash
node --input-type=module -e "
import { parseQuickCommandLine } from './src/lib/quickCommand.js';
import { DEFAULT_CATEGORIES } from './src/lib/categories.js';
console.log(parseQuickCommandLine('เติมน้ำมัน 1200 visa', { categories: DEFAULT_CATEGORIES }));"
```

`localEngine.js` and `slipIntelligence.js` don't: load them through Vite's `ssrLoadModule` with a fake
`window.localStorage`, as `scripts/sandbox-smoke.mjs` does.

## Test

```bash
npm run test:smoke   # 11 checks, about 1 second; needs dist/ from the build
```

## Gotchas

- **Old pictures after a change:** `public/sw.js` serves files that keep their name (icons, pictures) from its cache
  first, and its requests slip past Playwright's `route` blocking. The driver blocks service workers for both reasons.
- **Coins or a pill over the screenshot:** saving an entry shows an amount pill, plus flying coins for income, for
  2 seconds. Use `wait 2500` before `ss` if it matters.
- **"ใช้ได้วันนี้ ฿ 0" is often right:** with no monthly target the app allows about ฿500 a day, so one larger entry
  today brings it to zero. The ring reads `settings.monthlySpendTarget`, not the per-category budgets.
- **Entry refused:** quick add won't save when the note matches no category. `add` then picks the first one (ค่าข้าว),
  so don't read that as the app's own guess.
- **Dates in hand-made data:** `lifeTasks.dueDate` and `lifeGoals.deadline` must be `YYYY-MM-DD`; full ISO strings
  show up raw on the Life OS page.
- **Hidden tabs stay in the DOM:** visited tabs are only `hidden`, so plain selectors match elements that aren't on
  screen. Filter to visible ones, as the driver does.
- **Replacing a picture:** `/assets` is served as immutable for a year, so give a changed image a new file name.

## Troubleshooting

- **`dist/ is missing`**: run `npm run build`.
- **`Playwright not found`**: install it outside the repo and set `NODE_PATH` to that `node_modules`.
- **`FAIL menu ...` with a timeout**: no menu row contains that text. Run `menu` and then `text` to list the rows.
- **`blocked hosts: telegram.org`** is normal: `index.html` loads the Telegram script, and the app works without it.
