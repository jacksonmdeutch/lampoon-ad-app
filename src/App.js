import React, { useState, useEffect, useCallback } from 'react';
import './App.css';
import IssuesView from './IssuesView';
import AdvertisersView from './AdvertisersView';
import AddAdForm from './AddAdForm';
import EditAdForm from './EditAdForm';
import ImportCSV from './ImportCSV';
import Login from './Login';
import Intro, { introSeen } from './Intro';
import Dialog from './Dialog';
import { Crest, Wordmark } from './Brand';
import { mergeIssues } from './sheetSync';
import { db, auth } from './firebase';
import { onAuthStateChanged, signOut } from 'firebase/auth';
import {
  collection,
  onSnapshot,
  addDoc,
  updateDoc,
  doc,
  setDoc,
  deleteDoc,
  writeBatch,
} from 'firebase/firestore';

function App() {
  const [view, setView] = useState('issues');
  const [showIntro, setShowIntro] = useState(() => !introSeen());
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

  const endIntro = useCallback(() => setShowIntro(false), []);

  // Load ads from Firebase in real time
useEffect(() => {
  if (!user) return;
  const unsub = onSnapshot(collection(db, 'ads'), snapshot => {
    const loaded = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
    setAds(loaded);
    setLoading(false);
  });
  return unsub;
}, [user]);

// Load issues + printed status from Firebase
useEffect(() => {
  if (!user) return;
  const unsub = onSnapshot(doc(db, 'meta', 'issues'), snapshot => {
    if (snapshot.exists()) {
      const data = snapshot.data();
      setIssues(data.list || []);
      setPrintedIssues(data.printed || []);
    } else {
      setDoc(doc(db, 'meta', 'issues'), {
        list: ['Matt', 'Sterling', 'Destination', '150th', 'Commencement', 'Hamza'],
        printed: []
      });
    }
  });
  return unsub;
}, [user]);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (u) => {
      setUser(u);
      setAuthLoading(false);
    });
    return unsub;
  }, []);

  const handleTogglePlaced = async (adId, issue) => {
    const ad = ads.find(a => a.id === adId);
    const newPlaced = { ...ad.placed, [issue]: !ad.placed[issue] };
    await updateDoc(doc(db, 'ads', adId), { placed: newPlaced });
  };

  const handleDeleteAd = async (adId) => {
    await deleteDoc(doc(db, 'ads', adId));
  };

  const handleAddIssue = async (name) => {
    if (!issues.includes(name)) {
      const newList = [...issues, name];
      await updateDoc(doc(db, 'meta', 'issues'), { list: newList });
    }
  };

  const handleAddAd = async (newAd, updatedIssues) => {
    const { id, ...adData } = newAd;
    await addDoc(collection(db, 'ads'), adData);
    if (updatedIssues) {
      const newIssues = updatedIssues.filter(i => !issues.includes(i));
      if (newIssues.length > 0) {
        await updateDoc(doc(db, 'meta', 'issues'), {
          list: [...issues, ...newIssues]
        });
      }
    }
  };

  const handleEditAd = async (updatedAd, updatedIssues) => {
    const { id, ...adData } = updatedAd;
    await updateDoc(doc(db, 'ads', id), adData);
    if (updatedIssues) {
      const newIssues = updatedIssues.filter(i => !issues.includes(i));
      if (newIssues.length > 0) {
        await updateDoc(doc(db, 'meta', 'issues'), {
          list: [...issues, ...newIssues]
        });
      }
    }
  };

  const handleToggleIssuePrinted = async (issue) => {
    const newPrinted = printedIssues.includes(issue)
      ? printedIssues.filter(i => i !== issue)
      : [...printedIssues, issue];
    await updateDoc(doc(db, 'meta', 'issues'), { printed: newPrinted });
  };

  const handleSelectIssue = (issue) => {
    setSelectedIssue(issue);
    setView('issues');
  };

  const handleExportCSV = () => {
    const headers = [
      'Company', 'Sold By', 'Size', 'Issues', 'Num Issues',
      'Issues Placed', 'Issues Remaining', 'Ad Copy', 'Notes'
    ];

    const rows = ads.map(ad => {
      const placedIssues = ad.issues.filter(issue => ad.placed[issue]);
      const remainingCount = ad.issues.length - placedIssues.length;

      return [
        ad.company,
        ad.soldBy,
        ad.size,
        ad.issues.join('; '),
        ad.numIssues,
        placedIssues.length > 0 ? placedIssues.join('; ') : 'None',
        remainingCount === 0 ? 'COMPLETED' : String(remainingCount),
        ad.adCopy || 'Not received',
        ad.notes || ''
      ];
    });

    const csvContent = [headers, ...rows]
      .map(row => row.map(cell => `"${String(cell).replace(/"/g, '""')}"`).join(','))
      .join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'lampoon-ads.csv';
    link.click();
    URL.revokeObjectURL(url);
  };

  const handleImportAds = async (newAds) => {
    for (const ad of newAds) {
      await addDoc(collection(db, 'ads'), ad);
    }
  };

  // One batch, so the sheet lands completely or not at all.
  const handleSync = async (plan, sheet, extras) => {
    const batch = writeBatch(db);
    plan.added.forEach(ad => batch.set(doc(collection(db, 'ads')), ad));
    plan.updated.forEach(({ id, changes }) => batch.update(doc(db, 'ads', id), changes));
    extras.forEach(({ id }) => batch.delete(doc(db, 'ads', id)));
    batch.update(doc(db, 'meta', 'issues'), { list: mergeIssues(issues, sheet) });
    await batch.commit();
  };

  const intro = showIntro && <Intro onDone={endIntro} />;

  if (authLoading || (user && loading)) {
    return <>{intro || <p className="loading">Loading…</p>}</>;
  }

  if (!user) {
    return <><Login />{intro}</>;
  }

  return (
    <div className="shell">
      <header className="top">
        <div className="brand"><Crest /><Wordmark /></div>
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
        <button className="link" title={user.email} onClick={() => signOut(auth)}>Sign out</button>
      </footer>

      {showAddAd && <AddAdForm issues={issues} onAddAd={handleAddAd} onClose={() => setShowAddAd(false)} />}
      {editingAd && <EditAdForm ad={editingAd} issues={issues} onSave={handleEditAd} onClose={() => setEditingAd(null)} />}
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
      {intro}
    </div>
  );
}

export default App;
