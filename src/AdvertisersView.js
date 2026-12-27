import React, { useState } from 'react';
import PageDiagram from './PageDiagram';
import AdCopy from './AdCopy';
import { plural } from './adHelpers';
import { colorsFor, colorVars, PLAIN } from './issueColors';

function AdvertisersView({ ads, issues, printedIssues, onSelectIssue, onEditAd, onDeleteAd }) {
  const [search, setSearch] = useState('');

  const grouped = new Map();
  ads.forEach(ad => {
    const rows = ad.issues.length > 0 ? ad.issues.map(issue => ({ ad, issue })) : [{ ad, issue: null }];
    grouped.set(ad.company, [...(grouped.get(ad.company) || []), ...rows]);
  });

  const all = [...grouped.entries()];
  const totalPlacements = all.reduce((sum, [, rows]) => sum + rows.length, 0);
  const filtered = all.filter(([company]) => company.toLowerCase().includes(search.trim().toLowerCase()));

  return (
    <section className="fade" style={colorVars(PLAIN)}>
      <div className="band">
      <h1 className="sr-only">Advertisers</h1>
      <input
        className="search" type="search" aria-label="Search advertisers" placeholder="Search advertisers"
        value={search} onChange={e => setSearch(e.target.value)}
      />
      </div>
      <div className="sheet">
      <div className="status">
        <p>{plural(grouped.size, 'advertiser')}, {plural(totalPlacements, 'placement')}</p>
      </div>

      {filtered.length === 0 && (
        <p className="empty">{search ? `No advertiser matches “${search}”.` : 'No advertisers yet.'}</p>
      )}

      {filtered.map(([company, rows]) => (
        <article key={company} className="advertiser">
          <h2>{company}</h2>
          <ul>
            {rows.map(({ ad, issue }) => {
              const placed = !!(issue && ad.placed[issue]);
              return (
                <li key={`${ad.id}-${issue}`} className={`placement ${placed ? 'ad-placed' : ''}`} style={colorVars(colorsFor(issue, issues))}>
                  <PageDiagram size={ad.size} inked={placed} />
                  <div className="placement-issue">
                    {issue ? (
                      <button className={`link ${printedIssues.includes(issue) ? 'printed' : ''}`} onClick={() => onSelectIssue(issue)}>{issue}</button>
                    ) : 'No issue'}
                    {placed && <span className="sr-only"> (placed)</span>}
                  </div>
                  <p className="ad-size">{ad.size}</p>
                  <p className="ad-seller">{ad.soldBy}</p>
                  <p className="ad-note">{ad.notes}</p>
                  <div className="ad-actions">
                    <AdCopy value={ad.adCopy} />
                    <span className="reveal">
                      <button className="link" onClick={() => onEditAd(ad)} aria-label={`Edit ${company}`}>Edit</button>
                      <button className="link" onClick={() => onDeleteAd(ad)} aria-label={`Delete ${company}`}>Delete</button>
                    </span>
                  </div>
                </li>
              );
            })}
          </ul>
        </article>
      ))}
      </div>
    </section>
  );
}

export default AdvertisersView;
