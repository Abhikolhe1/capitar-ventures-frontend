import type { RefObject } from 'react';

import gsap from 'gsap';
import { useLayoutEffect } from 'react';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

import useMediaQuery from '@mui/material/useMediaQuery';

import { scheduleScrollRefresh } from 'src/hooks/scroll-refresh';
import { reducedRevealMotionQuery } from 'src/hooks/use-site-motion';

import { websiteTokens } from 'src/theme/website-theme';

gsap.registerPlugin(ScrollTrigger);

export function useProofTextFill(scope: RefObject<HTMLElement | null>, signature: string) {
  const reducedMotion = useMediaQuery(reducedRevealMotionQuery);
  useLayoutEffect(() => {
    if (!scope.current) return undefined;
    const media = gsap.matchMedia();
    const context = gsap.context(() => {
      media.add('all', () => {
        const heading = scope.current?.querySelector<HTMLElement>('#proof-heading');
        const words = heading?.querySelectorAll<HTMLElement>('[data-proof-word]');
        if (!heading || !words?.length) return;
        if (reducedMotion) {
          gsap.set(words, { color: websiteTokens.proof.ink });
          return;
        }
        gsap.set(words, { color: websiteTokens.proof.mutedInk });
        gsap.to(words, {
          color: websiteTokens.proof.ink,
          duration: 0.15, stagger: 0.12, ease: 'none',
          // Fill finishes when the whole section sits centred in the viewport.
          scrollTrigger: { trigger: heading, start: 'top 85%', endTrigger: scope.current, end: 'center center', scrub: 0.2 },
        });
      });
    }, scope);
    const cancelRefresh = scheduleScrollRefresh();
    return () => { cancelRefresh(); media.revert(); context.revert(); };
  }, [scope, signature, reducedMotion]);
}
