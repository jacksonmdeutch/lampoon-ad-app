import React, { useState } from 'react';
import { Wordmark } from './Brand';
import { signIn } from './signIn';

function Login() {
  const [password, setPassword] = useState('');
  const [show, setShow] = useState(false);
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(false);

  const handleLogin = async e => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setError(await signIn(password));
    setLoading(false);
  };

  return (
    <div className="login-page"><form className="login" onSubmit={handleLogin}>
      <h1><span className="sr-only">Lampoon Ads</span><Wordmark /></h1>
      <label>
        <span>Password</span>
        <input type={show ? 'text' : 'password'} name="password" autoComplete="current-password" autoFocus required value={password} onChange={e => setPassword(e.target.value)} />
      </label>
      <button type="button" className="link show" aria-pressed={show} onClick={() => setShow(!show)}>{show ? 'Hide password' : 'Show password'}</button>
      {error && <p className="error" role="alert">{error}</p>}
      <button className="btn" disabled={loading}>{loading ? 'Entering…' : 'Enter'}</button>
    </form></div>
  );
}

export default Login;
