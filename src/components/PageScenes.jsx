import { CategoryIcon } from './ui';

// One scene per page. Pictures come from scripts/make-v30-scenes.js; numbers come from the person's own data.
const A = '/assets/ui/v30/';
const Pic = ({ n, className = '' }) => <img className={`pg-${n} ${className}`} src={`${A}${n}.webp`} alt="" draggable={false} />;

/** A printer that feeds out the latest entries. */
function Receipt({ d }) {
  return (
    <>
      <span className="pg-paper">
        <span className="pg-paper-in">
          {d.last.map((t) => (
            <span key={t.id} className="pg-line"><i>{t.name}</i><b className="num">{t.amount}</b></span>
          ))}
          {!d.last.length && <span className="pg-line"><i>ยังไม่มีรายการ</i></span>}
        </span>
      </span>
      <Pic n="printer" />
    </>
  );
}

/** A desk calendar on the next appointment's date, and a clock showing the time now. */
function Calendar({ d }) {
  return (
    <>
      <span className="pg-clockbox">
        <Pic n="clock" />
        <i className="pg-hand" style={{ transform: `rotate(${d.hour}deg)` }} />
        <i className="pg-hand is-min" style={{ transform: `rotate(${d.minute}deg)` }} />
      </span>
      <span className="pg-calbox">
        <Pic n="calendar" />
        <small>{d.month}</small>
        <b className="num">{d.day}</b>
      </span>
    </>
  );
}

/** Six months of income and spending as a small skyline. */
function Skyline({ d }) {
  return (
    <span className="pg-city">
      {d.months.map((m) => (
        <span key={m.key} className="pg-block">
          <span className="pg-towers">
            <i className="pg-tower" style={{ '--h': m.income }} />
            <i className="pg-tower is-out" style={{ '--h': m.expense }} />
          </span>
          <small>{m.label}</small>
        </span>
      ))}
    </span>
  );
}

/** Recurring items riding round a loop. */
function Loop({ d }) {
  return (
    <span className="pg-loop">
      <Pic n="track" />
      {d.cats.map((c, i) => (
        <span key={i} className="pg-rider" style={{ animationDelay: `${(-12 / d.cats.length) * i}s` }}><CategoryIcon cat={c} size={36} /></span>
      ))}
    </span>
  );
}

/** The goal mountain: the marker stands as high up the slope as the money saved. */
export function Mountain({ pct }) {
  return (
    <span className="pg-range">
      <Pic n="mountain" />
      {pct != null && (
        <span className="pg-climber" style={{ left: `${35 + 14.4 * pct}%`, top: `${92 - 66 * pct}%` }}><b className="num">{Math.round(pct * 100)}%</b></span>
      )}
    </span>
  );
}

/** A floating home under the sun or the moon, depending on the hour. */
function Island({ d }) {
  return (
    <>
      <i className={`pg-sky ${d.night ? 'is-moon' : ''}`} style={{ transform: `translate(${d.sunX}px, ${d.sunY}px)` }} />
      <Pic n="island" />
    </>
  );
}

function Shelf({ d }) {
  return (
    <span className="pg-shelfbox">
      <Pic n="shelf" />
      {d.cats.map((c, i) => (
        <span key={c.id} className="pg-cubby" style={{ left: `${14.6 + 23.6 * (i % 4)}%`, top: `${i < 4 ? 30 : 74}%` }}><CategoryIcon cat={c} size={30} /></span>
      ))}
    </span>
  );
}

const Scan = ({ n }) => <span className="pg-scanbox"><Pic n={n} /><i className="pg-beam" /></span>;

function Flight() {
  return (
    <>
      <svg className="pg-trail" viewBox="0 0 390 172" preserveAspectRatio="xMaxYMid slice"><path d="M150 168C190 120 236 176 262 136S236 78 300 74" /></svg>
      <i className="pg-cloud" /><i className="pg-cloud is-b" />
      <Pic n="plane" />
    </>
  );
}

export const SCENES = {
  transactions: Receipt,
  appointments: Calendar,
  reportsTab: Skyline,
  reports: () => <Pic n="docs" />,
  recurring: Loop,
  goalsFull: ({ d }) => <Mountain pct={d.pct} />,
  life: Island,
  summary: () => <Pic n="wallet" />,
  wallets: () => <Pic n="fan" />,
  categories: Shelf,
  account: () => <Pic n="passport" />,
  security: () => <Scan n="padlock" />,
  trash: () => <Pic n="bin" />,
  bot: Flight,
  batch: () => <Scan n="phone" />,
};

/** Picture for an empty sheet: a searching glass or a ringing bell, with rings spreading out. */
export function EmptyScene({ kind }) {
  const src = kind === 'bell' ? '/assets/ui/v22/icons/stat-alert-bell.webp' : '/assets/ui/v22/icons/act-search.webp';
  return <span className={`pg-empty is-${kind}`} aria-hidden="true"><i /><i /><i /><img src={src} alt="" draggable={false} /></span>;
}
