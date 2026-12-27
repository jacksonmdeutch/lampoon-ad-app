import React from 'react';
import { adShape } from './adHelpers';

const BLOCKS = {
  full: [4, 4, 22, 31],
  half: [4, 20, 22, 15],
  quarter: [16, 20, 10, 15],
  spread: [4, 4, 52, 31],
  unknown: [4, 4, 22, 31],
};

// A small page showing where the ad sits: pale until placed, then inked.
function PageDiagram({ size, inked = false }) {
  const shape = adShape(size);
  const [x, y, w, h] = BLOCKS[shape];
  const width = shape === 'spread' ? 60 : 30;
  return (
    <svg className={`page ${inked ? 'inked' : ''}`} viewBox={`0 0 ${width} 39`} style={{ '--pages': width / 30 }} aria-hidden="true">
      <path className="page-edge" d={`M.5 .5h${width - 1}v38H.5z`} />
      {shape !== 'unknown' && <rect className="page-ad" x={x} y={y} width={w} height={h} />}
      <rect className="page-ink" x={x} y={y} width={w} height={h} />
      {shape === 'spread' && <path className="page-edge" d="M30 .5v38" />}
    </svg>
  );
}

export default PageDiagram;
