import React, { useEffect, useState } from 'react';
import { Check, ChevronDown, Plus, Printer, Undo2 } from 'lucide-react';
import { Switch, Dropdown } from './Interaction';
import { CopyLink, RowActions, SearchField } from './Press';

function IssuePicker({ issues, selected, onSelect, newIssue, printed }) {
  return (
    <Dropdown
      className="picker"
      label={'Choose issue, ' + selected}
      trigger={
        <>
          <span className="reveal" key={selected}>
            {selected}
          </span>
          <ChevronDown />
        </>
      }
    >
      <div className="issue-list">
        {issues.map((name) => (
          <button key={name} aria-pressed={name === selected} onClick={() => onSelect(name)}>
            <span>{name}</span>
            {printed.includes(name) && <Printer aria-label="Printed" />}
            {name === selected && <Check />}
          </button>
        ))}
      </div>
      <hr />
      <button onClick={newIssue} aria-label="Add issue">
        <Plus />
        New issue
      </button>
    </Dropdown>
  );
}

export default function IssuesView({
  ads,
  issues,
  selected,
  onSelect,
  printed,
  busy,
  newIssue,
  newAd,
  togglePrint,
  place,
  edit,
  discard,
}) {
  const [filter, setFilter] = useState('All');
  const [query, setQuery] = useState('');
  const rows = ads
    .filter((ad) => ad.issues.includes(selected))
    .sort((a, b) => a.company.localeCompare(b.company));
  const placed = rows.filter((ad) => ad.placed[selected]).length;
  const printedAlready = printed.includes(selected);
  const counts = {
    All: rows.length,
    Open: rows.length - placed,
    Placed: placed,
    'Missing copy': rows.filter((ad) => !ad.adCopy).length,
  };
  const visible = rows.filter((ad) => {
    if (!ad.company.toLowerCase().includes(query.trim().toLowerCase())) return false;
    if (filter === 'Missing copy') return !ad.adCopy;
    return filter === 'All' || Boolean(ad.placed[selected]) === (filter === 'Placed');
  });

  function reset() {
    setFilter('All');
    setQuery('');
  }
  useEffect(reset, [selected]);

  return (
    <div className="issue-layout">
      {selected ? (
        <section className="folio" aria-label={'Placements for ' + selected}>
          <div className="folio-head">
            <div className="issue-title">
              <IssuePicker {...{ issues, selected, onSelect, newIssue, printed }} />
              <div className="tally">
                <span className="meter" aria-hidden="true">
                  <span style={{ transform: 'scaleX(' + placed / (rows.length || 1) + ')' }} />
                </span>
                <span aria-live="polite">
                  {placed} of {rows.length} placed
                </span>
              </div>
            </div>
            <button
              className={'stamp ' + (printedAlready ? 'stamped' : '')}
              disabled={busy}
              onClick={togglePrint}
              aria-pressed={printedAlready}
            >
              {printedAlready ? (
                <>
                  <Undo2 />
                  Printed · Reopen
                </>
              ) : (
                <>
                  <Printer />
                  Mark printed
                </>
              )}
            </button>
          </div>
          <div className="filterbar">
            <Switch label="Placement status" value={filter}>
              {Object.entries(counts).map(([name, count]) => (
                <button
                  key={name}
                  aria-label={name}
                  aria-pressed={filter === name}
                  onClick={() => setFilter(name)}
                >
                  {name}
                  <span>{count}</span>
                </button>
              ))}
            </Switch>
            <SearchField label="Search ads" value={query} onChange={setQuery} />
          </div>
          {visible.length > 0 && (
            <div className="ledger-head" aria-hidden="true">
              <span>Placed</span>
              <span>Advertiser</span>
              <span>Ad size</span>
              <span>Sold by</span>
              <span>Ad copy</span>
              <span />
            </div>
          )}
          <div key={selected + ':' + filter} className="entries reveal">
            {visible.map((ad, index) => (
              <article
                key={ad.id}
                className="entry"
                style={{ '--order': Math.min(index, 7) }}
                aria-label={ad.company}
              >
                <button
                  className={'check ' + (ad.placed[selected] ? 'checked' : '')}
                  disabled={busy}
                  aria-label={'Placement for ' + ad.company}
                  aria-pressed={!!ad.placed[selected]}
                  onClick={() => place(ad, !ad.placed[selected])}
                >
                  <Check />
                </button>
                <div className="entry-main">
                  <h3>{ad.company}</h3>
                  {ad.notes && <p>{ad.notes}</p>}
                </div>
                <span className="size">{ad.size || '—'}</span>
                <span className="seller">
                  <span className="mobile-label">Sold by </span>
                  {ad.soldBy || '—'}
                </span>
                <div className="entry-copy">
                  <CopyLink value={ad.adCopy} />
                </div>
                <RowActions ad={ad} edit={edit} discard={discard} />
              </article>
            ))}
          </div>
          {!visible.length && (
            <div className="empty">
              <span aria-hidden="true" className="engraving art-1" />
              <h3>{rows.length ? 'No matching ads.' : 'An open page.'}</h3>
              {rows.length ? (
                <button onClick={reset}>Clear filters</button>
              ) : (
                <button onClick={newAd}>Add an advertisement</button>
              )}
            </div>
          )}
        </section>
      ) : (
        <div className="empty">
          <h2>Open your first issue.</h2>
          <button onClick={newIssue}>Create issue</button>
        </div>
      )}
    </div>
  );
}
