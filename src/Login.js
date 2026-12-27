import React, { useState } from 'react';
import { KeyRound, BookOpenText, ArrowRight } from 'lucide-react';
import { auth } from './firebase';
import { signInWithEmailAndPassword } from 'firebase/auth';
import { Rail, Title, Plate } from './Press';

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
    <div className="shell front">
      <Rail>
        <a className="current" href="#staff">
          <KeyRound />
          Staff entrance
        </a>
        <button onClick={onTour}>
          <BookOpenText />
          Sample issue
        </button>
      </Rail>
      <main>
        <Title />
        <div className="section-rule">
          <h2>Staff entrance</h2>
        </div>
        <div className="front-grid">
          <section className="login-panel" id="staff" aria-label="Staff sign-in">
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
          </section>
          <Plate />
        </div>
      </main>
    </div>
  );
}
