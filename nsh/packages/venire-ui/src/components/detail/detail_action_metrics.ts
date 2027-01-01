// Flutter ConnectedButtonGroup._resolveDisplayItems for icon-only segments.
// Width is the card's inner Wrap width, not the global window width.
export function identityActionMetrics(width: number, count: number) {
  const height = width >= 320 ? 42 : width >= 260 ? 38 : 36;
  const spacing = 2;
  const item = height + 6;
  const fullWidth = count * item + Math.max(0, count - 1) * spacing;
  const visible = fullWidth <= width ? count
    : Math.min(count, Math.max(1, Math.floor((width - item) / (item + spacing))));
  return {height, visible, overflow: visible < count};
}
