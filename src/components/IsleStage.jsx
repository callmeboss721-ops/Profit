/** A 3D stage with the tab's main line on a glass panel under it. */
export default function IsleStage({ label, value, sub, hide = false, children }) {
  const blur = `v17-blur ${hide ? 'is-hidden' : ''}`;
  return (
    <div className="isle-stage">
      {children}
      <div className="emp-plaque">
        <span className="emp-plaque-label">{label}</span>
        <span className={`emp-figure ${blur}`} style={{ '--n': Math.max(7, value.length) }} aria-hidden={hide || undefined}>
          <b className="num">{value}</b>
        </span>
        {sub && <span className="emp-plaque-sub">{sub}</span>}
      </div>
    </div>
  );
}
