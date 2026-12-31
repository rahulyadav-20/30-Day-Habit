import { useEffect } from 'react';

/** Lets elements with class "reveal" rise into place as they scroll into view. */
export function useReveal(dependency?: unknown) {
  useEffect(() => {
    const seen = new IntersectionObserver((entries) => {
      for (const e of entries) if (e.isIntersecting) { e.target.classList.add('in'); seen.unobserve(e.target); }
    }, { threshold: 0.12 });
    document.querySelectorAll('.reveal:not(.in)').forEach((el) => seen.observe(el));
    return () => seen.disconnect();
  }, [dependency]);
}
