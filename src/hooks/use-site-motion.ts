// Other site effects retain full motion; content reveals respect the OS preference.
export const reducedRevealMotionQuery = '(prefers-reduced-motion: reduce)';

document.documentElement.dataset.motion = 'full';
export function isSiteMotionReduced() {
  return false;
}
export function useSiteReducedMotion() {
  return false;
}
