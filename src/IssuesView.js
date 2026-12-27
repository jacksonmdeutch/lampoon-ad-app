import React, { useEffect, useRef, useState } from 'react';
import { Check, ChevronLeft, ChevronRight, Plus, Printer, Undo2 } from 'lucide-react';
import { CopyLink, RowActions, SearchField } from './Press';

const coverArt = {
  Matt: 0,
  Sterling: 1,
  Destination: 2,
  '150th': 3,
  Commencement: 4,
  Hamza: 5,
  'Spring Follies': 5,
  'Summer Number': 2,
};

function IssueShelf({ ads, issues, selected, choose, printed, newIssue }) {
  const shelf = useRef(null);
  const [edges, setEdges] = useState({ left: false, right: false });

  function measure() {
    const { scrollLeft, scrollWidth, clientWidth } = shelf.current;
    setEdges({ left: scrollLeft > 1, right: scrollWidth - clientWidth - scrollLeft > 1 });
  }

  useEffect(() => {
    const list = shelf.current;
    const observer = new ResizeObserver(measure);
    observer.observe(list);
    measure();
    return () => observer.disconnect();
  }, [issues.length]);

  useEffect(() => {
    const list = shelf.current;
    const active = list.querySelector('[aria-pressed=true]');
    if (!active) return;
    if (
      active.offsetLeft < list.scrollLeft ||
      active.offsetLeft + active.offsetWidth > list.scrollLeft + list.clientWidth
    ) {
      list.scrollLeft = active.offsetLeft;
    }
  }, [selected]);

  function move(direction) {
    const list = shelf.current;
    list.scrollBy({ left: direction * list.firstElementChild.offsetWidth });
  }

  return (
    <>
      <div className="section-rule">
        <h2>Issues</h2>
        <div className="shelf-tools">
          {(edges.left || edges.right) && (
            <>
              <button
                className="icon-button"
                aria-label="Earlier issues"
                disabled={!edges.left}
                onClick={() => move(-1)}
              >
                <ChevronLeft />
              </button>
              <button
                className="icon-button"
                aria-label="Later issues"
                disabled={!edges.right}
                onClick={() => move(1)}
              >
                <ChevronRight />
              </button>
            </>
          )}
          <button className="link" onClick={newIssue} aria-label="Add issue">
            <Plus />
            New issue
          </button>
        </div>
      </div>
      <div className="shelf" ref={shelf} role="group" aria-label="Current issue" onScroll={measure}>
        {issues.map((name, index) => {
          const entries = ads.filter((ad) => ad.issues.includes(name));
          const count = entries.filter((ad) => ad.placed[name]).length;
          const art = Object.hasOwn(coverArt, name) ? coverArt[name] : index % 6;
          return (
            <button
              key={name}
              className="edition"
              aria-pressed={name === selected}
              onClick={() => choose(name)}
            >
              <span className="cover" aria-hidden="true">
                <span>Lampoon</span>
                <span className={'engraving art-' + art} />
              </span>
              <span className="edition-info">
                <strong>{name}</strong>
                <span>
                  {count} of {entries.length} placed
                </span>
                {printed.includes(name) && (
                  <em>
                    <Check />
                    Printed
                  </em>
                )}
              </span>
            </button>
          );
        })}
      </div>
    </>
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
      <IssueShelf
        ads={ads}
        issues={issues}
        selected={selected}
        choose={onSelect}
        printed={printed}
        newIssue={newIssue}
      />
      {selected ? (
        <section className="folio" aria-label={'Placements for ' + selected}>
          <div className="folio-head">
            <h2 key={selected} className="reveal">
              {selected}
            </h2>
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
            <div className="switch" role="group" aria-label="Placement status">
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
            </div>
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
            {visible.map((ad) => (
              <article key={ad.id} className="entry" aria-label={ad.company}>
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
