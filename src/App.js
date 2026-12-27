import React, { useEffect, useRef, useState } from 'react';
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
import { auth, db } from './firebase';
import Login from './Login';
import Desk from './Desk';
import { sampleAds, sampleIssues, startingIssues } from './ledger';
import { feedback } from './Interaction';
import './App.css';

const meta = () => doc(db, 'meta', 'issues');
const records = () => collection(db, 'ads');

function LiveDesk({ user }) {
  const [ads, setAds] = useState(null);
  const [issues, setIssues] = useState(null);
  const [printed, setPrinted] = useState([]);
  const [failure, setFailure] = useState(false);
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    let live = true;
    const fail = () => {
      if (live) setFailure(true);
    };
    const stopAds = onSnapshot(
      records(),
      (snap) => {
        setAds(
          snap.docs.map((d) => {
            const data = d.data();
            return {
              ...data,
              id: d.id,
              company: data.company || 'Unnamed advertiser',
              issues: Array.isArray(data.issues) ? data.issues : [],
              placed: data.placed || {},
            };
          }),
        );
      },
      fail,
    );
    const stopIssues = onSnapshot(
      meta(),
      { includeMetadataChanges: true },
      (snap) => {
        if (!snap.exists()) {
          if (!snap.metadata.fromCache)
            runTransaction(db, async (tx) => {
              const current = await tx.get(meta());
              if (!current.exists()) tx.set(meta(), { list: startingIssues, printed: [] });
            }).catch(fail);
          else setIssues([]);
          return;
        }
        setIssues(snap.data().list || []);
        setPrinted(snap.data().printed || []);
      },
      fail,
    );
    return () => {
      live = false;
      stopAds();
      stopIssues();
    };
  }, [attempt]);
  async function save(ad, id, file) {
    const record = id ? doc(records(), id) : doc(records());
    if (file) {
      const upload = ref(
        getStorage(),
        'ad-copy/' + user.uid + '/' + record.id + '/' + crypto.randomUUID() + '/' + file.name,
      );
      await uploadBytes(upload, file);
      ad = { ...ad, adCopy: await getDownloadURL(upload) };
    }
    const batch = writeBatch(db);
    if (id) batch.update(record, ad);
    else batch.set(record, { ...ad, placed: {} });
    batch.set(meta(), { list: arrayUnion(...ad.issues) }, { merge: true });
    await batch.commit();
  }
  async function importGroup(group) {
    const batch = writeBatch(db);
    const names = [...new Set(group.flatMap((ad) => ad.issues))];
    for (const { id, ...data } of group) batch.set(doc(records(), id), data);
    if (names.length) batch.set(meta(), { list: arrayUnion(...names) }, { merge: true });
    await batch.commit();
  }
  const exit = () => signOut(auth);
  if (failure)
    return (
      <div className="loading">
        <h1>The ledger couldn’t open.</h1>
        <p>Check your connection and staff access.</p>
        <button
          onClick={() => {
            setFailure(false);
            setAds(null);
            setIssues(null);
            setAttempt((n) => n + 1);
          }}
        >
          Retry
        </button>{' '}
        <button onClick={exit}>Sign out</button>
      </div>
    );
  if (!ads || !issues)
    return (
      <p className="loading" role="status">
        Opening the ledger…
      </p>
    );
  return (
    <Desk
      ads={ads}
      issues={issues}
      printed={printed}
      identity={user.email}
      onExit={exit}
      save={save}
      addIssue={(name) => setDoc(meta(), { list: arrayUnion(name) }, { merge: true })}
      setPrinted={(issue, value) =>
        setDoc(meta(), { printed: value ? arrayUnion(issue) : arrayRemove(issue) }, { merge: true })
      }
      place={(id, issue, value) => updateDoc(doc(records(), id), new FieldPath('placed', issue), value)}
      remove={(id) => deleteDoc(doc(records(), id))}
      importGroup={importGroup}
    />
  );
}

function SampleDesk({ onExit }) {
  const [ads, setAds] = useState(sampleAds);
  const [issues, setIssues] = useState(sampleIssues);
  const [printed, setPrinted] = useState([]);
  const urls = useRef([]);
  useEffect(() => {
    const created = urls.current;
    return () => created.forEach((url) => URL.revokeObjectURL(url));
  }, []);
  const addNames = (names) => setIssues((old) => [...new Set([...old, ...names])]);
  function save(ad, id, file) {
    if (file) {
      const url = URL.createObjectURL(file);
      urls.current.push(url);
      ad = { ...ad, adCopy: url };
    }
    setAds((old) =>
      id
        ? old.map((a) => (a.id === id ? { ...a, ...ad } : a))
        : [...old, { ...ad, placed: {}, id: crypto.randomUUID() }],
    );
    addNames(ad.issues);
  }
  return (
    <Desk
      sample
      ads={ads}
      issues={issues}
      printed={printed}
      identity="Sample edition"
      onExit={onExit}
      save={save}
      addIssue={(name) => addNames([name])}
      setPrinted={(issue, value) =>
        setPrinted((old) => (value ? [...new Set([...old, issue])] : old.filter((i) => i !== issue)))
      }
      place={(id, issue, value) =>
        setAds((old) =>
          old.map((ad) => (ad.id === id ? { ...ad, placed: { ...ad.placed, [issue]: value } } : ad)),
        )
      }
      remove={(id) => setAds((old) => old.filter((a) => a.id !== id))}
      importGroup={(group) => {
        setAds((old) => [...old, ...group]);
        addNames(group.flatMap((ad) => ad.issues));
      }}
    />
  );
}

const showSample = process.env.NODE_ENV === 'test' || process.env.REACT_APP_LOCAL_SAMPLE === 'true';
export default function App() {
  const [user, setUser] = useState(undefined);
  const [sample, setSample] = useState(false);
  useEffect(() => onAuthStateChanged(auth, setUser), []);
  return (
    <div {...feedback}>
      {user ? (
        <LiveDesk key={user.uid} user={user} />
      ) : showSample && sample ? (
        <SampleDesk onExit={() => setSample(false)} />
      ) : user === undefined ? (
        <p className="loading" role="status">
          Opening the desk…
        </p>
      ) : (
        <Login onTour={showSample ? () => setSample(true) : null} />
      )}
    </div>
  );
}
