import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';

const reduced = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

// Keep the reflection under the finger or mouse without rendering the React tree on every move.
function reflect(event) {
  const control = event.target.closest('button:enabled, a.copy, .dropzone, .choices label');
  if (!control || reduced()) return;
  const rect = control.getBoundingClientRect();
  const x = event.type === 'keydown' ? rect.width / 2 : event.clientX - rect.left;
  const y = event.type === 'keydown' ? rect.height / 2 : event.clientY - rect.top;
  control.style.setProperty('--x', x + 'px');
  control.style.setProperty('--y', y + 'px');
  if (event.type === 'pointermove' || !control.animate) return;
  const stretch = Math.min(0.08, 6 / rect.width);
  control.animate(
    [
      { scale: '1' },
      { scale: String(1 - stretch), offset: 0.2 },
      { scale: String(1 + stretch * 0.62), offset: 0.55 },
      { scale: '1' },
    ],
    { duration: 370, easing: 'ease-out' },
  );
  // Some browsers would apply the clip to the entire button instead of its highlight.
  if (!window.KeyframeEffect || !('pseudoElement' in window.KeyframeEffect.prototype)) return;
  const radius = Math.hypot(Math.max(x, rect.width - x), Math.max(y, rect.height - y));
  control.animate(
    [
      { clipPath: 'circle(0px at ' + x + 'px ' + y + 'px)', opacity: 0.95 },
      { clipPath: 'circle(' + radius + 'px at ' + x + 'px ' + y + 'px)', opacity: 0 },
    ],
    { pseudoElement: '::after', duration: 490, easing: 'ease-out' },
  );
}

export const feedback = {
  onPointerMove: reflect,
  onPointerDown: (event) => {
    if (event.button === 0) reflect(event);
  },
  onKeyDown: (event) => {
    if (!event.repeat && ['Enter', ' '].includes(event.key)) reflect(event);
  },
};

export function Switch({ label, value, children }) {
  const ref = useRef(null);
  useLayoutEffect(() => {
    const bar = ref.current;
    const current = bar.querySelector('[aria-pressed=true]');
    if (!current) return;
    function measure() {
      bar.style.setProperty('--left', current.offsetLeft + 'px');
      bar.style.setProperty('--width', current.offsetWidth + 'px');
    }
    measure();
    const observer = new ResizeObserver(measure);
    for (const button of bar.children) observer.observe(button);
    return () => observer.disconnect();
  }, [value]);
  return (
    <div className="switch" ref={ref} role="group" aria-label={label}>
      {children}
    </div>
  );
}

export function Dropdown({ label, trigger, className, children }) {
  const [open, setOpen] = useState(false);
  const root = useRef(null);
  const opener = useRef(null);
  useEffect(() => {
    if (!open) return;
    function outside(event) {
      if (!root.current?.contains(event.target)) setOpen(false);
    }
    document.addEventListener('pointerdown', outside);
    document.addEventListener('focusin', outside);
    return () => {
      document.removeEventListener('pointerdown', outside);
      document.removeEventListener('focusin', outside);
    };
  }, [open]);
  function close() {
    setOpen(false);
    opener.current?.focus({ preventScroll: true });
  }
  return (
    <div
      className={'dropdown ' + className}
      ref={root}
      onKeyDown={(e) => {
        if (open && e.key === 'Escape') {
          e.preventDefault();
          close();
        }
      }}
    >
      <button
        className="opener"
        aria-label={label}
        aria-expanded={open}
        ref={opener}
        onClick={() => setOpen(!open)}
      >
        {trigger}
      </button>
      {open && (
        <div
          className="popover"
          role="group"
          aria-label={label}
          onClick={(event) => {
            if (event.target.closest('button')) close();
          }}
        >
          {children}
        </div>
      )}
    </div>
  );
}
