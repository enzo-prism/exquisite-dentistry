import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';

// Resolve a fragment after the destination page, including lazy routes, has mounted.
export function useSectionFragment() {
  const { hash, key } = useLocation();

  useEffect(() => {
    if (hash) document.getElementById(hash.slice(1))?.scrollIntoView({ block: 'start', behavior: 'instant' });
  }, [hash, key]);
}
