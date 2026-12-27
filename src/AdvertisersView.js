import React, { useState } from 'react';
import { Plus } from 'lucide-react';
import { CopyLink, RowActions, SearchField } from './Press';

export default function AdvertisersView({ ads, onSelectIssue, edit, discard }) {
  const [search, setSearch] = useState('');
  const [expanded, setExpanded] = useState(null);
  const groups = new Map();
  for (const ad of ads) {
    if (!groups.has(ad.company)) groups.set(ad.company, []);
    groups.get(ad.company).push(ad);
  }
  const filtered = [...groups]
    .filter(([name]) => name.toLowerCase().includes(search.trim().toLowerCase()))
    .sort(([a], [b]) => a.localeCompare(b));
  return (
    <section className="directory reveal">
      <div className="section-rule">
        <h2>Advertisers</h2>
      </div>
      <div className="dir-head">
        <p>{groups.size} on file</p>
        <SearchField label="Search advertisers" value={search} onChange={setSearch} />
      </div>
      {filtered.map(([company, records]) => {
        const count = records.reduce((n, a) => n + a.issues.length, 0);
        const placed = records.reduce((n, a) => n + a.issues.filter((i) => a.placed[i]).length, 0);
        const open = expanded === company;
        return (
          <article className="company" key={company}>
            <button
              className="company-summary"
              aria-expanded={open}
              onClick={() => setExpanded(open ? null : company)}
            >
              <strong>{company}</strong>
              <span>
                {placed} / {count} placed
              </span>
              <Plus aria-hidden="true" />
            </button>
            {open && (
              <div className="company-body reveal">
                {records.map((ad) => (
                  <div key={ad.id}>
                    <div className="split">
                      <strong>{ad.size || 'Size unspecified'}</strong>
                      <RowActions ad={ad} edit={edit} discard={discard} />
                    </div>
                    {ad.soldBy && <p>Sold by {ad.soldBy}</p>}
                    {ad.notes && <p>{ad.notes}</p>}
                    <CopyLink value={ad.adCopy} />
                    <div className="chips">
                      {ad.issues.length
                        ? ad.issues.map((i) => (
                            <button key={i} onClick={() => onSelectIssue(i)}>
                              {ad.placed[i] ? '✓ ' : ''}
                              {i} →
                            </button>
                          ))
                        : 'No issues assigned'}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </article>
        );
      })}
      {!filtered.length && (
        <div className="empty">
          <h3>{groups.size ? 'No matching advertisers.' : 'No advertisers on file.'}</h3>
          {search && <button onClick={() => setSearch('')}>Clear search</button>}
        </div>
      )}
    </section>
  );
}
