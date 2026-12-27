import React, { useState } from 'react';
import { Switch } from './Interaction';
import { Modal } from './Press';

export default function AdForm({ ad, initialIssue, issues, save, onClose }) {
  const [selected, setSelected] = useState(ad?.issues || (initialIssue ? [initialIssue] : []));
  const [options, setOptions] = useState([...new Set([...issues, ...selected])]);
  const [newName, setNewName] = useState('');
  const [adding, setAdding] = useState(false);
  const [mode, setMode] = useState('link');
  const [file, setFile] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  function addName() {
    const name = newName.trim();
    if (!name) return;
    setOptions([...new Set([...options, name])]);
    setSelected([...new Set([...selected, name])]);
    setNewName('');
    setAdding(false);
  }
  async function submit(e) {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    const company = data.get('company').trim();
    if (!company || !selected.length) {
      setError('Enter a company and select at least one issue.');
      return;
    }
    if (mode === 'file' && !file) {
      setError('Choose the file to attach.');
      return;
    }
    const adCopy = String(data.get('adCopy') || '').trim();
    if (adCopy && adCopy !== ad?.adCopy && !/^https?:\/\//i.test(adCopy)) {
      setError('Use a full web address for the copy link.');
      return;
    }
    setBusy(true);
    setError('');
    try {
      await save(
        {
          company,
          soldBy: data.get('soldBy').trim(),
          size: data.get('size').trim(),
          notes: data.get('notes').trim(),
          adCopy,
          issues: selected,
          numIssues: selected.length,
        },
        ad?.id,
        mode === 'file' ? file : null,
      );
      onClose();
    } catch {
      setError(
        mode === 'file'
          ? 'The attachment or ad could not be saved. Retry or use a shared copy link.'
          : 'The ad could not be saved. Check your connection and try again.',
      );
    } finally {
      setBusy(false);
    }
  }
  return (
    <Modal title={ad ? 'Edit advertisement' : 'New advertisement'} busy={busy} onClose={onClose}>
      <form onSubmit={submit}>
        <fieldset disabled={busy} className="fields">
          <label>
            Company / advertiser
            <input name="company" defaultValue={ad?.company} required autoFocus />
          </label>
          <div className="pair">
            <label>
              Sold by
              <input name="soldBy" defaultValue={ad?.soldBy} />
            </label>
            <label>
              Ad size
              <input name="size" placeholder="Full page" defaultValue={ad?.size} />
            </label>
          </div>
          <fieldset className="choices">
            <legend>Issues</legend>
            {options.map((i) => (
              <label key={i}>
                <input
                  type="checkbox"
                  checked={selected.includes(i)}
                  onChange={(e) =>
                    setSelected(e.target.checked ? [...selected, i] : selected.filter((n) => n !== i))
                  }
                />
                {i}
              </label>
            ))}
            <button type="button" className="link" onClick={() => setAdding(!adding)}>
              + New issue
            </button>
          </fieldset>
          {adding && (
            <div className="inline">
              <input
                aria-label="New issue name"
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    addName();
                  }
                }}
              />
              <button type="button" onClick={addName}>
                Add issue
              </button>
            </div>
          )}
          <div className="field-head">
            <span>Ad copy</span>
            <Switch label="Ad copy source" value={mode}>
              {['link', 'file'].map((m) => (
                <button
                  key={m}
                  type="button"
                  aria-pressed={mode === m}
                  onClick={() => {
                    if (m !== mode) setFile(null);
                    setMode(m);
                  }}
                >
                  {m === 'link' ? 'Link' : 'File'}
                </button>
              ))}
            </Switch>
          </div>
          <input
            aria-label="Ad copy link"
            hidden={mode !== 'link'}
            disabled={mode !== 'link'}
            name="adCopy"
            defaultValue={ad?.adCopy}
            placeholder="https://…"
          />
          {mode === 'file' && (
            <input
              aria-label="Ad copy file"
              type="file"
              accept=".pdf,image/*"
              onChange={(e) => setFile(e.target.files[0])}
            />
          )}
          <label>
            Notes
            <textarea name="notes" rows="2" defaultValue={ad?.notes} />
          </label>
          {error && (
            <p className="error" role="alert">
              {error}
            </p>
          )}
          <div className="actions">
            <button type="button" onClick={onClose}>
              Cancel
            </button>
            <button className="primary">{busy ? 'Saving…' : 'Save advertisement'}</button>
          </div>
        </fieldset>
      </form>
    </Modal>
  );
}
