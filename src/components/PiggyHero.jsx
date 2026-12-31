/** The overview's centrepiece: a gold piggy bank that coins drop into. `count` changes make it hop. */
export default function PiggyHero({ count, label, children }) {
  return (
    <div className="pig" role="img" aria-label={label}>
      <div className="pig-stage" aria-hidden="true">
        <i className="pig-glow" />
        <span className="pig-coins"><i /><i /><i /></span>
        <img key={count} className="pig-img" src="/assets/ui/v34/piggy.webp" alt="" draggable={false} />
        <i className="pig-glint" /><i className="pig-glint is-b" /><i className="pig-glint is-c" />
      </div>
      <div className="pig-core">{children}</div>
    </div>
  );
}
