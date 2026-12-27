import React, { useState } from 'react';
import { ArrowRight } from 'lucide-react';
import { auth } from './firebase';
import { signInWithEmailAndPassword } from 'firebase/auth';

export default function Login({ onTour }) {
  const [show, setShow] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  async function login(event) {
    event.preventDefault();
    const fields = new FormData(event.currentTarget);
    setBusy(true);
    setError('');
    try {
      await signInWithEmailAndPassword(auth, fields.get('email').trim(), fields.get('password'));
    } catch (err) {
      setError(
        err.code === 'auth/network-request-failed'
          ? 'The desk is offline. Check your connection and try again.'
          : err.code === 'auth/too-many-requests'
            ? 'Too many attempts. Give it a moment before trying again.'
            : 'That email and password did not open the desk. Please try again.',
      );
    } finally {
      setBusy(false);
    }
  }
  return (
    <main className="entrance">
      <section className="login-panel" aria-label="Staff sign-in">
        <div className="masthead">
          <span aria-hidden="true" className="ibis" />
          <h1>The Harvard Lampoon</h1>
          <p>Ad Desk</p>
        </div>
        <form onSubmit={login}>
          <label>
            Email address
            <input
              name="email"
              type="email"
              autoComplete="username"
              placeholder="you@example.com"
              required
            />
          </label>
          <label>
            Password
            <span className="password">
              <input
                name="password"
                type={show ? 'text' : 'password'}
                autoComplete="current-password"
                required
              />
              <button type="button" aria-pressed={show} onClick={() => setShow(!show)}>
                {show ? 'Hide' : 'Show'}
              </button>
            </span>
          </label>
          {error && (
            <p className="error" role="alert">
              {error}
            </p>
          )}
          <button className="primary enter" disabled={busy}>
            {busy ? 'Opening the desk…' : 'Enter the desk'} <ArrowRight />
          </button>
        </form>

        {onTour && <button onClick={onTour}>Sample issue</button>}
      </section>
    </main>
  );
}
