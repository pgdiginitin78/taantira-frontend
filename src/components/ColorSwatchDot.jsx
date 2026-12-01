export function ColorSwatchDot({ colorHex = '#641B32', className = 'h-5 w-5' }) {
  const safeHex = /^#[0-9A-Fa-f]{6}$/.test(String(colorHex || '')) ? colorHex : '#641B32';
  return (
    <span className={`inline-flex shrink-0 overflow-hidden rounded-full ${className}`}>
      <svg viewBox="0 0 24 24" aria-hidden="true" className="h-full w-full">
        <circle cx="12" cy="12" r="12" fill={safeHex} />
      </svg>
    </span>
  );
}

export default ColorSwatchDot;
