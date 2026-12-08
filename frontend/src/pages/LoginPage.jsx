import { useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { apiFetch } from '../utils/api.js';

const DEMO_ACCOUNTS = [
  { label: 'Customer (Aarav)', email: 'customer@swiftparcel.com', password: 'Customer@123', badge: 'customer' },
  { label: 'Agent 1 (Riya)', email: 'agent@swiftparcel.com', password: 'Agent@123', badge: 'agent' },
  { label: 'Agent 2 (Karan)', email: 'agent2@swiftparcel.com', password: 'Agent@123', badge: 'agent' },
  { label: 'Admin (Vikram)', email: 'admin@swiftparcel.com', password: 'Admin@123', badge: 'admin' }
];

function getLandingRoute(role) {
  if (role === 'admin') return '/admin';
  if (role === 'agent') return '/agent';
  return '/my-parcels';
}

export default function LoginPage() {
  const { token, role, login } = useAuth();
  const navigate = useNavigate();

  const [mode, setMode] = useState('login');
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');

  if (token) {
    return <Navigate to={getLandingRoute(role)} replace />;
  }

  const performLogin = async (loginEmail, loginPassword) => {
    setError('');
    setInfo('');
    setLoading(true);
    try {
      const { response, data } = await apiFetch('/auth/login', {
        method: 'POST',
        body: {
          email: loginEmail.trim(),
          password: loginPassword
        }
      });

      if (!response.ok) {
        throw new Error(data.message || 'Invalid email or password.');
      }

      const userRole = data.customer?.role || data.role || 'customer';
      login({
        customer: data.customer,
        token: data.token,
        role: userRole
      });

      navigate(getLandingRoute(userRole));
    } catch (err) {
      setError(err.message || 'Unable to connect to the server.');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (mode === 'login') {
      await performLogin(email, password);
      return;
    }

    setError('');
    setInfo('');
    setLoading(true);

    try {
      const { response, data } = await apiFetch('/auth/register', {
        method: 'POST',
        body: {
          name: name.trim(),
          email: email.trim(),
          password,
          phone: phone.trim()
        }
      });

      if (!response.ok) {
        throw new Error(data.message || 'Registration failed.');
      }

      setInfo('Account registered! Please sign in with your credentials.');
      setMode('login');
      setPassword('');
    } catch (err) {
      setError(err.message || 'Unable to register account.');
    } finally {
      setLoading(false);
    }
  };

  const handleQuickLogin = (account) => {
    setMode('login');
    setEmail(account.email);
    setPassword(account.password);
    performLogin(account.email, account.password);
  };

  return (
    <section className="page-container auth-layout">
      <div className="auth-hero">
        <span className="hero-pill">Regional Courier &amp; Logistics Platform</span>
        <h1>Fast, transparent parcel booking &amp; real-time dispatch.</h1>
        <p>
          Customers book and track shipments in seconds, delivery agents manage
          their assigned runs without collisions, and admins oversee every hub,
          agent, and parcel from one command center.
        </p>

        <div className="demo-box">
          <h3>Quick Role Sign-In</h3>
          <div className="demo-grid">
            {DEMO_ACCOUNTS.map((acc) => (
              <button
                key={acc.email}
                type="button"
                className="demo-btn"
                disabled={loading}
                onClick={() => handleQuickLogin(acc)}
              >
                <span className="demo-btn__title">{acc.label}</span>
                <span className={`role-badge role-badge--${acc.badge}`}>{acc.badge}</span>
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="card auth-card">
        <h2>{mode === 'login' ? 'Sign in to SwiftParcel' : 'Create Customer Account'}</h2>
        <p className="muted">
          {mode === 'login'
            ? 'Enter your credentials or choose a demo role.'
            : 'Register as a new SwiftParcel customer.'}
        </p>

        {error && <p className="alert alert-error">{error}</p>}
        {info && <p className="alert alert-success">{info}</p>}

        <form onSubmit={handleSubmit} className="form-stack">
          {mode === 'register' && (
            <>
              <label className="form-field">
                <span>Full Name</span>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Aarav Patel"
                  required
                />
              </label>

              <label className="form-field">
                <span>Phone</span>
                <input
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="9876543210"
                />
              </label>
            </>
          )}

          <label className="form-field">
            <span>Email</span>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="customer@swiftparcel.com"
              required
            />
          </label>

          <label className="form-field">
            <span>Password</span>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter your password"
              required
            />
          </label>

          <button type="submit" className="btn btn-primary btn-block" disabled={loading}>
            {loading
              ? mode === 'login'
                ? 'Signing in…'
                : 'Creating account…'
              : mode === 'login'
                ? 'Sign In'
                : 'Register'}
          </button>
        </form>

        <div className="auth-switch">
          {mode === 'login' ? (
            <button
              type="button"
              className="btn-link"
              onClick={() => {
                setMode('register');
                setError('');
                setInfo('');
              }}
            >
              New to SwiftParcel? Register as a customer
            </button>
          ) : (
            <button
              type="button"
              className="btn-link"
              onClick={() => {
                setMode('login');
                setError('');
                setInfo('');
              }}
            >
              Already have an account? Sign in
            </button>
          )}
        </div>
      </div>
    </section>
  );
}
