import React from 'react';
import { WORDMARK, CREST } from './brandPaths';

export function Wordmark({ className = '', drawn = false }) {
  return (
    <svg
      className={`wordmark ${drawn ? 'wordmark-drawn' : ''} ${className}`}
      viewBox="0 0 990 252"
      role="img"
      aria-label="The Harvard Lampoon"
    >
      <g transform="translate(0 252) scale(.1 -.1)">
        {WORDMARK.map(([start, d]) => (
          <path key={start} d={d} pathLength="1" style={{ '--start': start }} />
        ))}
      </g>
    </svg>
  );
}

export function Crest({ className = '' }) {
  return (
    <svg className={`crest ${className}`} viewBox="0 0 200 200" aria-hidden="true">
      <g transform="translate(0 200) scale(.1 -.1)" fill="currentColor">
        {CREST.map((d, i) => <path key={i} d={d} />)}
      </g>
    </svg>
  );
}
