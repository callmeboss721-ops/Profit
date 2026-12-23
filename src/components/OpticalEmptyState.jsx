import { OpticalIcon } from './ui';

/**
 * List-screen empty state — an Optical v4.1 glyph orbiting slowly inside a glass
 * halo, with the recommendation copy in the system's standard ink tones.
 * The glyph spins only when `prefers-reduced-motion` is not set (see CSS).
 */
export default function OpticalEmptyState({ iconId = 'badge-sovereign-crest', title, subtitle, children }) {
  return (
    <section className="ce-optical-empty">
      <span className="ce-optical-empty-halo" aria-hidden="true">
        <OpticalIcon id={iconId} size={72} className="ce-optical-empty-icon" />
      </span>
      {title && <p className="ce-optical-empty-title">{title}</p>}
      {subtitle && <p className="ce-optical-empty-sub">{subtitle}</p>}
      {children}
    </section>
  );
}
