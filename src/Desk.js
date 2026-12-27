import React, { useEffect, useState } from 'react';
import IssuesView from './IssuesView';
import AdvertisersView from './AdvertisersView';
import AdForm from './AdForm';
import ImportCSV from './ImportCSV';
import { Modal, Notice } from './Press';
import { Ellipsis, BookOpenText, ContactRound, FileDown, FileUp, LogOut, Plus } from 'lucide-react';
import { Dropdown } from './Interaction';
import { exportCSV } from './ledger';

export default function Desk({
  sample,
  ads,
  issues,
  printed,
  identity,
  onExit,
  save,
  addIssue,
  setPrinted,
  place,
  remove,
  importGroup,
}) {
  const [view, setView] = useState('issues');
  const [current, setCurrent] = useState('');
  const [modal, setModal] = useState(null);
  const [notice, setNotice] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const issueNames = [...new Set([...issues, ...ads.flatMap((a) => a.issues)])];
  const selected = issueNames.includes(current) ? current : issueNames[0];
  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);
  useEffect(() => {
    if (!notice) return;
    const timer = setTimeout(() => setNotice(null), 4200);
    return () => clearTimeout(timer);
  }, [notice]);
  function open(next) {
    if (next) setNotice(null);
    setError('');
    setModal(next);
  }
  function announce(text) {
    setNotice({ text, id: performance.now() });
  }
  async function act(fn, message) {
    setBusy(true);
    setError('');
    try {
      await fn();
      announce(message);
      return true;
    } catch {
      setError('The change could not be saved. Check your connection and try again.');
      return false;
    } finally {
      setBusy(false);
    }
  }
  function download() {
    const url = URL.createObjectURL(new Blob([exportCSV(ads)], { type: 'text/csv;charset=utf-8;' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = 'lampoon-ads.csv';
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    announce('Exported ' + ads.length + (ads.length === 1 ? ' ad' : ' ads') + ' to CSV');
  }
  const actions = {
    edit: (ad) => open({ type: 'edit', ad }),
    discard: (ad) => open({ type: 'delete', ad }),
  };
  return (
    <div className="shell desk">
      <header className="top">
        <div className="top-inner">
          <h1>
            <span className="ibis" aria-hidden="true" />
            Lampoon <span className="desk-name">Ad Desk</span>
          </h1>
          <button className="new-ad" onClick={() => open({ type: 'new' })}>
            <Plus /> New ad
          </button>
          <Dropdown label="More actions" className="tools" trigger={<Ellipsis />}>
            <button onClick={() => setView(view === 'issues' ? 'advertisers' : 'issues')}>
              {view === 'issues' ? (
                <>
                  <ContactRound />
                  Advertisers
                </>
              ) : (
                <>
                  <BookOpenText />
                  Back to ads
                </>
              )}
            </button>
            <button onClick={() => open({ type: 'import' })}>
              <FileUp /> Import CSV
            </button>
            <button onClick={download}>
              <FileDown /> Export CSV
            </button>
            <hr />
            <button title={identity} onClick={() => act(onExit, 'Desk closed')}>
              <LogOut />
              {sample ? 'Exit sample' : 'Sign out'}
            </button>
          </Dropdown>
        </div>
      </header>
      <main>
        {view === 'advertisers' && (
          <button className="back" onClick={() => setView('issues')}>
            <BookOpenText /> Back to ads
          </button>
        )}
        {sample && <p className="sample-note">Sample edition · Changes last this visit.</p>}
        {error && !modal && (
          <p className="error" role="alert">
            {error}
          </p>
        )}
        {view === 'issues' ? (
          <IssuesView
            ads={ads}
            issues={issueNames}
            selected={selected}
            onSelect={setCurrent}
            printed={printed}
            busy={busy}
            newIssue={() => open({ type: 'issue' })}
            newAd={() => open({ type: 'new' })}
            togglePrint={() =>
              act(
                () => setPrinted(selected, !printed.includes(selected)),
                printed.includes(selected) ? 'Issue reopened' : 'Stamped as printed',
              )
            }
            place={(ad, value) =>
              act(
                () => place(ad.id, selected, value),
                value ? 'Placement recorded' : 'Placement reopened',
              )
            }
            {...actions}
          />
        ) : (
          <AdvertisersView
            ads={ads}
            onSelectIssue={(i) => {
              setCurrent(i);
              setView('issues');
            }}
            {...actions}
          />
        )}
      </main>
      {notice && <Notice text={notice.text} key={notice.id} />}
      {['edit', 'new'].includes(modal?.type) && (
        <AdForm
          ad={modal.ad}
          initialIssue={view === 'issues' ? selected : null}
          issues={issueNames}
          save={async (...args) => {
            await save(...args);
            announce('Advertisement filed');
          }}
          onClose={() => open(null)}
        />
      )}
      {modal?.type === 'import' && (
        <ImportCSV
          issues={issueNames}
          importGroup={importGroup}
          onDone={(count) => {
            open(null);
            announce(count + ' ads imported');
          }}
          onClose={() => open(null)}
        />
      )}
      {modal?.type === 'issue' && (
        <Modal title="New issue" busy={busy} onClose={() => open(null)}>
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              const name = new FormData(e.currentTarget).get('name').trim();
              if (!name || issueNames.includes(name)) {
                setError('Give the issue a unique name.');
                return;
              }
              if (await act(() => addIssue(name), 'Issue opened')) {
                setCurrent(name);
                open(null);
              }
            }}
          >
            <label>
              Issue name
              <input name="name" required autoFocus />
            </label>
            {error && (
              <p className="error" role="alert">
                {error}
              </p>
            )}
            <div className="actions">
              <button className="primary" disabled={busy}>
                Create issue
              </button>
            </div>
          </form>
        </Modal>
      )}
      {modal?.type === 'delete' && (
        <Modal title="Delete advertisement?" busy={busy} onClose={() => open(null)}>
          <p>
            This removes <strong>{modal.ad.company}</strong> from every issue assigned to this ad.
          </p>
          {error && (
            <p className="error" role="alert">
              {error}
            </p>
          )}
          <div className="actions">
            <button disabled={busy} onClick={() => open(null)}>
              Keep ad
            </button>
            <button
              className="primary"
              disabled={busy}
              onClick={async () => {
                if (await act(() => remove(modal.ad.id), 'Advertisement removed')) open(null);
              }}
            >
              Delete ad
            </button>
          </div>
        </Modal>
      )}
    </div>
  );
}
