import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';

// Scrolls to the section named in the URL hash (e.g. /#features),
// or back to the top when navigating to a page without a hash.
export default function useScrollToHash() {
  const { pathname, hash, key } = useLocation();

  useEffect(() => {
    if (hash) {
      const target = document.getElementById(decodeURIComponent(hash.slice(1)));
      if (target) {
        target.scrollIntoView();
        return;
      }
    }
    window.scrollTo(0, 0);
  }, [pathname, hash, key]);
}
