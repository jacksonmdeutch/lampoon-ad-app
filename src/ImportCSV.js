import React, { useState } from 'react';
import Papa from 'papaparse';
import Dialog from './Dialog';
import { plural } from './adHelpers';
import { isAdSheet, readSheetRow, planSync } from './sheetSync';

function ImportCSV({ ads, issues, onImport, onSync, onClose }) {
  const [step, setStep] = useState('upload');
  const [rows, setRows] = useState([]);
  const [preview, setPreview] = useState([]);
  const [loading, setLoading] = useState(false);
  const [sync, setSync] = useState(null);
  const [removeExtras, setRemoveExtras] = useState(false);
  const [error, setError] = useState(null);

  const parseIssue = (str) => {
    if (!str) return [];
    const lower = str.toLowerCase();
    const found = [];
    if (lower.includes('graduation') || lower.includes('commencement')) found.push('Commencement');
    if (lower.includes('back to school') || lower.includes('matt')) found.push('Matt');
    if (lower.includes('destination')) found.push('Destination');
    if (lower.includes('150th')) found.push('150th');
    if (lower.includes('sterling')) found.push('Sterling');
    if (lower.includes('hamza')) found.push('Hamza');
    return found.length > 0 ? found : ['Unknown'];
  };

  const parseSize = (str) => {
    if (!str) return '';
    // Extract just the size part before the dash
    const parts = str.split(/[-–]/);
    return parts[0].trim();
  };

  const buildAd = (row) => {
    const whatSold = row['What did you sell? Ad? Banner? What type of ad? For when?'] || '';
    const issuesFound = parseIssue(whatSold);
    const size = parseSize(whatSold);
    const adCopyReceived = (row['Ad Copy Received? (Yes/No)'] || '').toLowerCase() === 'yes';
    const adCopyLink = row['Link to Ad Copy'] || '';

    return {
      company: row['Company Name'] || '',
      soldBy: '',
      size: size,
      issues: issuesFound,
      numIssues: issuesFound.length,
      adCopy: adCopyReceived ? adCopyLink : '',
      notes: row['Other notes'] || '',
      placed: {},
    };
  };

  const handleFileUpload = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    setLoading(true);
    setError(null);

    Papa.parse(file, {
      header: true,
      skipEmptyLines: true,
      complete: (results) => {
        if (isAdSheet(results.meta.fields || [])) {
          const sheet = results.data.map(readSheetRow).filter(ad => ad.company);
          setSync({ sheet, plan: planSync(ads, sheet) });
          setLoading(false);
          setStep('sync');
          return;
        }

        // Skip the second header row (index 0 after parsing)
        const validRows = results.data.filter((row, i) => {
          const company = row['Company Name'] || '';
          return company.trim() !== '' && !company.includes('Paid?');
        });

        setRows(validRows);
        const previewAds = validRows.slice(0, 5).map(buildAd);
        setPreview(previewAds);
        setLoading(false);
        setStep('preview');
      },
      error: () => {
        setError('Could not read the file. Make sure it is a CSV.');
        setLoading(false);
      }
    });
  };

  const handleSync = async () => {
    setLoading(true);
    setError(null);
    try {
      await onSync(sync.plan, sync.sheet, removeExtras ? sync.plan.duplicates : []);
      onClose();
    } catch {
      setError('Nothing was changed. Check your connection and try again.');
      setLoading(false);
    }
  };

  const handleImport = () => {
    const allAds = rows.map(buildAd);
    onImport(allAds);
    onClose();
  };

  return (
    <Dialog title="Import ads" onClose={onClose}>
      {step === 'upload' && (
        <>
          <p>In the Lampoon Ads sheet, choose File, Download, then CSV. Pick that file here and you’ll see what will change before anything is saved.</p>
          <input type="file" aria-label="CSV file" accept=".csv" onChange={handleFileUpload} />
          {loading && <p className="hint">Reading your spreadsheet…</p>}
          {error && <p className="error" role="alert">{error}</p>}
          <div className="dialog-actions">
            <button className="link quiet" onClick={onClose}>Cancel</button>
          </div>
        </>
      )}

      {step === 'sync' && (
        <>
          <ul className="sync">
            <li><b>{sync.plan.added.length}</b> new</li>
            <li><b>{sync.plan.updated.length}</b> to update</li>
            <li><b>{sync.plan.unchanged}</b> already match</li>
          </ul>
          {sync.plan.missing.length > 0 && (
            <p className="ad-note">
              {plural(sync.plan.missing.length, 'ad')} in the app {sync.plan.missing.length === 1 ? 'isn’t' : 'aren’t'} in
              the sheet and will be left alone: {sync.plan.missing.map(ad => ad.company).join(', ')}.
            </p>
          )}
          {sync.plan.duplicates.length > 0 && (
            <label className="extras">
              <input type="checkbox" checked={removeExtras} onChange={e => setRemoveExtras(e.target.checked)} />
              <span>
                Also delete {sync.plan.duplicates.length} extra {sync.plan.duplicates.length === 1 ? 'copy' : 'copies'} of ads in the sheet.
                You can’t undo this.
                <em>{[...new Set(sync.plan.duplicates.map(ad => ad.company))].join(', ')}</em>
              </span>
            </label>
          )}
          {error && <p className="error" role="alert">{error}</p>}
          <div className="dialog-actions">
            <button className="link quiet" onClick={onClose}>Cancel</button>
            <button className="btn" disabled={loading || !(sync.plan.added.length + sync.plan.updated.length + (removeExtras ? sync.plan.duplicates.length : 0))} onClick={handleSync}>
              {loading ? 'Updating…' : 'Update the app'}
            </button>
          </div>
        </>
      )}

      {step === 'preview' && (
        <>
          <p>{plural(rows.length, 'ad')} found. {rows.length > 5 ? 'Here are the first five.' : ''}</p>
          <ul className="import-list">
            {preview.map((ad, i) => (
              <li key={i}>
                <h3>{ad.company || 'No name'}</h3>
                <p className="ad-size">{[ad.size, ad.issues.join(', ')].filter(Boolean).join(' • ')}</p>
                <p className="ad-note">{ad.adCopy ? 'Copy received' : 'No copy yet'}{ad.notes && `. ${ad.notes}`}</p>
              </li>
            ))}
          </ul>
          <div className="dialog-actions">
            <button className="link quiet" onClick={() => setStep('upload')}>Choose another file</button>
            <button className="link quiet" onClick={onClose}>Cancel</button>
            <button className="btn" disabled={rows.length === 0} onClick={handleImport}>Import {plural(rows.length, 'ad')}</button>
          </div>
        </>
      )}
    </Dialog>
  );
}

export default ImportCSV;
