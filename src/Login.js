import React, { useState } from 'react';
import { Wordmark } from './Brand';
import { auth } from './firebase';
import { signInWithEmailAndPassword } from 'firebase/auth';

function Login() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [show, setShow] = useState(false);
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(false);

  const handleLogin = async e => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      await signInWithEmailAndPassword(auth, email.trim(), password);
    } catch (err) {
      setError({
        'auth/network-request-failed': 'You seem to be offline. Check your connection and try again.',
        'auth/too-many-requests': 'Too many tries. Wait a moment, then try again.',
      }[err.code] || 'That email and password don’t match. Try again.');
    }
    setLoading(false);
  };

  return (
    <div className="login-page"><form className="login" onSubmit={handleLogin}>
      <h1><span className="sr-only">Lampoon Ads</span><Wordmark /></h1>
      <label>
        <span>Email</span>
        <input type="email" name="email" autoComplete="username" required value={email} onChange={e => setEmail(e.target.value)} />
      </label>
      <label>
        <span>Password</span>
        <input type={show ? 'text' : 'password'} name="password" autoComplete="current-password" required value={password} onChange={e => setPassword(e.target.value)} />
      </label>
      <button type="button" className="link show" aria-pressed={show} onClick={() => setShow(!show)}>{show ? 'Hide password' : 'Show password'}</button>
      {error && <p className="error" role="alert">{error}</p>}
      <button className="btn" disabled={loading}>{loading ? 'Signing in…' : 'Sign in'}</button>
    </form></div>
  );
}

export default Login;
