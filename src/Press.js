import React, { useEffect, useRef, useState } from 'react';
import { ArrowUpRight, BookOpen, Check, Feather, Search, Trash2, X } from 'lucide-react';
import '@fontsource/dm-serif-display/latin-400.css';

const castleSource = 'https://commons.wikimedia.org/wiki/File:Harvard_Lampoon_Building_-_IMG_1316.jpg';

export function Rail({ children, account, transfers }) {
  return (
    <header className="rail">
      <div className="rail-brand">
        <span className="engraving ibis" aria-hidden="true" />
        Lampoon
      </div>
      <nav aria-label="Ad Desk navigation">{children}</nav>
      {transfers && (
        <div className="transfers" role="group" aria-label="CSV files">
          {transfers}
        </div>
      )}
      <div className="rail-end">
        <a href="https://www.harvardlampoon.com/" target="_blank" rel="noreferrer">
          <BookOpen />
          The magazine
          <ArrowUpRight />
        </a>
        {account}
      </div>
    </header>
  );
}

export function Title({ children }) {
  return (
    <div className="title-row">
      <h1>The Ad Desk</h1>
      {children}
    </div>
  );
}

export function Plate() {
  const [photo, setPhoto] = useState(false);
  return (
    <figure className="plate">
      <button
        className="plate-image"
        onClick={() => setPhoto(!photo)}
        aria-label={photo ? 'Show the illustrated plate' : 'See the Castle photograph'}
      >
        <img
          key={String(photo)}
          src={process.env.PUBLIC_URL + (photo ? '/castle-photo.webp' : '/castle-proof.webp')}
          alt={
            photo
              ? 'The Lampoon Castle on Bow Street, photographed by Daderot'
              : 'An ibis reviews a printer’s proof outside the Lampoon Castle'
          }
        />
      </button>
      <figcaption>
        <span>
          {photo ? (
            <>
              Castle photograph ·{' '}
              <a href={castleSource} target="_blank" rel="noreferrer">
                Daderot ↗
              </a>
            </>
          ) : (
            <>
              The proofreader, <i>44 Bow Street.</i>
            </>
          )}
        </span>
        <button onClick={() => setPhoto(!photo)}>{photo ? 'See engraving' : 'See photograph'}</button>
      </figcaption>
    </figure>
  );
}

export function Modal({ title, onClose, busy, children }) {
  const ref = useRef(null);
  useEffect(() => {
    const dialog = ref.current;
    const previous = document.activeElement;
    dialog.showModal();
    dialog.querySelector('input:not([type=file])')?.focus();
    return () => {
      dialog.close();
      previous?.focus();
    };
  }, []);
  return (
    <dialog
      ref={ref}
      aria-labelledby="dialog-heading"
      onCancel={(event) => {
        event.preventDefault();
        if (!busy) onClose();
      }}
    >
      <div className="dialog-head">
        <h2 id="dialog-heading">{title}</h2>
        <button
          type="button"
          className="icon-button"
          disabled={busy}
          aria-label="Close dialog"
          onClick={onClose}
        >
          <X />
        </button>
      </div>
      {children}
    </dialog>
  );
}

export function SearchField({ label, value, onChange }) {
  return (
    <label className="search">
      <Search aria-hidden="true" />
      <input
        type="search"
        aria-label={label}
        placeholder="Find an advertiser"
        value={value}
        onChange={(e) => onChange(e.target.value)}
      />
    </label>
  );
}

export function RowActions({ ad, edit, discard }) {
  return (
    <div className="row-actions">
      <button title={'Edit ' + ad.company} onClick={() => edit(ad)}>
        <Feather />
        Edit
      </button>
      <button
        className="icon-button"
        title={'Delete ' + ad.company}
        aria-label="Delete"
        onClick={() => discard(ad)}
      >
        <Trash2 />
      </button>
    </div>
  );
}

export function CopyLink({ value }) {
  if (!value) return <span className="missing">Awaiting copy</span>;
  const localCopy = value.startsWith('blob:' + window.location.origin + '/');
  return localCopy || /^https?:\/\//i.test(value) ? (
    <a className="copy" target="_blank" rel="noreferrer" href={value}>
      Open copy
      <ArrowUpRight />
    </a>
  ) : (
    <span>{value}</span>
  );
}

export function Notice({ text }) {
  return (
    <div className="toast" role="status">
      <Check />
      {text}
    </div>
  );
}
