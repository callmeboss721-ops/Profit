/** A marble stage with the tab's object standing on it (`bare` for pieces that carry their own plinth) and its main line on a gold plaque. */
export default function IsleStage({ label, value, sub, hide = false, bare = false, children }) {
  const blur = `v17-blur ${hide ? 'is-hidden' : ''}`;
  return (
    <div className={`isle-stage ${bare ? 'is-bare' : ''}`}>
      {!bare && <img className="pg-isle" src="/assets/ui/v39/island.webp" alt="" draggable={false} />}
      <div className="isle-top">{children}</div>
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
