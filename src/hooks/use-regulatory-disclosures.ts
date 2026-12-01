import { useState, useEffect } from 'react';

import { fetchRegulatoryDisclosures, regulatoryDisclosuresFallback } from 'src/services/regulatory-disclosures.service';

export function useRegulatoryDisclosures() {
  const [content, setContent] = useState(regulatoryDisclosuresFallback);
  useEffect(() => {
    const controller = new AbortController();
    let request = 0;
    const refresh = async () => {
      const current = ++request;
      try {
        const next = await fetchRegulatoryDisclosures(controller.signal);
        if (!controller.signal.aborted && current === request) setContent(next);
      } catch {
        // Keep the supplied disclosures or the last complete published document readable.
      }
    };
    void refresh();
    window.addEventListener('focus', refresh);
    return () => {
      controller.abort();
      window.removeEventListener('focus', refresh);
    };
  }, []);
  return content;
}
