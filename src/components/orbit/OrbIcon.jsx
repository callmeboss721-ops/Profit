/**
 * Glossy glass-squircle icon tile (the orb language from the reference art).
 * Pass a lucide icon component through `icon`, a preset `tone`, or a raw `color`.
 */

function hexToRgb(hex) {
  const h = String(hex || '').replace('#', '');
  const full = h.length === 3 ? h.split('').map((c) => c + c).join('') : h;
  if (full.length < 6) return null;
  const n = parseInt(full.slice(0, 6), 16);
  if (Number.isNaN(n)) return null;
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function mix(hex, target, ratio) {
  const rgb = hexToRgb(hex);
  if (!rgb) return hex;
  const t = target === 'white' ? 255 : 0;
  const c = rgb.map((v) => Math.round(v + (t - v) * ratio));
  return `rgb(${c[0]}, ${c[1]}, ${c[2]})`;
}

function colorVars(color) {
  if (!hexToRgb(color)) return undefined;
  return {
    '--orb-1': mix(color, 'white', 0.52),
    '--orb-2': mix(color, 'white', 0.08),
    '--orb-3': mix(color, 'black', 0.42),
    '--orb-glow': `${color}88`,
  };
}

export default function OrbIcon({
  icon: Icon,
  tone = 'gold',
  color,
  size = 44,
  radius,
  label,
  glow = true,
  className = '',
  style,
}) {
  if (!Icon) return null;
  const glyph = Math.max(12, Math.round(size * 0.46));
  return (
    <span
      className={`orb-tile orb-${tone} ${glow ? '' : 'orb-tile--flat'} ${className}`.replace(/\s+/g, ' ').trim()}
      style={{
        width: size,
        height: size,
        borderRadius: radius ?? Math.round(size * 0.3),
        ...(color ? colorVars(color) : null),
        ...style,
      }}
      role={label ? 'img' : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : 'true'}
    >
      <Icon size={glyph} strokeWidth={1.9} aria-hidden="true" />
    </span>
  );
}
