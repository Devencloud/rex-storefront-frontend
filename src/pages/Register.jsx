import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import PasswordField from '../components/PasswordField';
import { register } from '../api.js';
import '../auth.css';

export default function Register() {
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (loading) return;

    const cleanEmail = email.trim();

    if (!cleanEmail || !password || !confirm) {
      setError('Fill in all the fields.');
      return;
    }
    if (password.length < 8 || password.length > 72) {
      setError('Password must be 8 to 72 characters.');
      return;
    }
    if (password !== confirm) {
      setError("Passwords don't match.");
      return;
    }

    setError('');
    setLoading(true);
    try {
      await register(cleanEmail, password);
      navigate('/login', { state: { registered: true, email: cleanEmail } });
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

        <p className="auth-eyebrow">Join REX</p>
        <h1 className="auth-title">Create your account</h1>
        <p className="auth-sub">Save your cart and track your orders.</p>

        <div className="auth-field">
          <label className="auth-label" htmlFor="reg-email">
            Email
          </label>
          <input
            id="reg-email"
            className="auth-input"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="name@company.com"
            autoComplete="email"
          />
        </div>

        <PasswordField
          id="reg-password"
          label="Password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="At least 8 characters"
          autoComplete="new-password"
        />

        <PasswordField
          id="reg-confirm"
          label="Confirm password"
          value={confirm}
          onChange={(e) => setConfirm(e.target.value)}
          placeholder="Re-enter your password"
          autoComplete="new-password"
        />

        <p className="auth-error" role="alert">
          {error}
        </p>

        <button type="submit" className="auth-btn">
          {loading ? 'Creating account…' : 'Create account'}
        </button>

        <p className="auth-switch">
          Already have an account? <Link to="/login">Sign in</Link>
        </p>
      </form>
    </main>
  );
}