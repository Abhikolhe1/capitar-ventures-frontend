import gsap from 'gsap';
import { type RefObject, useLayoutEffect } from 'react';

import useMediaQuery from '@mui/material/useMediaQuery';

import { reducedRevealMotionQuery } from 'src/hooks/use-site-motion';

// One timeline owns all entrance targets, including the independent layout header.
export function useHeroAnimation(scope: RefObject<HTMLDivElement | null>, ready: boolean) {
  const reducedMotion = useMediaQuery(reducedRevealMotionQuery);
  useLayoutEffect(() => {
    if (!ready || !scope.current) return undefined;
    const context = gsap.context(() => {
      if (reducedMotion) {
        gsap.set('[data-entrance]', { opacity: 1, clearProps: 'transform' });
        return undefined;
      }
      // Keep the entrance content focusable throughout the animation.
        const timeline = gsap.timeline({ defaults: { ease: 'power3.out' } });
        timeline
          .fromTo(
            '[data-entrance="heading"]',
            { opacity: 0, y: 30 },
            { opacity: 1, y: 0, duration: 1.1, clearProps: 'transform' },
            0.15
          )
          .fromTo(
            '[data-entrance="content"]',
            { opacity: 0, y: 24 },
            { opacity: 1, y: 0, duration: 0.9, stagger: 0.1 },
            0.3
          )
          .fromTo(
            '[data-entrance="header"]',
            { opacity: 0, y: -60 },
            { opacity: 1, y: 0, duration: 0.9, clearProps: 'transform' },
            0.55
          )
          .fromTo(
            '[data-entrance="clients"]',
            { opacity: 0, y: 18 },
            { opacity: 1, y: 0, duration: 0.8 },
            0.7
          )
          .fromTo(
            '[data-entrance="background"]',
            { opacity: 0 },
            { opacity: 1, duration: 1.2 },
            0.45
          );
      return () => timeline.kill();
    }, scope);
    return () => context.revert();
  }, [scope, ready, reducedMotion]);
}
