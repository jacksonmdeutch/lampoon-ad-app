import React, { useState } from 'react';
import { CopyLink } from './Press';

export default function IssuesView({ ads, issues, selected, onSelect, printed, busy, newIssue, newAd, togglePrint, place, edit, discard }) {
  const [filter, setFilter] = useState('All');
  const [query, setQuery] = useState('');
  const rows = ads.filter(ad => ad.issues.includes(selected)).sort((a,b) => a.company.localeCompare(b.company));
  const placed = rows.filter(ad => ad.placed[selected]).length;
  const visible = rows.filter(ad => (filter === 'All' || !!ad.placed[selected] === (filter === 'Placed')) && ad.company.toLowerCase().includes(query.trim().toLowerCase()));
  return <div className="issue-layout">
    <aside><div className="aside-head"><h2>Issue index</h2><button className="round" onClick={newIssue} aria-label="Add issue">+</button></div>
      <div className="index-list">{issues.map(i => <button key={i} aria-pressed={i === selected} onClick={() => { onSelect(i); setFilter('All'); setQuery(''); }}>
        <span>{i}</span><span aria-label={printed.includes(i) ? 'printed' : 'advertisements'}>{printed.includes(i) ? '✓' : ads.filter(a => a.issues.includes(i)).length}</span>
      </button>)}</div>
    </aside>
    <section key={selected} className="folio reveal">
      {selected ? <><div className="folio-head"><div><p className="kicker">Placement ledger</p><h2>{selected}</h2></div>
        <button className={'stamp ' + (printed.includes(selected) ? 'stamped' : '')} disabled={busy} onClick={togglePrint} aria-pressed={printed.includes(selected)}>{printed.includes(selected) ? '✓ Printed · Reopen' : 'Mark printed'}</button></div>
      <div className="progress-label"><span>{placed} of {rows.length} placed</span><span>{rows.length ? Math.round(100*placed/rows.length) : 0}%</span></div>
      <progress value={placed} max={rows.length || 1} aria-label="Ad placements complete" />
      <div className="filterbar"><div className="switch" aria-label="Placement status">{['All','Open','Placed'].map(f => <button key={f} aria-pressed={filter === f} onClick={() => setFilter(f)}>{f}</button>)}</div>
        <input aria-label="Search ads" type="search" placeholder="Find an advertiser…" value={query} onChange={e => setQuery(e.target.value)} /></div>
      <div className="entries">{visible.map(ad => <article key={ad.id} className="entry">
        <button className={'check ' + (ad.placed[selected] ? 'checked' : '')} disabled={busy} aria-label={'Placement for ' + ad.company} aria-pressed={!!ad.placed[selected]} onClick={() => place(ad, !ad.placed[selected])}>{ad.placed[selected] && <span>✓</span>}</button>
        <div className="entry-main"><h3>{ad.company}</h3><p>{[ad.size, ad.soldBy && 'Sold by ' + ad.soldBy].filter(Boolean).join(' · ')}</p>
        {ad.notes && <p className="notes">{ad.notes}</p>}</div>
        <div className="entry-side"><CopyLink value={ad.adCopy} /><div className="row-actions"><button onClick={() => edit(ad)}>Edit</button><button onClick={() => discard(ad)}>Delete</button></div></div>
      </article>)}</div>
      {!visible.length && <div className="empty"><h3>{rows.length ? 'No matching ads.' : 'An open page.'}</h3>{rows.length ? <button onClick={() => { setFilter('All'); setQuery(''); }}>Clear filters</button> : <button onClick={newAd}>Add an advertisement</button>}</div>}</> :
      <div className="empty"><h2>Open your first issue.</h2><button onClick={newIssue}>Create issue</button></div>}
    </section>
  </div>;
}
