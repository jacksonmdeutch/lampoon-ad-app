import React, { useState, useEffect, useCallback } from 'react';
import './App.css';
import IssuesView from './IssuesView';
import AdvertisersView from './AdvertisersView';
import AdForm from './AdForm';
import ImportCSV from './ImportCSV';
import Login from './Login';
import Intro, { introSeen } from './Intro';
import { embedded, useEmbed } from './embed';
import Dialog from './Dialog';
import { Crest, Wordmark } from './Brand';
import { mergeIssues } from './sheetSync';
import { plural } from './adHelpers';
import { db, auth } from './firebase';
import { exportCSV, startingIssues } from './ledger';
import { onAuthStateChanged, signOut } from 'firebase/auth';
import {
  arrayRemove,
  arrayUnion,
  collection,
  deleteDoc,
  doc,
  FieldPath,
  onSnapshot,
  runTransaction,
  setDoc,
  updateDoc,
  writeBatch,
} from 'firebase/firestore';
import { getDownloadURL, getStorage, ref, uploadBytes } from 'firebase/storage';

const adsRef = () => collection(db, 'ads');
const metaRef = () => doc(db, 'meta', 'issues');
const SAVE_FAILED = 'That didn’t save. Check your connection and try again.';

function App() {
  const [view, setView] = useState('issues');
  const [showIntro, setShowIntro] = useState(() => !embedded && !introSeen());
  const [ads, setAds] = useState([]);
  const [issues, setIssues] = useState([]);
  const [printedIssues, setPrintedIssues] = useState([]);
  const [showAddAd, setShowAddAd] = useState(false);
  const [editingAd, setEditingAd] = useState(null);
  const [deletingAd, setDeletingAd] = useState(null);
  const [selectedIssue, setSelectedIssue] = useState(null);
  const [showImport, setShowImport] = useState(false);
  const [loading, setLoading] = useState(true);
  const [user, setUser] = useState(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [offline, setOffline] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [notice, setNotice] = useState(null);

  const endIntro = useCallback(() => setShowIntro(false), []);

  useEmbed(authLoading ? 'loading' : user ? 'signed-in' : 'signed-out');

  // Ads and issues stay in step with the database while someone is signed in.
  useEffect(() => {
    if (!user) return undefined;
    const fail = () => setOffline(true);
    const stopAds = onSnapshot(adsRef(), snapshot => {
      setAds(snapshot.docs.map(d => {
        const data = d.data();
        return { ...data, id: d.id, company: data.company || 'No name', issues: data.issues || [], placed: data.placed || {} };
      }));
      setLoading(false);
    }, fail);
    const stopIssues = onSnapshot(metaRef(), snapshot => {
      if (snapshot.exists()) {
        setIssues(snapshot.data().list || []);
        setPrintedIssues(snapshot.data().printed || []);
      } else if (!snapshot.metadata.fromCache) {
        runTransaction(db, async tx => {
          const current = await tx.get(metaRef());
          if (!current.exists()) tx.set(metaRef(), { list: startingIssues, printed: [] });
        }).catch(fail);
      }
    }, fail);
    return () => {
      stopAds();
      stopIssues();
    };
  }, [user, attempt]);

  useEffect(() => onAuthStateChanged(auth, u => {
    setUser(u);
    setAuthLoading(false);
    if (!u) setLoading(true);
  }), []);

  useEffect(() => {
    if (!notice) return undefined;
    const timer = setTimeout(() => setNotice(null), 5000);
    return () => clearTimeout(timer);
  }, [notice]);

  // For one-click changes: say so if the save fails.
  const attemptSave = async save => {
    try {
      await save;
      return true;
    } catch {
      setNotice(SAVE_FAILED);
      return false;
    }
  };

  // These touch only the field that changed, so two people can work at once.
  const handleTogglePlaced = (adId, issue) => {
    const ad = ads.find(a => a.id === adId);
    return attemptSave(updateDoc(doc(db, 'ads', adId), new FieldPath('placed', issue), !ad.placed[issue]));
  };

  const handleAddIssue = name => attemptSave(setDoc(metaRef(), { list: arrayUnion(name) }, { merge: true }));

  const handleToggleIssuePrinted = issue => attemptSave(setDoc(metaRef(), {
    printed: printedIssues.includes(issue) ? arrayRemove(issue) : arrayUnion(issue),
  }, { merge: true }));

  const handleDeleteAd = async adId => {
    if (await attemptSave(deleteDoc(doc(db, 'ads', adId)))) setNotice('Ad deleted.');
  };

  // Adds or edits one ad, uploading its file first when there is one.
  const handleSaveAd = async (fields, id, file) => {
    const record = id ? doc(db, 'ads', id) : doc(adsRef());
    let ad = fields;
    if (file) {
      const upload = ref(getStorage(), `ad-copy/${user.uid}/${record.id}/${crypto.randomUUID()}/${file.name}`);
      await uploadBytes(upload, file);
      ad = { ...fields, adCopy: await getDownloadURL(upload) };
    }
    const batch = writeBatch(db);
    if (id) batch.update(record, ad);
    else batch.set(record, { ...ad, placed: {} });
    if (ad.issues.length) batch.set(metaRef(), { list: arrayUnion(...ad.issues) }, { merge: true });
    await batch.commit();
  };

  const handleSelectIssue = (issue) => {
    setSelectedIssue(issue);
    setView('issues');
  };

  const handleExportCSV = () => {
    const url = URL.createObjectURL(new Blob([exportCSV(ads)], { type: 'text/csv;charset=utf-8;' }));
    const link = document.createElement('a');
    link.href = url;
    link.download = 'lampoon-ads.csv';
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const handleImportAds = async newAds => {
    const batch = writeBatch(db);
    newAds.forEach(ad => batch.set(doc(adsRef()), ad));
    const names = [...new Set(newAds.flatMap(ad => ad.issues))];
    if (names.length) batch.set(metaRef(), { list: arrayUnion(...names) }, { merge: true });
    await batch.commit();
    setNotice(`${plural(newAds.length, 'ad')} added.`);
  };

  // One batch, so the sheet lands completely or not at all.
  const handleSync = async (plan, sheet, extras) => {
    const batch = writeBatch(db);
    plan.added.forEach(ad => batch.set(doc(adsRef()), ad));
    plan.updated.forEach(({ id, changes }) => batch.update(doc(db, 'ads', id), changes));
    extras.forEach(({ id }) => batch.delete(doc(db, 'ads', id)));
    batch.update(metaRef(), { list: mergeIssues(issues, sheet) });
    await batch.commit();
    setNotice('The app now matches the sheet.');
  };

  const intro = showIntro && <Intro onDone={endIntro} />;

  if (user && offline) {
    return (
      <div className="loading">
        <div>
          <p>The ads couldn’t be loaded. Check your connection, or that this account has access.</p>
          <button className="new-ad" onClick={() => { setOffline(false); setLoading(true); setAttempt(n => n + 1); }}>Try again</button>
          <button className="link" onClick={() => { setOffline(false); signOut(auth); }}>Sign out</button>
        </div>
      </div>
    );
  }

  if (authLoading || (user && loading)) {
    return <>{intro || <p className="loading">Loading…</p>}</>;
  }

  if (!user) {
    return <><Login />{intro}</>;
  }

  return (
    <div className="shell">
      <header className="top">
        {!embedded && <div className="brand"><Crest /><Wordmark /></div>}
        <nav aria-label="Main">
          <button className="link" aria-current={view === 'issues' ? 'page' : undefined} onClick={() => setView('issues')}>Issues</button>
          <button className="link" aria-current={view === 'advertisers' ? 'page' : undefined} onClick={() => setView('advertisers')}>Advertisers</button>
        </nav>
        <button className="new-ad" onClick={() => setShowAddAd(true)}>New ad</button>
      </header>

      <main>
        {view === 'issues' && (
          <IssuesView
            ads={ads}
            issues={issues}
            printedIssues={printedIssues}
            selectedIssue={selectedIssue || issues[0]}
            onSelectIssue={setSelectedIssue}
            onTogglePlaced={handleTogglePlaced}
            onAddIssue={handleAddIssue}
            onToggleIssuePrinted={handleToggleIssuePrinted}
            onEditAd={setEditingAd}
            onDeleteAd={setDeletingAd}
          />
        )}
        {view === 'advertisers' && (
          <AdvertisersView
            ads={ads}
            issues={issues}
            printedIssues={printedIssues}
            onSelectIssue={handleSelectIssue}
            onEditAd={setEditingAd}
            onDeleteAd={setDeletingAd}
          />
        )}
      </main>

      <footer className="bottom">
        <button className="link" onClick={() => setShowImport(true)}>Update from sheet</button>
        <button className="link" onClick={handleExportCSV}>Export</button>
        <button className="link" onClick={() => signOut(auth)}>Sign out</button>
      </footer>

      {showAddAd && <AdForm issues={issues} onSave={handleSaveAd} onClose={() => setShowAddAd(false)} />}
      {editingAd && <AdForm ad={editingAd} issues={issues} onSave={handleSaveAd} onClose={() => setEditingAd(null)} />}
      {showImport && <ImportCSV ads={ads} issues={issues} onImport={handleImportAds} onSync={handleSync} onClose={() => setShowImport(false)} />}
      {deletingAd && (
        <Dialog title={`Delete ${deletingAd.company}?`} className="dialog-small" onClose={() => setDeletingAd(null)}>
          <p>
            {deletingAd.issues.length > 1
              ? `This removes the ad from ${deletingAd.issues.join(', ')}. `
              : 'This removes the ad from the tracker. '}
            You can’t undo it.
          </p>
          <div className="dialog-actions">
            <button className="link quiet" autoFocus onClick={() => setDeletingAd(null)}>Keep it</button>
            <button className="btn" onClick={() => { handleDeleteAd(deletingAd.id); setDeletingAd(null); }}>Delete ad</button>
          </div>
        </Dialog>
      )}
      <p className={`notice ${notice ? 'notice-on' : ''}`} role="status">{notice}</p>
      {intro}
    </div>
  );
}

export default App;
