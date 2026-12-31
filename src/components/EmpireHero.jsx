/**
 * The overview's centrepiece: a floating kingdom that is built up as entries are recorded.
 * Each building's place is its bottom centre on the island, in % of the stage.
 */
const BUILDINGS = [
  { id: 'castle', name: 'ปราสาท', at: 1, x: 50, bottom: 45, w: 50 },
  { id: 'houses', name: 'หมู่บ้าน', at: 3, x: 24, bottom: 29, w: 34 },
  { id: 'bank', name: 'คลังสมบัติ', at: 6, x: 78, bottom: 33, w: 37 },
  { id: 'tower', name: 'หอคอย', at: 10, x: 15, bottom: 45, w: 17 },
];
const src = (n) => `/assets/ui/v35/${n}.webp`;
const place = (b) => ({ left: `${b.x}%`, bottom: `${b.bottom}%`, width: `${b.w}%` });

export default function EmpireHero({ count, amount, total, hide }) {
  const blur = `v17-blur ${hide ? 'is-hidden' : ''}`;
  const built = BUILDINGS.filter((b) => count >= b.at);
  const next = BUILDINGS.find((b) => count < b.at);
  // Back buildings are painted first, so the ones in front overlap them.
  const painted = [...built].sort((a, b) => b.bottom - a.bottom);
  return (
    <div className="emp">
      <div className="emp-stage">
        <i className="emp-glow" />
        <i className="emp-cloud" /><i className="emp-cloud is-b" />
        <span className="emp-bird" /><span className="emp-bird is-b" />
        <div className="emp-land">
          <img className="emp-island" src={src('island')} alt="" draggable={false} />
          {painted.map((b, i) => (
            <span key={b.id} className="emp-spot" style={{ ...place(b), '--d': `${i * 0.35}s` }}>
              <img className="emp-build" src={src(b.id)} alt="" draggable={false} />
              <i className="emp-dust" />
              <i className="emp-glint" />
            </span>
          ))}
          <span key={count} className="emp-spot emp-works" style={{ left: '56%', bottom: '23%', width: '30%', '--d': `${built.length * 0.35}s` }}>
            <img className="emp-build" src={src('crane')} alt="" draggable={false} />
            <img className="emp-hook" src={src('hook')} alt="" draggable={false} />
            <i className="emp-dust is-loop" />
          </span>
          {count > 0 && <span className="emp-coins"><i /><i /><i /><i /></span>}
          {/* The figure is set into the cliff, so it floats with the island. */}
          <div className="emp-plaque">
            <span className="emp-plaque-label">ใช้ได้วันนี้</span>
            <span className={`emp-figure ${blur}`} style={{ '--n': Math.max(7, amount.length) }} aria-hidden={hide || undefined}>
              <b>{amount}</b>
            </span>
            <span className="emp-plaque-sub">
              จาก <span className={blur} aria-hidden={hide || undefined}>{total}</span>
            </span>
          </div>
        </div>
      </div>
      <p className="emp-level">
        <b>อาณาจักรเลเวล {built.length + 1}</b>
        <span>{next ? `บันทึกอีก ${next.at - count} รายการ สร้าง${next.name}` : 'สร้างครบทุกหลังแล้ว'}</span>
      </p>
    </div>
  );
}
