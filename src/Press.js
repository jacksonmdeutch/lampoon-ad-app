import React, { useEffect, useRef, useState } from 'react';

const assets = process.env.PUBLIC_URL;
export const castleSource = 'https://commons.wikimedia.org/wiki/File:Harvard_Lampoon_Building_-_IMG_1316.jpg';

export function Rail({ children, account }) {
  return <header className="rail">
    <div className="rail-brand"><span className="ibis" aria-hidden="true" /><span>Lampoon</span></div>
    <nav aria-label="Ad Desk navigation">{children}</nav>
    <div className="rail-end"><a href="https://www.harvardlampoon.com/" target="_blank" rel="noreferrer">The magazine ↗</a>{account}</div>
  </header>;
}

export function Title({ children }) {
  return <div className="title-row"><h1>The Ad Desk</h1>{children}</div>;
}

export function Plate() {
  const [photo, setPhoto] = useState(false);
  return <figure className="plate">
    <button className="plate-image" onClick={() => setPhoto(!photo)} aria-label={photo ? 'Show the illustrated plate' : 'See the Castle photograph'}>
      <img key={String(photo)} src={assets + (photo ? '/castle-photo.webp' : '/castle-proof.webp')} alt={photo ? 'The Lampoon Castle on Bow Street, photographed by Daderot' : 'An ibis reviews a printer’s proof outside the Lampoon Castle'} />
      <span className="flip" aria-hidden="true">↻</span>
    </button>
    <figcaption><span>{photo ? <>Castle photograph · <a href={castleSource} target="_blank" rel="noreferrer">Daderot ↗</a></> : <>The proofreader, <i>44 Bow Street.</i></>}</span><button onClick={() => setPhoto(!photo)}>{photo ? 'See engraving' : 'See photograph'} ↗</button></figcaption>
  </figure>;
}

export function Modal({ title, onClose, busy, children }) {
  const ref = useRef(null);
  useEffect(() => {
    const dialog = ref.current;
    const previous = document.activeElement;
    dialog.showModal();
    return () => { dialog.close(); previous?.focus(); };
  }, []);
  return <dialog ref={ref} aria-labelledby="dialog-heading" onCancel={e => { e.preventDefault(); if (!busy) onClose(); }}>
    <div className="dialog-head"><h2 id="dialog-heading">{title}</h2><button type="button" disabled={busy} aria-label="Close dialog" onClick={onClose}>×</button></div>
    {children}
  </dialog>;
}

export function press(event) {
  const button = event.target.closest('button');
  if (!button || button.disabled || !button.animate || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  button.animate([{ scale: '0.965' }, { scale: '1.012', offset: 0.65 }, { scale: '1' }], { duration: 230, easing: 'ease-out' });
}

export function CopyLink({ value }) {
  if (!value) return <span className="missing">Awaiting copy</span>;
  const localCopy = value.startsWith('blob:' + window.location.origin + '/');
  return localCopy || /^https?:\/\//i.test(value) ? <a target="_blank" rel="noreferrer" href={value}>Open copy ↗</a> : <span>{value}</span>;
}
