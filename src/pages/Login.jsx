import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import PasswordField from '../components/PasswordField';
import { login } from '../api.js';
import { saveTokens } from '../auth.js';
import '../auth.css';

export default function Login() {
  const location = useLocation();
  const navigate = useNavigate();
  const justRegistered = location.state?.registered === true;
  const redirectTo = location.state?.from || '/';

  const [email, setEmail] = useState(location.state?.email ?? '');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (loading) return;

    const cleanEmail = email.trim();
    if (!cleanEmail || !password) {
      setError('Enter your email and password.');
      return;
    }

    setError('');
    setLoading(true);
    try {
      const tokens = await login(cleanEmail, password);
      saveTokens(tokens);
      navigate(redirectTo, { replace: true });
    } catch (err) {
      setError(err.message);
      setLoading(false);
    }
  };

  return (
    <main className="auth-page">
      <form className="auth-card" onSubmit={handleSubmit} noValidate>
        <div className="auth-top">
          <Link to="/" className="auth-back">
            ← Back to store
          </Link>
          <span className="auth-logo">REX</span>
        </div>

        <p className="auth-eyebrow">Welcome back</p>
        <h1 className="auth-title">Sign in to REX</h1>
        <p className="auth-sub">Pick up where you left off.</p>

        {justRegistered && (
          <p style={{ fontSize: 13, color: '#7fd0a0', margin: '-8px 0 18px' }} role="status">
            Account created. Sign in to continue.
          </p>
        )}

        <div className="auth-field">
          <label className="auth-label" htmlFor="login-email">
            Email
          </label>
          <input
            id="login-email"
            className="auth-input"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="name@company.com"
            autoComplete="email"
          />
        </div>

        <PasswordField
          id="login-password"
          label="Password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="Enter your password"
          autoComplete="current-password"
        />

        <p className="auth-error" role="alert">
          {error}
        </p>

        <button type="submit" className="auth-btn">
          {loading ? 'Signing in…' : 'Sign in'}
        </button>

        <p className="auth-switch">
          New to REX? <Link to="/register">Create an account</Link>
        </p>
      </form>
    </main>
  );
}