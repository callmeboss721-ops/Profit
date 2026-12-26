import MiniIcon from './MiniIcon';
import { sfx } from '../lib/soundFx';

/**
 * Atelier button: variants gold | soft | cyan | income | expense, sizes sm | md | lg.
 * Spawns a light ripple from the press point and taps the shared UI sound.
 */
export default function CeButton({
  children,
  variant = 'gold',
  size = 'md',
  icon,
  iconRight,
  block = false,
  className = '',
  onClick,
  type = 'button',
  disabled,
  ...rest
}) {
  const handleClick = (event) => {
    const el = event.currentTarget;
    if (typeof document !== 'undefined' && !window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
      const rect = el.getBoundingClientRect();
      const ripple = document.createElement('span');
      const diameter = Math.max(rect.width, rect.height) * 2.1;
      ripple.className = 'v18-ripple';
      ripple.style.width = `${diameter}px`;
      ripple.style.height = `${diameter}px`;
      ripple.style.left = `${event.clientX - rect.left - diameter / 2}px`;
      ripple.style.top = `${event.clientY - rect.top - diameter / 2}px`;
      el.appendChild(ripple);
      window.setTimeout(() => ripple.remove(), 620);
    }
    sfx.tap();
    onClick?.(event);
  };

  return (
    <button
      type={type}
      className={`v18-btn v18-btn--${variant} v18-btn--${size} ${block ? 'v18-btn--block' : ''} ${className}`}
      onClick={handleClick}
      disabled={disabled}
      {...rest}
    >
      {icon ? <MiniIcon name={icon} size={size === 'sm' ? 16 : 18} /> : null}
      <span className="v18-btn-label">{children}</span>
      {iconRight ? <MiniIcon name={iconRight} size={16} /> : null}
    </button>
  );
}
