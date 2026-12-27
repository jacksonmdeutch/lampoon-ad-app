import React, { useState } from 'react';
import Dialog from './Dialog';
import PageDiagram from './PageDiagram';
import { isLink } from './adHelpers';
import { colorsFor, colorVars } from './issueColors';

const SIZES = ['Full page color', '1/2 page color', '1/4 page color', 'Full page spread', 'Back cover', 'Inside front cover', 'Inside back cover'];

function AdForm({ ad, issues, onSave, onClose }) {
  const [form, setForm] = useState({
    company: ad?.company || '',
    soldBy: ad?.soldBy || '',
    size: ad?.size || '',
    issues: ad?.issues || [],
    adCopy: ad?.adCopy || '',
    notes: ad?.notes || '',
  });
  const [adCopyMode, setAdCopyMode] = useState('link');
  const [file, setFile] = useState(null);
  const [saving, setSaving] = useState(false);
  const [newIssueName, setNewIssueName] = useState('');
  const [showNewIssue, setShowNewIssue] = useState(false);
  const [localIssues, setLocalIssues] = useState(issues);
  const [errors, setErrors] = useState({});

  const set = changes => {
    setForm(f => ({ ...f, ...changes }));
    setErrors({});
  };
  const handleChange = e => set({ [e.target.name]: e.target.value });

  const handleIssueToggle = issue => set({
    issues: form.issues.includes(issue)
      ? form.issues.filter(i => i !== issue)
      : [...form.issues, issue],
  });

  const handleAddNewIssue = () => {
    const name = newIssueName.trim();
    if (!name) return;
    if (!localIssues.includes(name)) setLocalIssues([...localIssues, name]);
    if (!form.issues.includes(name)) set({ issues: [...form.issues, name] });
    setNewIssueName('');
    setShowNewIssue(false);
  };

  const handleSubmit = async e => {
    e.preventDefault();
    const found = {};
    if (!form.company.trim()) found.company = 'Enter a company name.';
    const adCopy = form.adCopy.trim();
    if (adCopyMode === 'link' && adCopy && adCopy !== ad?.adCopy && !isLink(adCopy)) found.adCopy = 'Use a full web address, starting with https://';
    if (adCopyMode === 'file' && !file) found.adCopy = 'Choose a file, or switch back to Link.';
    if (Object.keys(found).length) {
      setErrors(found);
      return;
    }
    setSaving(true);
    setErrors({});
    try {
      await onSave({
        ...form, company: form.company.trim(), adCopy, numIssues: form.issues.length || ad?.numIssues || 0,
      }, ad?.id, adCopyMode === 'file' ? file : null);
      onClose();
    } catch {
      setErrors({
        save: adCopyMode === 'file'
          ? 'The file didn’t upload, so nothing was saved. Try again, or paste a link instead.'
          : 'That didn’t save. Check your connection and try again.',
      });
      setSaving(false);
    }
  };

  return (
    <Dialog title={ad ? 'Edit ad' : 'New ad'} onClose={onClose}>
      <form onSubmit={handleSubmit} noValidate>
        <div className="form-top">
          <div className="form-top-fields">
            <label className="field">
              <span>Advertiser</span>
              <input
                className="input-large" name="company" value={form.company} onChange={handleChange}
                placeholder="Tracksmith" autoFocus autoComplete="off" aria-invalid={!!errors.company}
              />
              {errors.company && <em className="error" role="alert">{errors.company}</em>}
            </label>
            <label className="field">
              <span>Sold by</span>
              <input name="soldBy" value={form.soldBy} onChange={handleChange} placeholder="Jackson" />
            </label>
          </div>
          <div className="form-preview" style={colorVars(colorsFor(form.issues[0], localIssues))}><PageDiagram size={form.size} inked={!!form.size} /></div>
        </div>

        <div className="field">
          <label htmlFor="ad-size">Size</label>
          <input id="ad-size" name="size" value={form.size} onChange={handleChange} placeholder="Full page color" autoComplete="off" />
          <div className="picks">
            {SIZES.map(size => (
              <button type="button" key={size} className="pick" aria-pressed={form.size === size} onClick={() => set({ size })}>{size}</button>
            ))}
          </div>
        </div>

        <fieldset className="field">
          <legend>Issues</legend>
          <div className="picks">
            {localIssues.map(issue => (
              <label key={issue} className="pick pick-issue">
                <input type="checkbox" checked={form.issues.includes(issue)} onChange={() => handleIssueToggle(issue)} />
                {issue}
              </label>
            ))}
            <button type="button" className="link" onClick={() => setShowNewIssue(!showNewIssue)}>New issue</button>
          </div>
          {showNewIssue && (
            <div className="inline-add">
              <input
                type="text" autoFocus aria-label="New issue name" placeholder="Issue name" value={newIssueName}
                onChange={e => setNewIssueName(e.target.value)}
                onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); handleAddNewIssue(); } }}
              />
              <button type="button" className="link" onClick={handleAddNewIssue}>Add issue</button>
            </div>
          )}
        </fieldset>

        <fieldset className="field">
          <legend>Ad copy</legend>
          <div className="picks">
            <button type="button" className="pick" aria-pressed={adCopyMode === 'link'} onClick={() => { setAdCopyMode('link'); setFile(null); }}>Link</button>
            <button type="button" className="pick" aria-pressed={adCopyMode === 'file'} onClick={() => setAdCopyMode('file')}>File</button>
          </div>
          {adCopyMode === 'link' ? (
            <input name="adCopy" aria-label="Link to ad copy" value={form.adCopy} onChange={handleChange} placeholder="https://drive.google.com/…" />
          ) : (
            <>
              <input type="file" aria-label="Ad copy file" accept=".pdf,image/*" onChange={e => { setFile(e.target.files[0] || null); setErrors({}); }} />
              {form.adCopy && <em className="hint">This replaces the current copy.</em>}
            </>
          )}
          {errors.adCopy && <em className="error" role="alert">{errors.adCopy}</em>}
        </fieldset>

        <label className="field">
          <span>Notes</span>
          <input name="notes" value={form.notes} onChange={handleChange} placeholder="Sold as back cover for 150th" />
        </label>

        {errors.save && <p className="error" role="alert">{errors.save}</p>}
        <div className="dialog-actions">
          <button type="button" className="link quiet" onClick={onClose}>Cancel</button>
          <button type="submit" className="btn" disabled={saving}>{saving ? 'Saving…' : ad ? 'Save changes' : 'Add ad'}</button>
        </div>
      </form>
    </Dialog>
  );
}

export default AdForm;
