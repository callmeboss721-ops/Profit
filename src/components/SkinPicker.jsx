import { SKINS, skinFor } from '../lib/skins.js';

export default function SkinPicker({ settings, onPick }) {
  const active = skinFor(settings);
  return (
    <div className="skins" role="radiogroup" aria-label="สไตล์ของแอป">
      {SKINS.map((s) => (
        <button
          type="button"
          role="radio"
          aria-checked={s === active}
          key={`${s.theme}-${s.id}`}
          className={`skin ${s === active ? 'is-on' : ''}`}
          onClick={() => onPick({ theme: s.theme, skin: s.id })}
        >
          <span className={`skin-look skin-look--${s.id || s.theme}`} style={{ '--a': s.swatch[0], '--b': s.swatch[1], '--c': s.swatch[2] }} aria-hidden="true"><i /><i /><i /></span>
          <b>{s.name}</b>
          <small>{s.note}</small>
        </button>
      ))}
    </div>
  );
}
