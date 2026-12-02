import { useState, useEffect } from 'react';

import { fetchAccessibility, accessibilityFallback } from 'src/services/accessibility.service';

export function useAccessibility() {
  const [data, setData] = useState(accessibilityFallback);
  useEffect(() => {
    const controller = new AbortController();
    let request = 0;
    const refresh = async () => {
      const current = ++request;
      try {
        const content = await fetchAccessibility(controller.signal);
        if (!controller.signal.aborted && current === request) setData(content);
      } catch {
        // Retain readable supplied content or the last published content during CMS outages.
      }
    };
    void refresh();
    window.addEventListener('focus', refresh);
    return () => {
      controller.abort();
      window.removeEventListener('focus', refresh);
    };
  }, []);
  return data;
}
