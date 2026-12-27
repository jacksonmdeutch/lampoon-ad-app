import React, { useEffect, useState } from 'react';
import { Wordmark } from './Brand';

const SEEN_KEY = 'lampoon-intro-seen';

export const introSeen = () => {
  try {
    return sessionStorage.getItem(SEEN_KEY) === '1';
  } catch {
    return false;
  }
};

// The wordmark draws itself on black, a colored line is ruled, and the page appears.
// Any click or key skips it.
function Intro({ onDone }) {
  const [leaving, setLeaving] = useState(false);

  useEffect(() => {
    const leave = () => setLeaving(true);
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    // Normally the rule finishing ends the opening; this is the backstop.
    const timer = setTimeout(leave, reduced ? 500 : 5000);
    window.addEventListener('keydown', leave);
    return () => {
      clearTimeout(timer);
      window.removeEventListener('keydown', leave);
    };
  }, []);

  useEffect(() => {
    if (!leaving) return;
    try {
      sessionStorage.setItem(SEEN_KEY, '1');
    } catch { /* private window: the opening simply plays again */ }
    const timer = setTimeout(onDone, 500);
    return () => clearTimeout(timer);
  }, [leaving, onDone]);

  return (
    <div className={`intro ${leaving ? 'intro-leaving' : ''}`} onClick={() => setLeaving(true)}>
      <div>
        <Wordmark drawn />
        <div className="intro-rule" onAnimationEnd={() => setTimeout(() => setLeaving(true), 250)} />
      </div>
    </div>
  );
}

export default Intro;
