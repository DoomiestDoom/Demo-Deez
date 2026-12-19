type Rect = { left: number; top: number; right: number; bottom: number };
type Side = 'top' | 'bottom' | 'left' | 'right';

const gap = 16;

export function placeGuide(target: Rect, card: { width: number; height: number }, bounds: Rect) {
  const left = target.left - bounds.left;
  const right = bounds.right - target.right;
  const above = target.top - bounds.top;
  const below = bounds.bottom - target.bottom;

  // Follow the nearest screen edge as the toolbars move on rotation.
  // Favor a full-height card over a scrollable one if it fits beside the target.
  const nearSide = Math.min(left, right) < Math.min(above, below);
  const beside =
    Math.max(left, right) >= card.width + gap && (nearSide || Math.max(above, below) < card.height + gap);
  const side: Side = beside ? (right > left ? 'right' : 'left') : below > above ? 'bottom' : 'top';
  const available = Math.max(0, above, below);
  const inset = available <= gap ? 0 : gap;
  const screenHeight = bounds.bottom - bounds.top;
  const maxHeight = beside ? screenHeight : Math.min(screenHeight, available - inset);
  const height = Math.min(card.height, maxHeight);
  let x = (target.left + target.right - card.width) / 2;
  let y = (target.top + target.bottom - height) / 2;
  if (side === 'right') x = target.right + gap;
  if (side === 'left') x = target.left - gap - card.width;
  if (side === 'bottom') y = target.bottom + inset;
  if (side === 'top') y = target.top - inset - height;
  return {
    left: Math.max(bounds.left, Math.min(x, bounds.right - card.width)),
    top: Math.max(bounds.top, Math.min(y, bounds.bottom - height)),
    side,
    maxHeight,
  };
}
