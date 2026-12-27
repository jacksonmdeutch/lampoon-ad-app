import React, { useEffect, useState } from 'react';
import IssuesView from './IssuesView';
import AdvertisersView from './AdvertisersView';
import AdForm from './AdForm';
import ImportCSV from './ImportCSV';
import { Footer, Masthead, Modal } from './Press';
import { exportCSV } from './ledger';

export default function Desk({ sample, ads, issues, printed, identity, onExit, save, addIssue, setPrinted, place, remove, importGroup }) {
  const [view, setView] = useState('issues');
  const [current, setCurrent] = useState('');
  const [modal, setModal] = useState(null);
  const [notice, setNotice] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const issueNames = [...new Set([...issues, ...ads.flatMap(a => a.issues)])];
  const selected = issueNames.includes(current) ? current : issueNames[0];
  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);
  useEffect(() => {
    if (!notice) return;
    const timer = setTimeout(() => setNotice(null), 4200);
    return () => clearTimeout(timer);
  }, [notice]);
  function open(next) { setError(''); setModal(next); }
  function announce(text) { setNotice({ text, id: performance.now() }); }
  async function act(fn, message) {
    setBusy(true); setError('');
    try { await fn(); announce(message); return true; }
    catch { setError('The change could not be saved. Check your connection and try again.'); return false; }
    finally { setBusy(false); }
  }
  function download() {
    const url = URL.createObjectURL(new Blob([exportCSV(ads)], { type: 'text/csv;charset=utf-8;' }));
    const a = document.createElement('a'); a.href = url; a.download = 'lampoon-ads.csv'; a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    announce('CSV exported');
  }
  const actions = { edit: ad => open({ type: 'edit', ad }), discard: ad => open({ type: 'delete', ad }) };
  const total = ads.reduce((n, ad) => n + ad.issues.length, 0);
  const done = ads.reduce((n, ad) => n + ad.issues.filter(i => ad.placed[i]).length, 0);
  return <div className="shell desk">
    <Masthead><span className="identity">{identity}</span><button className="quiet" onClick={() => act(onExit, 'Desk closed')}>{sample ? 'Exit sample' : 'Sign out'} ↗</button></Masthead>
    <div className="dateline"><span>Advertising department</span><span>{sample ? 'Sample data · Changes last this visit' : 'Staff edition'}</span></div>
    <main>
      <div className="desk-title"><div><h1>The Ad <i>Desk<span>.</span></i></h1><p className="deck">{done} of {total} placements in print layout</p></div>
        <img className="desk-plate" src={process.env.PUBLIC_URL + '/castle-proof.webp'} alt="" /></div>
      <div className="toolstrip"><nav aria-label="Ledger view">{[['issues','Issue ledger'],['advertisers','Advertisers']].map(([id,label]) => <button key={id} aria-pressed={view === id} onClick={() => setView(id)}>{label}</button>)}</nav>
        <div className="tools"><button onClick={() => open({ type: 'import' })}>↑ Import CSV</button><button onClick={download}>↓ Export CSV</button><button className="primary" onClick={() => open({ type: 'new' })}>+ New ad</button></div></div>
      {error && !modal && <p className="error" role="alert">{error}</p>}
      {view === 'issues' ? <IssuesView ads={ads} issues={issueNames} selected={selected} onSelect={setCurrent} printed={printed} busy={busy}
        newIssue={() => open({ type: 'issue' })} newAd={() => open({ type: 'new' })}
        togglePrint={() => act(() => setPrinted(selected, !printed.includes(selected)), printed.includes(selected) ? 'Issue reopened' : 'Stamped as printed')}
        place={(ad, value) => act(() => place(ad.id, selected, value), value ? 'Placement recorded' : 'Placement reopened')} {...actions} /> :
        <AdvertisersView ads={ads} onSelectIssue={i => { setCurrent(i); setView('issues'); }} {...actions} />}
    </main><Footer />
    {notice && <div className="toast" role="status" key={notice.id}><span aria-hidden="true">✓</span> {notice.text}</div>}
    {['edit','new'].includes(modal?.type) && <AdForm ad={modal.ad} initialIssue={view === 'issues' ? selected : null} issues={issueNames} save={async (...args) => { await save(...args); announce('Advertisement filed'); }} onClose={() => open(null)} />}
    {modal?.type === 'import' && <ImportCSV issues={issueNames} importGroup={importGroup} onDone={count => { open(null); announce(count + ' ads imported'); }} onClose={() => open(null)} />}
    {modal?.type === 'issue' && <Modal title="New issue" busy={busy} onClose={() => open(null)}><form onSubmit={async e => {
      e.preventDefault(); const name = new FormData(e.currentTarget).get('name').trim();
      if (!name || issueNames.includes(name)) { setError('Give the issue a unique name.'); return; }
      if (await act(() => addIssue(name), 'Issue opened')) { setCurrent(name); open(null); }
    }}><label>Issue name<input name="name" required autoFocus /></label>{error && <p className="error" role="alert">{error}</p>}<div className="actions"><button className="primary" disabled={busy}>Create issue</button></div></form></Modal>}
    {modal?.type === 'delete' && <Modal title="Delete advertisement?" busy={busy} onClose={() => open(null)}><p>This removes <strong>{modal.ad.company}</strong> from every issue assigned to this ad.</p>
      {error && <p className="error" role="alert">{error}</p>}<div className="actions"><button disabled={busy} onClick={() => open(null)}>Keep ad</button><button className="primary" disabled={busy} onClick={async () => { if (await act(() => remove(modal.ad.id), 'Advertisement removed')) open(null); }}>Delete ad</button></div></Modal>}
  </div>;
}
