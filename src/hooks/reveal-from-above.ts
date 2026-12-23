import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

import { reducedRevealMotionQuery } from 'src/hooks/use-site-motion';

gsap.registerPlugin(ScrollTrigger);

type RevealVars = Pick<gsap.TweenVars, 'opacity' | 'y' | 'duration' | 'stagger' | 'ease'>;

// Every scroll transition continues from the current visual state, including exits.
export function createDirectionalReveal(
  targets: gsap.TweenTarget,
  trigger: Element,
  from: RevealVars,
  to: RevealVars,
  start = 'top 70%',
  minDuration = 1.1
) {
  const media = gsap.matchMedia();
  media.add({ all: 'all', reduced: reducedRevealMotionQuery }, context => {
    if (context.conditions?.reduced) {
      gsap.set(targets, { opacity: 1, clearProps: 'transform' });
      return undefined;
    }

    let active: gsap.core.Tween | undefined;
    const duration = Math.max(minDuration, Number(to.duration || minDuration));
    const hasFocus = () => trigger.contains(document.activeElement);
    const revealImmediately = () => {
      active?.kill();
      gsap.set(targets, { ...to, duration: 0, stagger: 0, overwrite: 'auto' });
    };
    const hide = (upward: boolean) => {
      if (hasFocus()) return;
      active?.kill();
      active = gsap.to(targets, {
        ...from,
        y: upward ? -Math.abs(Number(from.y || 0)) : Math.abs(Number(from.y || 0)),
        duration,
        ease: 'power2.inOut',
        stagger: typeof to.stagger === 'number' ? { each: to.stagger, from: 'end' } : to.stagger,
        overwrite: 'auto',
      });
    };
    const show = () => {
      if (hasFocus()) {
        revealImmediately();
        return;
      }
      active?.kill();
      active = gsap.to(targets, { ...to, duration, overwrite: 'auto' });
    };
    // Opacity and transform keep the content available in the accessibility tree.
    gsap.set(targets, from);
    trigger.addEventListener('focusin', revealImmediately);
    const controller = ScrollTrigger.create({
      trigger, start, end: 'bottom top',
      onEnter: show,
      onEnterBack: show,
      onLeave: () => hide(true),
      onLeaveBack: () => hide(false),
    });
    if (hasFocus()) revealImmediately();
    else if (!controller.isActive) {
      // Refresh/history restoration may begin in the middle of the page.
      gsap.set(targets, { ...from, y: window.scrollY > controller.end ? -Math.abs(Number(from.y || 0)) : Math.abs(Number(from.y || 0)) });
    }
    return () => {
      trigger.removeEventListener('focusin', revealImmediately);
      active?.kill();
      controller.kill();
    };
  });
  return () => media.revert();
}
