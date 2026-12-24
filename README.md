# CE Money Tracker Pro (Telegram Mini App — Full-Stack Serverless & PWA)

แอปบันทึกรายรับ-รายจ่าย โอนระหว่างวอลเล็ท รองรับทั้ง **บาท (THB)**, **USDT** และพอร์ตคริปโตหลายเหรียญ แนบสลิป Multimodal (**Gemini 4 Hydrogen**) ซิงก์คลาวด์หลายผู้ให้บริการ (**Vercel Neon Postgres · Base44 · Firebase**) พร้อมแท็บ **ชีวิต (Sovereign Manifest-First Experience)**

## One-Click Deploy / Remix on Vercel & Multi-Cloud Live URLs
- [![Deploy with Vercel](https://vercel.com/button)](https://vercel.com/new/clone?repository-url=https%3A%2F%2Fgithub.com%2Fcallmeboss721-ops%2Fce-money-tracker-pro-v22&env=SESSION_SECRET,AUTH_SECRET,GEMINI_API_KEY,BASE44_APP_ID,BASE44_USER_TOKEN&project-name=ce-money-tracker-pro-remix&repository-name=ce-money-tracker-pro-remix) **One-Click Clone / Remix Unified Full-Stack App**
- **Live Vercel Production (Unified Main App)**: https://ce-money-tracker-pro.vercel.app
- **Live Base44 Hosted App**: https://ce-money-tracker-pro-4ea46406.base44.app · [Base44 Builder & Entities](https://app.base44.com/apps/6b1e45c28522029e4ea46406)
- **Live Personal CFO AI Agent**: https://ce-cfo-agent.vercel.app

## สถานะการพัฒนา (ครบสมบูรณ์ทุกเฟส)
- ✅ **เฟส 1**: ดีไซน์ Dark Luxury / Velvet Plum + Glassmorphism, เมนูล่าง 5 ช่อง, วอลเล็ทพร้อมโลโก้ทางการครบ 31 แบรนด์ (`logos.json`), หมวดหมู่เริ่มต้นครบชุด, บันทึกรายรับ/รายจ่าย/แนบสลิป (ดูเต็มจอ), งบประมาณ, หน้าบัญชี
- ✅ **เฟส 2**: โอนระหว่างวอลเล็ท (พร้อมค่าธรรมเนียมและโอนข้ามสกุลเงิน), รองรับ **USDT** (ทศนิยมสูงสุด 4 ตำแหน่ง) + ดึง/ตั้งเรท THB/USDT สด, ระบบ **แท็ก (#Tags)** พร้อมกรองและดูรายงานตามแท็ก
- ✅ **เฟส 3**: **รายการประจำ** (รายวัน/สัปดาห์/เดือน/ปี ทำงานอัตโนมัติ), **รายงานและส่งออกขั้นสูง** (กรองช่วงวันที่/วอลเล็ท/แท็ก ส่งออก CSV & JSON), **รหัส PIN 4–6 หลัก** (เข้ารหัส Scrypt + จำกัดการเดาสุ่ม), **ถังขยะกู้คืนข้อมูล + ประวัติการแก้ไข (Audit Log)**
- ✅ **เฟส 4**: **บอทแจ้งเตือน Telegram 24 ชม. (Full-Stack Serverless บน Vercel)** ผูก Webhook + ปุ่มเปิดแอปอัตโนมัติ แจ้งเตือนงบประมาณ แจ้งเตือนรายการประจำ สรุปรายวันผ่าน Vercel Cron (`20:00 น.` เวลาไทย) รองรับคำสั่ง `/summary`, `/in`, `/out` และแกะข้อความแจ้งเตือนธนาคารอัตโนมัติ

## วิธี Deploy แบบ Full-Stack Serverless บน Vercel (แนะนำ)
1. นำเข้ารีโป `callmeboss721-ops/ce-money-tracker-pro` ที่หน้า `https://vercel.com/new`
2. ในหมวด **Environment Variables** บน Vercel ให้ตั้งค่า:
   - `BOT_TOKEN` = โทเคนบอทจาก `@BotFather`
   - `OWNER_TELEGRAM_ID` = *(แนะนำ)* รหัสตัวเลขบัญชี Telegram ของคุณ เพื่อล็อกให้บอทและแอปรับคำสั่งเฉพาะคุณคนเดียว
   - `SESSION_SECRET` = ข้อความสุ่มยาวอย่างน้อย 32 ตัวอักษร
   - *(ตัวเลือกสำหรับเก็บข้อมูลถาวรข้าม Cold Start)* กดเชื่อม **Upstash Redis / Vercel KV** ในแท็บ **Storage** ของโปรเจกต์ Vercel ระบบจะเติม `KV_REST_API_URL` และ `KV_REST_API_TOKEN` ให้อัตโนมัติ
3. กด **Deploy** — เมื่อเปิดแอปครั้งแรก ระบบจะผูก **Telegram Webhook (`/api/telegram/webhook`)** และตั้งปุ่ม **Menu Button (`CE Money`)** บนบอท Telegram ให้อัตโนมัติทันที!

## วิธีรันด้วย Node.js (22+) หรือ Docker
```bash
cp .env.example .env
npm install
npm run build
npm start        # Production server ที่พอร์ต 4173
```

```bash
docker build -t ce-money-tracker-pro .
docker run -d \
  -p 4173:4173 \
  -e BOT_TOKEN="ใส่_BOT_TOKEN_จาก_BotFather" \
  -e BOT_POLLING="true" \
  -e SESSION_SECRET="ใส่_SECRET_สุ่มยาวอย่างน้อย_32_ตัวอักษร" \
  -v ce_money_data:/app/data \
  --name ce-money-tracker \
  ce-money-tracker-pro
```

---

## Shared Layout Utilities — Dark Glass Tile (v19.1)

ไทล์ที่ใช้ร่วมกันทั้งแอป (หมวดหมู่ในโมดัล, การ์ดแบรนด์/ร้านค้า, bento แดชบอร์ด, กระดานราคา, กิจวัตร LifeOS)
ใช้ chrome ชุดเดียวกันจาก `src/styles/ce-v191-entry-modal.css` (หัวข้อ *Shared tile utilities*)
แต่ละพื้นที่มีสิทธิ์กำหนดเฉพาะค่าที่ต่างกัน (จำนวนคอลัมน์, padding, การจัดเรียง) — ห้ามลอก border/พื้นหลัง/สถานะเลือกไปประกาศซ้ำ

| Utility | หน้าที่ |
| --- | --- |
| `.ce-tile-grid` | กริดพื้นฐาน `display: grid; gap: 10px; width: 100%` |
| `.ce-glass-tile` | ไทล์กระจก Dark Glass: มุมโค้ง 16px, เส้นขอบ hairline, พื้นหลัง `rgba(13,28,49)` |
| `.ce-glass-tile.on` | สถานะเลือก: ขอบ + พื้นหลังโทนทอง (`--accent-2`) |
| `.ce-tile-label` | ป้ายสูงสุด 2 บรรทัด (`-webkit-line-clamp: 2`) ไม่ดันความกว้างของคอลัมน์ |
| `.ce-brand-mark` | โลโก้แบรนด์แบบ de-matted: ไม่มีจาน/ขอบ/filter, `object-fit: contain` |

ปรับโทนไทล์ผ่านตัวแปร CSS ต่อรายการ: `--tile-bg`, `--tile-border`, `--tile-on-border`, `--tile-ink`
(ค่าเริ่มต้นให้ใช้ได้ทันทีโดยไม่ต้องประกาศอะไรเพิ่ม)

```jsx
<div className="grid-cats ce-tile-grid">
  {cats.map((c) => (
    <button
      key={c.id}
      type="button"
      className={`ce-glass-tile ${value === c.id ? 'on' : ''}`.trim()}
      aria-pressed={value === c.id}
      onClick={() => onPick(c)}
    >
      <CategoryIcon cat={c} />
      <span className="ce-tile-label">{c.name}</span>
    </button>
  ))}
</div>
```

พื้นที่มีเดลต้าอยู่แล้ว — แก้ที่เดิมเท่านั้น: `.grid-cats` (3 คอลัมน์, 4 คอลัมน์ที่ ≥430px),
`.merchant-strip`, `.summary-bento`, `.summary-tickers`, `.deck-habits`
(ไฟล์ `src/styles/ce-v191-entry-modal.css` ส่วน *Per-surface deltas*)

---

## ชุดไอคอน Optical FX v4.1 — วิธีเพิ่มไอคอนใหม่

ไอคอนโปร่งใส 32 ตัว (`act-` · `badge-` · `cat-` · `nav-` · `wallet-`) เก็บที่
`public/assets/ui/optical-v41/<group>/<id>.png` (512px) และ `.webp` (256px)
ทะเบียนกลางอยู่ที่ `public/assets/ui/icons-manifest.json` (id, group, label, accent, png, webp)

ขั้นตอนเพิ่มไอคอนใหม่:

1. **สร้างไฟล์อาร์ต** — PNG 512px + WebP 256px พื้นหลังโปร่งใส 32-bit RGBA (ห้าม flatten ลงพื้นทึบ)
   วางที่ `public/assets/ui/optical-v41/<group>/<id>.png|.webp`
   โดย `<group>` มาจากคำนำหน้า id: `act` → `actions`, `badge` → `badges`, `cat` → `categories`, `nav` → `nav`, `wallet` → `wallets`
   (แมปนี้อยู่ใน `OPTICAL_V41_GROUPS` ของ `src/lib/uiAssets.js` — id ที่ไม่ตรงคำนำหน้าจะ resolve ไม่ได้)
2. **ลงทะเบียนใน manifest** — เพิ่มรายการใน `public/assets/ui/icons-manifest.json` (`id`, `group`, `label`, `accent`, `png`, `webp`)
   แล้วอัปเดต `count` และ `groups`
3. **เพิ่ม path แบบ canonical** (ถ้าต้องอ้างตรง) — `CE_CANONICAL_ASSETS` ใน `src/lib/asset-map.ts`
4. **เรียกใช้** — `<OpticalIcon id="cat-coffee-cup" size={28} />` จาก `src/components/ui.jsx`
   (path สร้างอัตโนมัติเป็น `assets/ui/optical-v41/<group>/<id>.webp` ผ่าน `opticalIconUrl()`)
5. **ไอคอนหมวดหมู่** — ผูกใน `OPTICAL` ของ `src/lib/categoryArt.js` เป็น `icon → [opticalId, accentHex]`
   เพื่อให้ `CategoryIcon` ใช้ไอคอน Optical คู่กับโทนสีของหมวด
6. **Empty state** — ใช้ `<OpticalEmptyState iconId="badge-sovereign-crest" title={...} subtitle={...} />`
   (`src/components/OpticalEmptyState.jsx`) แทนหน้าว่าง โดยมี halo กระจกและลาย guilloche ให้อัตโนมัติ

**ไอคอนในแผงออกแบบไอคอน (LifeOS / ฟอร์มกิจวัตร)** ใช้ชุดลายเส้น ไม่ใช่ Optical:
เพิ่มชื่อใน `ICON_MAP` ของ `src/lib/iconSet.js` (`ICON_NAMES` ถูกสร้างจากคีย์นี้)
พร้อมวางไฟล์ `public/assets/ui/png/glyph/<name>.png` (ตั้ง alias ได้ที่ `GLYPH_ALIASES` ใน `src/lib/uiAssets.js`)

กฎที่ต้องยึด:

- **ห้ามแก้ไข ลบ หรือเขียนทับ** `public/assets/logos/**` และ Brand Kit marks
  (`mark-32..512.png`, `ce-empire-lockup.png`, `ce-empire-emblem.png`)
  โลโก้บนไทล์กระจกใช้สำเนา de-matted ผ่าน `opticalLogoUrl()` → `assets/ui/brand-optical/**`
- ห้ามใส่ CSS `filter` ทับไอคอนหรือโลโก้ และห้ามใส่พื้นหลังทึบหลังอาร์ต
- ใช้ cyan `#3fe0ff` เฉพาะจุดเน้นตามที่ระบุ `accent` ใน manifest
- แอนิเมชันทั้งหมดต้องเคารพ `prefers-reduced-motion` (ดู `src/styles/jaguar-spk-motion-fx-v2.4.css`)
- ตรวจก่อนส่ง: `npm run build` และเปิดดูไทล์/ไอคอนจริงบนมือถือ (411px) ว่าไม่มี overflow และไม่มี console error
