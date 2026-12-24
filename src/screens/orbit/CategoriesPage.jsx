import { useMemo, useState } from 'react';
import { Plus, Search, Shapes, Trash2 } from 'lucide-react';
import { useStore } from '../../lib/store';
import { signed } from '../../lib/calc';
import { CATEGORY_COLORS } from '../../lib/categories';
import { ICON_MAP, ICON_NAMES } from '../../lib/iconSet';
import { fmtBase, normalizeBase } from '../../lib/money';
import { Sheet, useUi } from '../../components/ui';
import OrbIcon from '../../components/orbit/OrbIcon';

const FALLBACK_ICON = ICON_MAP.ellipsis;

function CategoryForm({ initial, defaultType, onClose }) {
  const { saveCategory, deleteCategory, activeTx } = useStore();
  const { confirm, toast } = useUi();
  const isNew = !initial?.id;

  const [type, setType] = useState(initial?.type || defaultType || 'expense');
  const [name, setName] = useState(initial?.name || '');
  const [icon, setIcon] = useState(initial?.icon || 'ellipsis');
  const [color, setColor] = useState(initial?.color || CATEGORY_COLORS[6]);
  const [busy, setBusy] = useState(false);

  const usedCount = useMemo(
    () => (initial?.id ? activeTx.filter((t) => t.categoryId === initial.id).length : 0),
    [activeTx, initial?.id],
  );
  const Glyph = ICON_MAP[icon] || FALLBACK_ICON;

  const save = async () => {
    const trimmed = name.trim();
    if (!trimmed) {
      toast('กรุณาตั้งชื่อหมวดหมู่');
      return;
    }
    if (busy) return;
    setBusy(true);
    try {
      await saveCategory({
        id: initial?.id,
        type,
        name: trimmed.slice(0, 60),
        icon,
        color,
        order: initial?.order ?? 999,
      });
      toast(isNew ? 'เพิ่มหมวดหมู่แล้ว' : 'บันทึกการแก้ไขแล้ว');
      onClose();
    } catch (err) {
      toast(err?.message || 'บันทึกหมวดหมู่ไม่สำเร็จ');
    } finally {
      setBusy(false);
    }
  };

  const remove = async () => {
    if (!initial?.id || busy) return;
    const ok = await confirm({
      title: `ลบหมวด "${initial.name}"?`,
      message: usedCount > 0
        ? `หมวดนี้ถูกใช้ใน ${usedCount} รายการ รายการเดิมจะยังอยู่แต่จะแสดงเป็นไม่ระบุหมวด`
        : 'ย้ายหมวดนี้ไปยังถังขยะ (กู้คืนได้)',
      okText: 'ลบหมวด',
      danger: true,
    });
    if (!ok) return;
    setBusy(true);
    try {
      await deleteCategory(initial.id);
      toast('ลบหมวดหมู่แล้ว');
      onClose();
    } catch (err) {
      toast(err?.message || 'ลบหมวดหมู่ไม่สำเร็จ');
      setBusy(false);
    }
  };

  return (
    <Sheet title={isNew ? 'เพิ่มหมวดหมู่' : 'แก้ไขหมวดหมู่'} onClose={onClose}>
      <div className="stack" style={{ gap: 14 }}>
        <div className="ok-preview">
          <OrbIcon icon={Glyph} color={color} size={52} />
          <div className="col grow" style={{ gap: 1 }}>
            <b style={{ fontSize: 15 }}>{name.trim() || 'ชื่อหมวดหมู่'}</b>
            <span className="ok-muted">{type === 'expense' ? 'หมวดรายจ่าย' : 'หมวดรายรับ'}</span>
          </div>
        </div>

        {isNew && (
          <div className="ok-seg">
            <button type="button" className={`${type === 'expense' ? 'on t-out' : ''}`} onClick={() => setType('expense')}>
              รายจ่าย
            </button>
            <button type="button" className={`${type === 'income' ? 'on t-in' : ''}`} onClick={() => setType('income')}>
              รายรับ
            </button>
          </div>
        )}

        <div className="ok-field">
          <label htmlFor="cat-name">ชื่อหมวดหมู่</label>
          <input
            id="cat-name"
            className="ok-input"
            value={name}
            maxLength={60}
            placeholder="เช่น ค่ากาแฟ, เงินเดือน"
            onChange={(e) => setName(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.nativeEvent.isComposing && e.keyCode !== 229) save();
            }}
          />
        </div>

        <div className="ok-field">
          <span className="ok-label">สีประจำหมวด</span>
          <div className="ok-swatches">
            {CATEGORY_COLORS.map((c) => (
              <button
                key={c}
                type="button"
                className={`ok-swatch ${color.toLowerCase() === c.toLowerCase() ? 'on' : ''}`}
                style={{ background: c }}
                onClick={() => setColor(c)}
                aria-label={`เลือกสี ${c}`}
                aria-pressed={color.toLowerCase() === c.toLowerCase()}
              />
            ))}
          </div>
        </div>

        <div className="ok-field">
          <span className="ok-label">ไอคอน ({ICON_NAMES.length} แบบ)</span>
          <div className="ok-iconpick" role="listbox" aria-label="เลือกไอคอนหมวดหมู่">
            {ICON_NAMES.map((key) => {
              const Icon = ICON_MAP[key];
              return (
                <button
                  key={key}
                  type="button"
                  role="option"
                  aria-selected={icon === key}
                  aria-label={key}
                  className={icon === key ? 'on' : ''}
                  onClick={() => setIcon(key)}
                >
                  <Icon size={19} strokeWidth={1.8} aria-hidden="true" />
                </button>
              );
            })}
          </div>
        </div>

        <div className="ok-btn-row">
          {!isNew && (
            <button type="button" className="ok-btn ok-btn--danger" onClick={remove} disabled={busy}>
              <Trash2 size={16} aria-hidden="true" /> ลบหมวดนี้
            </button>
          )}
          <button type="button" className="ok-btn ok-btn--gold" onClick={save} disabled={busy}>
            {busy ? 'กำลังบันทึก…' : isNew ? 'เพิ่มหมวดหมู่' : 'บันทึกการแก้ไข'}
          </button>
        </div>
      </div>
    </Sheet>
  );
}

export default function CategoriesPage() {
  const { categories, activeTx, fxMap, settings } = useStore();
  const base = normalizeBase(settings.baseCurrency);
  const hide = Boolean(settings.hideBalance);
  const fmt = (v) => fmtBase(v, { base, fxMap, hide });

  const [tab, setTab] = useState('expense');
  const [q, setQ] = useState('');
  const [form, setForm] = useState(null);

  const stats = useMemo(() => {
    const map = new Map();
    for (const t of activeTx) {
      if (t.type !== 'expense' && t.type !== 'income') continue;
      const s = signed(t, fxMap);
      const cur = map.get(t.categoryId) || { count: 0, total: 0 };
      cur.count += 1;
      cur.total += Math.abs(s);
      map.set(t.categoryId, cur);
    }
    return map;
  }, [activeTx, fxMap]);

  const list = useMemo(() => {
    const s = q.trim().toLowerCase();
    return categories
      .filter((c) => !c.deletedAt && c.type === tab)
      .filter((c) => !s || c.name.toLowerCase().includes(s))
      .slice()
      .sort((a, b) => {
        const ua = stats.get(a.id)?.total || 0;
        const ub = stats.get(b.id)?.total || 0;
        if (ua !== ub) return ub - ua;
        return (a.order ?? 0) - (b.order ?? 0);
      });
  }, [categories, tab, q, stats]);

  const allList = useMemo(
    () => categories.filter((c) => !c.deletedAt && c.type === tab),
    [categories, tab],
  );
  const totalUsed = allList.reduce((s, c) => s + (stats.get(c.id)?.total || 0), 0);
  const tabCount = categories.filter((c) => !c.deletedAt && c.type === tab).length;

  return (
    <>
      <section className="ok-hero">
        <div className="ok-hero__top">
          <div className="ok-hero__main">
            <span className="ok-hero__label">หมวดหมู่ที่ใช้งานอยู่</span>
            <span className="ok-hero__value">{tabCount}</span>
            <span className="ok-hero__alt">
              {tab === 'expense' ? 'รายจ่าย' : 'รายรับ'}รวม {fmt(totalUsed)}
            </span>
          </div>
          <OrbIcon icon={Shapes} tone={tab === 'expense' ? 'coral' : 'emerald'} size={62} />
        </div>
        <div className="ok-actions" style={{ gridTemplateColumns: '1fr 1fr' }}>
          <button type="button" className="ok-action" onClick={() => setForm({ type: tab })}>
            <OrbIcon icon={Plus} tone="gold" size={34} />
            <span>เพิ่มหมวดใหม่</span>
          </button>
          <button type="button" className="ok-action" onClick={() => { setTab(tab === 'expense' ? 'income' : 'expense'); setQ(''); }}>
            <OrbIcon icon={Shapes} tone={tab === 'expense' ? 'emerald' : 'coral'} size={34} />
            <span>ดูหมวด{tab === 'expense' ? 'รายรับ' : 'รายจ่าย'}</span>
          </button>
        </div>
      </section>

      <section className="ok-card">
        <div className="ok-seg" role="tablist" aria-label="ประเภทหมวดหมู่">
          <button type="button" role="tab" aria-selected={tab === 'expense'} className={tab === 'expense' ? 'on t-out' : ''} onClick={() => setTab('expense')}>
            หมวดรายจ่าย
          </button>
          <button type="button" role="tab" aria-selected={tab === 'income'} className={tab === 'income' ? 'on t-in' : ''} onClick={() => setTab('income')}>
            หมวดรายรับ
          </button>
        </div>
        <div className="ok-search">
          <Search size={17} aria-hidden="true" />
          <input
            className="ok-input"
            type="search"
            placeholder="ค้นหาชื่อหมวดหมู่"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            aria-label="ค้นหาชื่อหมวดหมู่"
          />
        </div>
      </section>

      {list.length === 0 ? (
        <div className="ok-empty ok-card">
          <OrbIcon icon={Shapes} tone="violet" size={50} />
          <span className="ok-empty__title">{q ? 'ไม่พบหมวดที่ค้นหา' : 'ยังไม่มีหมวดในประเภทนี้'}</span>
          <span className="ok-empty__text">แตะปุ่มเพิ่มหมวดใหม่เพื่อตั้งชื่อ ไอคอน และสีได้ตามต้องการ</span>
          <button type="button" className="ok-btn ok-btn--gold ok-btn--sm" onClick={() => setForm({ type: tab })}>
            <Plus size={15} aria-hidden="true" /> เพิ่มหมวดหมู่
          </button>
        </div>
      ) : (
        <div className="ok-cat-grid">
          {list.map((c) => {
            const st = stats.get(c.id);
            return (
              <button key={c.id} type="button" className="ok-cat-tile" onClick={() => setForm(c)} aria-label={`แก้ไขหมวด ${c.name}`}>
                <OrbIcon icon={ICON_MAP[c.icon] || FALLBACK_ICON} color={c.color} size={42} />
                <span className="ok-cat-tile__name">{c.name}</span>
                <span className="ok-cat-tile__meta">
                  <span>{st?.count || 0} รายการ</span>
                  <b>{st?.total ? fmt(st.total) : '—'}</b>
                </span>
              </button>
            );
          })}
        </div>
      )}

      {form && (
        <CategoryForm
          initial={form.id ? form : null}
          defaultType={form.type || tab}
          onClose={() => setForm(null)}
        />
      )}
    </>
  );
}
