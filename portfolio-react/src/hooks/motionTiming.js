// Timing comes from the motion tokens (design-tokens section 6); without them there is no animation.
export function readMotionTiming() {
  const style = getComputedStyle(document.documentElement);
  const raw = style.getPropertyValue('--d-reveal').trim();
  // The token is defined in ms; any other unit (e.g. `.64s`) would be misread by parseFloat.
  const duration = raw.endsWith('ms') ? parseFloat(raw) : NaN;
  const easing = style.getPropertyValue('--ease-out').trim();
  return duration > 0 && easing ? { duration, easing } : null;
}
