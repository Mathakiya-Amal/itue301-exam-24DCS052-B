import { useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { apiFetch } from '../utils/api.js';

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
    return <Navigate to={role === 'agent' ? '/agent' : '/my-parcels'} replace />;
  }

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setInfo('');
    setLoading(true);

    try {
      if (mode === 'register') {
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

        if (data.token && data.customer) {
          login({
            customer: data.customer,
            token: data.token,
            role: data.customer.role || 'customer'
          });
          navigate('/my-parcels');
          return;
        }

        setInfo('Account registered. Please sign in with your credentials.');
        setMode('login');
        setPassword('');
        return;
      }

      const { response, data } = await apiFetch('/auth/login', {
        method: 'POST',
        body: {
          email: email.trim(),
          password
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

      navigate(userRole === 'agent' ? '/agent' : '/my-parcels');
    } catch (err) {
      setError(err.message || 'Unable to connect to the server.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <section className="page-container auth-page">
      <div className="card auth-card">
        <h1>{mode === 'login' ? 'Sign in to SwiftParcel' : 'Create Customer Account'}</h1>
        <p className="muted">Book parcels, track deliveries, and manage shipments.</p>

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
              placeholder="customer@example.com"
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

          <button type="submit" className="btn btn-primary" disabled={loading}>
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
