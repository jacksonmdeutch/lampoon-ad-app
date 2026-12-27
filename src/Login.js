import React, { useState } from 'react';
import { Wordmark } from './Brand';
import { auth } from './firebase';
import { signInWithEmailAndPassword } from 'firebase/auth';

function Login() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(false);

  const handleLogin = async e => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      await signInWithEmailAndPassword(auth, email, password);
    } catch (err) {
      setError('That email and password don’t match. Try again.');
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
        <input type="password" name="password" autoComplete="current-password" required value={password} onChange={e => setPassword(e.target.value)} />
      </label>
      {error && <p className="error" role="alert">{error}</p>}
      <button className="btn" disabled={loading}>{loading ? 'Signing in…' : 'Sign in'}</button>
    </form></div>
  );
}

export default Login;
