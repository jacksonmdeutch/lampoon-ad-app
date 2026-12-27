import React, { useState } from 'react';
import PageDiagram from './PageDiagram';
import AdCopy from './AdCopy';
import useFlip from './useFlip';
import { plural } from './adHelpers';
import { colorsFor, colorVars } from './issueColors';

// Ads that are sold but not assigned to an issue get a group of their own.
const UNASSIGNED = 'No issue yet';

function IssuesView({ ads, issues, printedIssues, selectedIssue, onSelectIssue, onTogglePlaced, onAddIssue, onToggleIssuePrinted, onEditAd, onDeleteAd }) {
  const [newIssueName, setNewIssueName] = useState('');
  const [showAddIssue, setShowAddIssue] = useState(false);
  const listRef = useFlip(selectedIssue);

  const unassigned = ads.filter(ad => ad.issues.length === 0);
  const showingUnassigned = selectedIssue === UNASSIGNED;
  const names = unassigned.length || showingUnassigned ? [...issues, UNASSIGNED] : issues;
  const isPlaced = ad => !!ad.placed[selectedIssue];
  const adsForIssue = showingUnassigned ? unassigned : ads.filter(ad => ad.issues.includes(selectedIssue));
  const placed = adsForIssue.filter(isPlaced);
  const ordered = [...adsForIssue.filter(ad => !isPlaced(ad)), ...placed];
  const isPrinted = printedIssues.includes(selectedIssue);

  const handleAddIssue = e => {
    e.preventDefault();
    const name = newIssueName.trim();
    if (!name) return;
    onAddIssue(name);
    onSelectIssue(name);
    setNewIssueName('');
    setShowAddIssue(false);
  };

  return (
    <div style={colorVars(colorsFor(showingUnassigned ? null : selectedIssue, issues))}>
      <div className="band">
      <h1 className="sr-only">Issues</h1>
      <div className="issues">
        {names.map(issue => (
          <button
            key={issue}
            className={printedIssues.includes(issue) ? 'printed' : ''}
            aria-pressed={selectedIssue === issue}
            onClick={() => onSelectIssue(issue)}
          >
            {issue}
            {printedIssues.includes(issue) && <span className="sr-only"> (printed)</span>}
          </button>
        ))}
        {!showAddIssue && (
          <button className="issues-add" aria-label="Add an issue" title="Add an issue" onClick={() => setShowAddIssue(true)}>+</button>
        )}
      </div>

      {showAddIssue && (
        <form className="inline-add" onSubmit={handleAddIssue}>
          <input
            type="text" autoFocus aria-label="Issue name" placeholder="Issue name" value={newIssueName}
            onChange={e => setNewIssueName(e.target.value)}
            onKeyDown={e => e.key === 'Escape' && setShowAddIssue(false)}
          />
          <button className="link">Add issue</button>
          <button type="button" className="link quiet" onClick={() => setShowAddIssue(false)}>Cancel</button>
        </form>
      )}

      </div>

      {selectedIssue && (
        <section key={selectedIssue} className="fade sheet">
          <div className="status">
            <p>{plural(adsForIssue.length, 'ad')}{showingUnassigned ? ' waiting for an issue' : `, ${placed.length} placed`}{isPrinted && ', printed'}</p>
            {!showingUnassigned && <button className="link" onClick={() => onToggleIssuePrinted(selectedIssue)}>
              {isPrinted ? 'Mark as unprinted' : 'Mark as printed'}
            </button>}
          </div>

          {adsForIssue.length === 0 && <p className="empty">No ads in this issue yet.</p>}

          <ul className="ads" ref={listRef}>
            {ordered.map(ad => (
              <li key={ad.id} data-flip={ad.id} className={`ad ${isPlaced(ad) ? 'ad-placed' : ''}`}>
                {showingUnassigned ? <PageDiagram size={ad.size} /> : <button
                  className="place"
                  role="checkbox"
                  aria-checked={isPlaced(ad)}
                  aria-label={`${ad.company} placed in ${selectedIssue}`}
                  title={isPlaced(ad) ? 'Placed' : 'Mark as placed'}
                  onClick={() => onTogglePlaced(ad.id, selectedIssue)}
                >
                  <PageDiagram size={ad.size} inked={isPlaced(ad)} />
                </button>}
                <h2>{ad.company}</h2>
                <p className="ad-size">{ad.size}</p>
                <p className="ad-seller">{ad.soldBy}</p>
                <p className="ad-note">{[showingUnassigned && ad.numIssues > 0 && `${plural(ad.numIssues, 'issue')} sold`, ad.notes].filter(Boolean).join('. ')}</p>
                <div className="ad-actions">
                  <AdCopy value={ad.adCopy} />
                  <span className="reveal">
                    <button className="link" onClick={() => onEditAd(ad)} aria-label={`Edit ${ad.company}`}>Edit</button>
                    <button className="link" onClick={() => onDeleteAd(ad)} aria-label={`Delete ${ad.company}`}>Delete</button>
                  </span>
                </div>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}

export default IssuesView;
