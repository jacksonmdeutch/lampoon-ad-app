import React, { useState } from 'react';
import { auth } from './firebase';
import { signInWithEmailAndPassword } from 'firebase/auth';
import { Footer, Masthead, Plate } from './Press';

export default function Login({ onTour }) {
  const [show, setShow] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  async function login(event) {
    event.preventDefault();
    const fields = new FormData(event.currentTarget);
    setBusy(true); setError('');
    try {
      await signInWithEmailAndPassword(auth, fields.get('email').trim(), fields.get('password'));
    } catch (err) {
      setError(err.code === 'auth/network-request-failed' ? 'The desk is offline. Check your connection and try again.' : err.code === 'auth/too-many-requests' ? 'Too many attempts. Give it a moment before trying again.' : 'That email and password did not open the desk. Please try again.');
    } finally { setBusy(false); }
  }
  return <div className="shell front">
    <Masthead><a className="quiet" href="https://www.harvardlampoon.com/" target="_blank" rel="noreferrer">The magazine ↗</a></Masthead>
    <div className="dateline"><span>Cambridge, Massachusetts</span><span>Business office</span></div>
    <main className="front-grid">
      <section className="cover"><p className="kicker"><span className="line"/> Advertising department</p>
        <h1>The Ad <i>Desk<span>.</span></i></h1>
        <p className="deck">The business of putting ads in print.</p><Plate />
      </section>
      <section className="login-panel">
        <div className="seal" aria-hidden="true">L</div><h2>Staff entrance</h2>
        <p>Sign in to manage issues, advertisers, and placements.</p>
        <form onSubmit={login}><label>Email address<input name="email" type="email" autoComplete="username" placeholder="you@example.com" required /></label>
          <label>Password<span className="password"><input name="password" type={show ? 'text' : 'password'} autoComplete="current-password" required /><button type="button" aria-pressed={show} onClick={() => setShow(!show)}>{show ? 'Hide' : 'Show'}</button></span></label>
          {error && <p className="error" role="alert">{error}</p>}
          <button className="primary enter" disabled={busy}>{busy ? 'Opening the desk…' : 'Enter the desk'} <span aria-hidden="true">→</span></button>
        </form><button className="tour" onClick={onTour}>Explore a sample issue <span aria-hidden="true">↗</span></button>
      </section>
    </main><Footer />
  </div>;
}
