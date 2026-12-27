import { useLayoutEffect, useRef } from 'react';

// Glides [data-flip] children to their new spot whenever the list rearranges.
// A change of `group` is a new list, so nothing glides.
function useFlip(group) {
  const ref = useRef(null);
  const last = useRef({ group: null, spots: new Map() });

  useLayoutEffect(() => {
    const root = ref.current;
    if (!root) return;
    const origin = root.getBoundingClientRect();
    const spots = new Map();
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    root.querySelectorAll('[data-flip]').forEach(el => {
      const spot = {};
      const box = el.getBoundingClientRect();
      spot.x = box.left - origin.left;
      spot.y = box.top - origin.top;
      spots.set(el.dataset.flip, spot);
      const before = last.current.group === group && last.current.spots.get(el.dataset.flip);
      if (!before || still || !el.animate) return;
      const dx = before.x - spot.x;
      const dy = before.y - spot.y;
      if (Math.abs(dx) + Math.abs(dy) < 2) return;
      el.animate(
        [{ transform: `translate(${dx}px, ${dy}px)` }, { transform: 'none' }],
        { duration: 650, easing: 'cubic-bezier(.2,.8,.2,1)' }
      );
    });
    last.current = { group, spots };
  });

  return ref;
}

export default useFlip;
