import { CITIES, cityFor, cityThumb } from '../lib/cities.js';
import { skinFor } from '../lib/skins.js';

/** Pick the city design. The first choice follows the app style. */
export default function CityPicker({ settings, onPick }) {
  const auto = cityFor({}, skinFor(settings).id);
  const chosen = CITIES.some((c) => c.id === settings?.city) ? settings.city : '';
  const list = [{ id: '', name: 'ตามธีม', note: `ตอนนี้ ${auto.name}`, thumb: auto.id }, ...CITIES.map((c) => ({ id: c.id, name: c.name, note: c.note, thumb: c.id }))];
  return (
    <div className="skins" role="radiogroup" aria-label="ประเภทเมือง">
      {list.map((c) => (
        <button type="button" role="radio" aria-checked={c.id === chosen} key={c.id || 'auto'} className={`skin ${c.id === chosen ? 'is-on' : ''}`} onClick={() => onPick({ city: c.id })}>
          <span className="skin-city" aria-hidden="true"><img src={cityThumb(c.thumb)} alt="" loading="lazy" draggable={false} /></span>
          <b>{c.name}</b>
          <small>{c.note}</small>
        </button>
      ))}
    </div>
  );
}
