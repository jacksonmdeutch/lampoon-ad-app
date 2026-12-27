import React, { useState } from 'react';
import Papa from 'papaparse';
import { readRows } from './ledger';
import { Modal } from './Press';

export default function ImportCSV({ issues, importGroup, onClose, onDone }) {
  const [rows, setRows] = useState([]);
  const [done, setDone] = useState(0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  async function read(e) {
    const file = e.target.files[0];
    if (!file) return;
    setBusy(true); setError(''); setRows([]); setDone(0);
    try {
      const results = Papa.parse(await file.text(), { header: true, skipEmptyLines: 'greedy', transformHeader: h => h.trim() });
      setRows(readRows(results, issues).map(ad => ({ ...ad, id: crypto.randomUUID() })));
    } catch (err) { setError(err.message || 'Could not read the CSV.'); }
    finally { setBusy(false); }
  }
  async function commit() {
    setBusy(true); setError('');
    try {
      for (let i = done; i < rows.length; i += 200) {
        const group = rows.slice(i, i + 200);
        await importGroup(group); setDone(i + group.length);
      }
      onDone(rows.length);
    } catch { setError('Import stopped. Retry here to continue from the last saved group.'); }
    finally { setBusy(false); }
  }
  return <Modal title="Import advertisements" onClose={onClose} busy={busy}><p>Choose an Ad Desk export or the original sales spreadsheet, saved as CSV. Imported ads are added to the ledger.</p>
    <label>CSV file<input type="file" accept=".csv,text/csv" disabled={busy || done > 0} onChange={read} /></label>
    {!!rows.length && <div className="preview"><h3>Preview</h3><ul>{rows.slice(0,5).map(ad => <li key={ad.id}><strong>{ad.company}</strong><span>{ad.issues.join(', ') || 'Unassigned'}</span></li>)}</ul><p>{rows.length} ads in file · {done} saved</p></div>}
    {error && <p role="alert" className="error">{error}</p>}<div className="actions"><button disabled={busy} onClick={onClose}>Close</button><button className="primary" disabled={busy || !rows.length} onClick={commit}>{busy ? 'Working…' : 'Import ads'}</button></div></Modal>;
}
