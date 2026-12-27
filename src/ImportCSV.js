import React, { useState } from 'react';
import { FileSpreadsheet, FileUp } from 'lucide-react';
import Papa from 'papaparse';
import { readRows } from './ledger';
import { Modal } from './Press';

export default function ImportCSV({ issues, importGroup, onClose, onDone }) {
  const [rows, setRows] = useState([]);
  const [done, setDone] = useState(0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [filename, setFilename] = useState('');
  const [dragging, setDragging] = useState(false);
  const locked = busy || done > 0;

  async function read(file) {
    if (!file || locked) return;
    setFilename(file.name);
    setBusy(true);
    setError('');
    setRows([]);
    setDone(0);
    try {
      const results = Papa.parse(await file.text(), {
        header: true,
        skipEmptyLines: 'greedy',
        transformHeader: (h) => h.trim(),
      });
      setRows(readRows(results, issues).map((ad) => ({ ...ad, id: crypto.randomUUID() })));
    } catch (err) {
      setError(err.message || 'Could not read the CSV.');
    } finally {
      setBusy(false);
    }
  }
  async function commit() {
    setBusy(true);
    setError('');
    try {
      for (let i = done; i < rows.length; i += 200) {
        const group = rows.slice(i, i + 200);
        await importGroup(group);
        setDone(i + group.length);
      }
      onDone(rows.length);
    } catch {
      setError('Import stopped. Retry here to continue from the last saved group.');
    } finally {
      setBusy(false);
    }
  }
  return (
    <Modal title="Import CSV" onClose={onClose} busy={busy}>
      <p>Use an Ad Desk export or a sales sheet. Each row adds a new advertisement.</p>
      <label
        className={'dropzone' + (dragging ? ' dragging' : '')}
        onDragOver={(event) => {
          event.preventDefault();
          if (!locked) setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(event) => {
          event.preventDefault();
          setDragging(false);
          read(event.dataTransfer.files[0]);
        }}
      >
        <input
          type="file"
          aria-label="CSV file"
          accept=".csv,text/csv"
          disabled={locked}
          onChange={(event) => {
            read(event.target.files[0]);
            event.target.value = '';
          }}
        />
        {rows.length ? <FileSpreadsheet /> : <FileUp />}
        <strong>{filename || 'Drop a CSV here'}</strong>
        {!locked && <span>{filename ? 'Choose another file' : 'Choose a file'}</span>}
      </label>
      {rows.length > 0 && (
        <div className="preview">
          <div className="section-rule">
            <h3>Preview</h3>
          </div>
          <ul>
            {rows.slice(0, 5).map((ad) => (
              <li key={ad.id}>
                <strong>{ad.company}</strong>
                <span>{ad.issues.join(', ') || 'Unassigned'}</span>
              </li>
            ))}
          </ul>
          <p>
            {rows.length > 5 ? 'Showing the first 5 of ' : ''}
            {rows.length} {rows.length === 1 ? 'ad' : 'ads'}
            {done > 0 && ' · ' + done + ' saved'}
          </p>
          {busy && <progress aria-label="Import progress" max={rows.length} value={done} />}
        </div>
      )}
      {error && (
        <p role="alert" className="error">
          {error}
        </p>
      )}
      <div className="actions">
        <button disabled={busy} onClick={onClose}>
          Close
        </button>
        <button className="primary" disabled={busy || !rows.length} onClick={commit}>
          {busy ? 'Working…' : done ? 'Resume import' : 'Import ads'}
        </button>
      </div>
    </Modal>
  );
}
