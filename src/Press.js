import React, { useEffect, useRef } from 'react';
import { ArrowUpRight, Check, Feather, Search, Trash2, X } from 'lucide-react';
import '@fontsource/dm-serif-display/latin-400.css';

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
