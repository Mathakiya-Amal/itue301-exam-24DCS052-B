import { useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';

export default function LoginPage() {
  const { token, role, login } = useAuth();
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [selectedRole, setSelectedRole] = useState('customer');
  const [error, setError] = useState('');

  if (token) {
    return <Navigate to={role === 'agent' ? '/agent' : '/my-parcels'} replace />;
  }

  const handleSubmit = (e) => {
    e.preventDefault();
    setError('');

    if (!email.trim() || !password.trim()) {
      setError('Please enter both email and password.');
      return;
    }

    login({
      customer: {
        name: email.split('@')[0] || 'Customer',
        email: email.trim(),
        role: selectedRole
      },
      token: 'demo-local-token',
      role: selectedRole
    });

    navigate(selectedRole === 'agent' ? '/agent' : '/my-parcels');
  };

  return (
    <section className="page-container auth-page">
      <div className="card auth-card">
        <h1>Sign in to SwiftParcel</h1>
        <p className="muted">Book parcels, track deliveries, and manage shipments.</p>

        {error && <p className="alert alert-error">{error}</p>}

        <form onSubmit={handleSubmit} className="form-stack">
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

          <label className="form-field">
            <span>Demo Role (Task 1 Preview)</span>
            <select
              value={selectedRole}
              onChange={(e) => setSelectedRole(e.target.value)}
            >
              <option value="customer">Customer</option>
              <option value="agent">Delivery Agent</option>
            </select>
          </label>

          <button type="submit" className="btn btn-primary">
            Sign In
          </button>
        </form>
      </div>
    </section>
  );
}
