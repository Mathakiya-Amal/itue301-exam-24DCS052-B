import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { apiFetch } from '../utils/api.js';

const STATUS_OPTIONS = [
  'All',
  'booked',
  'in-transit',
  'out-for-delivery',
  'delivered',
  'cancelled'
];

const NEXT_STATUS = {
  booked: 'in-transit',
  'in-transit': 'out-for-delivery',
  'out-for-delivery': 'delivered'
};

const STATUS_STYLES = {
  booked: { backgroundColor: '#dbeafe', color: '#1d4ed8', borderColor: '#93c5fd' },
  'in-transit': { backgroundColor: '#ffedd5', color: '#c2410c', borderColor: '#fdba74' },
  'out-for-delivery': { backgroundColor: '#f3e8ff', color: '#7e22ce', borderColor: '#d8b4fe' },
  delivered: { backgroundColor: '#dcfce7', color: '#15803d', borderColor: '#86efac' },
  cancelled: { backgroundColor: '#f3f4f6', color: '#4b5563', borderColor: '#d1d5db' }
};

export default function AdminDashboard() {
  const { customer, token, logout } = useAuth();
  const navigate = useNavigate();

  const [activeTab, setActiveTab] = useState('parcels');
  const [stats, setStats] = useState(null);
  const [parcels, setParcels] = useState([]);
  const [users, setUsers] = useState([]);
  const [hubs, setHubs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [feedback, setFeedback] = useState('');
  const [busyId, setBusyId] = useState('');

  // Filters
  const [statusFilter, setStatusFilter] = useState('All');
  const [agentFilter, setAgentFilter] = useState('All');
  const [roleFilter, setRoleFilter] = useState('All');

  // New User form
  const [newUser, setNewUser] = useState({
    name: '',
    email: '',
    password: '',
    phone: '',
    role: 'agent'
  });

  // New Hub form
  const [newHub, setNewHub] = useState({
    name: '',
    city: '',
    pincode: '',
    isOperational: true
  });

  const handleUnauthorized = (response) => {
    if (response.status === 401) {
      logout();
      navigate('/', { replace: true });
      return true;
    }
    return false;
  };

  const loadOverview = async () => {
    setLoading(true);
    setError('');
    try {
      const { response, data } = await apiFetch('/admin/overview', { token });
      if (handleUnauthorized(response)) return;
      if (!response.ok) {
        throw new Error(data.message || 'Failed to load admin dashboard.');
      }
      setStats(data.stats);
      setParcels(data.parcels || []);
      setUsers(data.users || []);
      setHubs(data.hubs || []);
    } catch (err) {
      setError(err.message || 'Unable to load admin overview.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadOverview();
  }, [token]);

  const agents = users.filter((u) => u.role === 'agent');

  const handleAssignAgent = async (parcelId, assignedAgentId) => {
    setBusyId(parcelId);
    setError('');
    setFeedback('');
    try {
      const { response, data } = await apiFetch(`/admin/parcels/${parcelId}/assign`, {
        method: 'PATCH',
        token,
        body: { assignedAgentId: assignedAgentId || null }
      });
      if (handleUnauthorized(response)) return;
      if (!response.ok) throw new Error(data.message || 'Failed to assign agent.');

      setParcels((prev) =>
        prev.map((p) => (p._id === data.parcel._id ? data.parcel : p))
      );
      setFeedback(
        `Parcel ${data.parcel.trackingId} assigned to ${
          data.parcel.assignedAgentId?.name || 'Unassigned'
        }.`
      );
    } catch (err) {
      setError(err.message);
    } finally {
      setBusyId('');
    }
  };

  const handleAdvanceStatus = async (parcel) => {
    const nextStatus = NEXT_STATUS[parcel.status];
    if (!nextStatus) return;

    setBusyId(parcel._id);
    setError('');
    setFeedback('');
    try {
      const { response, data } = await apiFetch(`/parcels/${parcel._id}/status`, {
        method: 'PATCH',
        token,
        body: { status: nextStatus }
      });
      if (handleUnauthorized(response)) return;
      if (!response.ok) throw new Error(data.message || 'Failed to advance status.');

      setParcels((prev) =>
        prev.map((p) => (p._id === data.parcel._id ? data.parcel : p))
      );
      setFeedback(`Updated ${data.parcel.trackingId} to "${data.parcel.status}".`);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusyId('');
    }
  };

  const handleCancelParcel = async (parcelId) => {
    setBusyId(parcelId);
    setError('');
    setFeedback('');
    try {
      const { response, data } = await apiFetch(`/parcels/${parcelId}/cancel`, {
        method: 'PATCH',
        token
      });
      if (handleUnauthorized(response)) return;
      if (!response.ok) throw new Error(data.message || 'Failed to cancel parcel.');

      setParcels((prev) =>
        prev.map((p) => (p._id === data.parcel._id ? data.parcel : p))
      );
      setFeedback(`Cancelled parcel ${data.parcel.trackingId}.`);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusyId('');
    }
  };

  const handleCreateUser = async (e) => {
    e.preventDefault();
    setBusyId('create-user');
    setError('');
    setFeedback('');
    try {
      const { response, data } = await apiFetch('/admin/users', {
        method: 'POST',
        token,
        body: newUser
      });
      if (handleUnauthorized(response)) return;
      if (!response.ok) throw new Error(data.message || 'Failed to create user.');

      setUsers((prev) => [data.user, ...prev]);
      setFeedback(`Created ${data.user.role} account for ${data.user.name}.`);
      setNewUser({ name: '', email: '', password: '', phone: '', role: 'agent' });
    } catch (err) {
      setError(err.message);
    } finally {
      setBusyId('');
    }
  };

  const handleRoleChange = async (userId, nextRole) => {
    setBusyId(userId);
    setError('');
    setFeedback('');
    try {
      const { response, data } = await apiFetch(`/admin/users/${userId}/role`, {
        method: 'PATCH',
        token,
        body: { role: nextRole }
      });
      if (handleUnauthorized(response)) return;
      if (!response.ok) throw new Error(data.message || 'Failed to update role.');

      setUsers((prev) => prev.map((u) => (u._id === data.user._id ? data.user : u)));
      setFeedback(`Updated ${data.user.name}'s role to ${data.user.role}.`);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusyId('');
    }
  };

  const handleDeleteUser = async (user) => {
    setBusyId(user._id);
    setError('');
    setFeedback('');
    try {
      const { response, data } = await apiFetch(`/admin/users/${user._id}`, {
        method: 'DELETE',
        token
      });
      if (handleUnauthorized(response)) return;
      if (!response.ok) throw new Error(data.message || 'Failed to delete user.');

      setUsers((prev) => prev.filter((u) => u._id !== user._id));
      if (user.role === 'agent') {
        setParcels((prev) =>
          prev.map((p) =>
            p.assignedAgentId?._id === user._id ? { ...p, assignedAgentId: null } : p
          )
        );
      }
      setFeedback(`Deleted user ${user.name}.`);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusyId('');
    }
  };

  const handleCreateHub = async (e) => {
    e.preventDefault();
    setBusyId('create-hub');
    setError('');
    setFeedback('');
    try {
      const { response, data } = await apiFetch('/admin/hubs', {
        method: 'POST',
        token,
        body: newHub
      });
      if (handleUnauthorized(response)) return;
      if (!response.ok) throw new Error(data.message || 'Failed to create hub.');

      setHubs((prev) => [...prev, data.hub]);
      setFeedback(`Added hub "${data.hub.name}" (${data.hub.city}).`);
      setNewHub({ name: '', city: '', pincode: '', isOperational: true });
    } catch (err) {
      setError(err.message);
    } finally {
      setBusyId('');
    }
  };

  const handleToggleHub = async (hubId) => {
    setBusyId(hubId);
    setError('');
    setFeedback('');
    try {
      const { response, data } = await apiFetch(`/hubs/${hubId}`, {
        method: 'PATCH',
        token
      });
      if (handleUnauthorized(response)) return;
      if (!response.ok) throw new Error(data.message || 'Failed to toggle hub.');

      setHubs((prev) => prev.map((h) => (h._id === data.hub._id ? data.hub : h)));
      setFeedback(
        `${data.hub.name} is now ${data.hub.isOperational ? 'Operational' : 'Offline'}.`
      );
    } catch (err) {
      setError(err.message);
    } finally {
      setBusyId('');
    }
  };

  const filteredParcels = parcels.filter((p) => {
    const matchStatus = statusFilter === 'All' || p.status === statusFilter;
    const matchAgent =
      agentFilter === 'All'
        ? true
        : agentFilter === 'Unassigned'
          ? !p.assignedAgentId
          : p.assignedAgentId?._id === agentFilter;
    return matchStatus && matchAgent;
  });

  const filteredUsers =
    roleFilter === 'All' ? users : users.filter((u) => u.role === roleFilter);

  const revenue = parcels
    .filter((p) => p.status !== 'cancelled')
    .reduce((sum, p) => sum + (p.charge || 0), 0);

  return (
    <section className="page-container">
      <div className="page-header">
        <div>
          <div className="section-tag">Full Access Control Center</div>
          <h1>Admin Dashboard</h1>
          <p className="muted">
            Welcome, <strong>{customer?.name}</strong>. Manage all parcels, agent assignments,
            customers, delivery agents, and hubs from one workspace.
          </p>
        </div>
        <button type="button" className="btn btn-secondary" onClick={loadOverview} disabled={loading}>
          Refresh Data
        </button>
      </div>

      {!loading && stats && (
        <div className="stats-grid stats-grid--5">
          <div className="stat-card">
            <span className="stat-card__label">Total Parcels</span>
            <strong className="stat-card__value">{parcels.length}</strong>
          </div>
          <div className="stat-card">
            <span className="stat-card__label">Revenue</span>
            <strong className="stat-card__value stat-card__value--green">₹{revenue}</strong>
          </div>
          <div className="stat-card">
            <span className="stat-card__label">Delivery Agents</span>
            <strong className="stat-card__value stat-card__value--blue">{agents.length}</strong>
          </div>
          <div className="stat-card">
            <span className="stat-card__label">Customers</span>
            <strong className="stat-card__value">
              {users.filter((u) => u.role === 'customer').length}
            </strong>
          </div>
          <div className="stat-card">
            <span className="stat-card__label">Operational Hubs</span>
            <strong className="stat-card__value stat-card__value--orange">
              {hubs.filter((h) => h.isOperational).length} / {hubs.length}
            </strong>
          </div>
        </div>
      )}

      <div className="tab-bar">
        <button
          type="button"
          className={`tab-btn ${activeTab === 'parcels' ? 'tab-btn--active' : ''}`}
          onClick={() => setActiveTab('parcels')}
        >
          All Parcels &amp; Agent Assignment ({parcels.length})
        </button>
        <button
          type="button"
          className={`tab-btn ${activeTab === 'users' ? 'tab-btn--active' : ''}`}
          onClick={() => setActiveTab('users')}
        >
          Manage Agents &amp; Customers ({users.length})
        </button>
        <button
          type="button"
          className={`tab-btn ${activeTab === 'hubs' ? 'tab-btn--active' : ''}`}
          onClick={() => setActiveTab('hubs')}
        >
          Manage Hubs ({hubs.length})
        </button>
      </div>

      {error && <p className="alert alert-error">{error}</p>}
      {feedback && <p className="alert alert-success">{feedback}</p>}

      {loading ? (
        <div className="card status-message">Loading dashboard data…</div>
      ) : activeTab === 'parcels' ? (
        <div className="card">
          <div className="card-header-row">
            <div>
              <h2>All Shipments &amp; Assigned Agents</h2>
              <p className="muted" style={{ marginBottom: 0 }}>
                Assign each parcel to a specific delivery agent, advance status, or cancel bookings.
              </p>
            </div>
            <div className="header-actions">
              <label className="filter-control">
                <span>Filter Agent</span>
                <select value={agentFilter} onChange={(e) => setAgentFilter(e.target.value)}>
                  <option value="All">All Agents</option>
                  <option value="Unassigned">Unassigned Only</option>
                  {agents.map((a) => (
                    <option key={a._id} value={a._id}>
                      {a.name}
                    </option>
                  ))}
                </select>
              </label>

              <label className="filter-control">
                <span>Filter Status</span>
                <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
                  {STATUS_OPTIONS.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </label>
            </div>
          </div>

          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Tracking ID</th>
                  <th>Customer</th>
                  <th>Route</th>
                  <th>Details</th>
                  <th>Status</th>
                  <th>Assigned Agent</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredParcels.length === 0 ? (
                  <tr>
                    <td colSpan="7" className="table-empty">
                      No parcels match the selected filters.
                    </td>
                  </tr>
                ) : (
                  filteredParcels.map((p) => {
                    const nextStatus = NEXT_STATUS[p.status];
                    const badgeStyle = STATUS_STYLES[p.status] || STATUS_STYLES.cancelled;
                    return (
                      <tr key={p._id}>
                        <td>
                          <div className="mono-strong">{p.trackingId}</div>
                          {p.serviceType === 'express' && (
                            <span className="express-tag">EXPRESS</span>
                          )}
                        </td>
                        <td>
                          <div>{p.customerId?.name || 'Customer'}</div>
                          <div className="muted-inline">{p.customerId?.email}</div>
                        </td>
                        <td>
                          <div>
                            {p.originHubId?.city || 'Hub'} → <strong>{p.destinationCity}</strong>
                          </div>
                          <div className="muted-inline">{p.originHubId?.name}</div>
                        </td>
                        <td>
                          <div>{p.weightKg} kg</div>
                          <div className="price-text">₹{p.charge}</div>
                        </td>
                        <td>
                          <span className="status-pill" style={badgeStyle}>
                            {p.status}
                          </span>
                        </td>
                        <td>
                          <select
                            className="inline-select"
                            value={p.assignedAgentId?._id || ''}
                            disabled={busyId === p._id}
                            onChange={(e) => handleAssignAgent(p._id, e.target.value)}
                          >
                            <option value="">-- Unassigned --</option>
                            {agents.map((a) => (
                              <option key={a._id} value={a._id}>
                                {a.name} ({a.email})
                              </option>
                            ))}
                          </select>
                        </td>
                        <td>
                          <div className="table-actions">
                            {nextStatus && (
                              <button
                                type="button"
                                className="btn btn-primary btn-sm"
                                disabled={busyId === p._id}
                                onClick={() => handleAdvanceStatus(p)}
                              >
                                → {nextStatus}
                              </button>
                            )}
                            {p.status === 'booked' && (
                              <button
                                type="button"
                                className="btn btn-danger btn-sm"
                                disabled={busyId === p._id}
                                onClick={() => handleCancelParcel(p._id)}
                              >
                                Cancel
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      ) : activeTab === 'users' ? (
        <div className="workspace-stack">
          <div className="card">
            <h2>Add Customer / Delivery Agent / Admin</h2>
            <form onSubmit={handleCreateUser} className="inline-form-grid">
              <label className="form-field">
                <span>Full Name</span>
                <input
                  type="text"
                  value={newUser.name}
                  onChange={(e) => setNewUser({ ...newUser, name: e.target.value })}
                  placeholder="Neha Joshi"
                  required
                />
              </label>
              <label className="form-field">
                <span>Email</span>
                <input
                  type="email"
                  value={newUser.email}
                  onChange={(e) => setNewUser({ ...newUser, email: e.target.value })}
                  placeholder="neha@swiftparcel.com"
                  required
                />
              </label>
              <label className="form-field">
                <span>Password</span>
                <input
                  type="password"
                  value={newUser.password}
                  onChange={(e) => setNewUser({ ...newUser, password: e.target.value })}
                  placeholder="Min 6 characters"
                  required
                />
              </label>
              <label className="form-field">
                <span>Phone</span>
                <input
                  type="tel"
                  value={newUser.phone}
                  onChange={(e) => setNewUser({ ...newUser, phone: e.target.value })}
                  placeholder="9876543210"
                />
              </label>
              <label className="form-field">
                <span>Role</span>
                <select
                  value={newUser.role}
                  onChange={(e) => setNewUser({ ...newUser, role: e.target.value })}
                >
                  <option value="agent">Delivery Agent</option>
                  <option value="customer">Customer</option>
                  <option value="admin">Admin</option>
                </select>
              </label>
              <div className="form-field form-field--submit">
                <button
                  type="submit"
                  className="btn btn-primary"
                  disabled={busyId === 'create-user'}
                >
                  {busyId === 'create-user' ? 'Creating…' : '+ Create User'}
                </button>
              </div>
            </form>
          </div>

          <div className="card">
            <div className="card-header-row">
              <h2>All Registered Accounts</h2>
              <label className="filter-control">
                <span>Filter Role</span>
                <select value={roleFilter} onChange={(e) => setRoleFilter(e.target.value)}>
                  <option value="All">All Roles</option>
                  <option value="customer">Customer</option>
                  <option value="agent">Agent</option>
                  <option value="admin">Admin</option>
                </select>
              </label>
            </div>

            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Name</th>
                    <th>Email</th>
                    <th>Phone</th>
                    <th>Role</th>
                    <th>Assigned Parcels</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredUsers.map((u) => {
                    const assignedCount = parcels.filter(
                      (p) => p.assignedAgentId?._id === u._id
                    ).length;
                    return (
                      <tr key={u._id}>
                        <td><strong>{u.name}</strong></td>
                        <td>{u.email}</td>
                        <td>{u.phone || '—'}</td>
                        <td>
                          <select
                            className="inline-select"
                            value={u.role}
                            disabled={busyId === u._id}
                            onChange={(e) => handleRoleChange(u._id, e.target.value)}
                          >
                            <option value="customer">customer</option>
                            <option value="agent">agent</option>
                            <option value="admin">admin</option>
                          </select>
                        </td>
                        <td>
                          {u.role === 'agent' ? (
                            <span className="agent-chip">{assignedCount} parcel(s)</span>
                          ) : (
                            '—'
                          )}
                        </td>
                        <td>
                          <button
                            type="button"
                            className="btn btn-danger btn-sm"
                            disabled={busyId === u._id || u.email === customer?.email}
                            onClick={() => handleDeleteUser(u)}
                          >
                            Delete
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      ) : (
        <div className="workspace-stack">
          <div className="card">
            <h2>Add New Hub</h2>
            <form onSubmit={handleCreateHub} className="inline-form-grid">
              <label className="form-field">
                <span>Hub Name</span>
                <input
                  type="text"
                  value={newHub.name}
                  onChange={(e) => setNewHub({ ...newHub, name: e.target.value })}
                  placeholder="Surat Diamond Hub"
                  required
                />
              </label>
              <label className="form-field">
                <span>City</span>
                <input
                  type="text"
                  value={newHub.city}
                  onChange={(e) => setNewHub({ ...newHub, city: e.target.value })}
                  placeholder="Surat"
                  required
                />
              </label>
              <label className="form-field">
                <span>6-Digit Pincode</span>
                <input
                  type="text"
                  pattern="\d{6}"
                  value={newHub.pincode}
                  onChange={(e) => setNewHub({ ...newHub, pincode: e.target.value })}
                  placeholder="395001"
                  required
                />
              </label>
              <label className="form-field">
                <span>Status</span>
                <select
                  value={String(newHub.isOperational)}
                  onChange={(e) =>
                    setNewHub({ ...newHub, isOperational: e.target.value === 'true' })
                  }
                >
                  <option value="true">Operational</option>
                  <option value="false">Offline</option>
                </select>
              </label>
              <div className="form-field form-field--submit">
                <button
                  type="submit"
                  className="btn btn-primary"
                  disabled={busyId === 'create-hub'}
                >
                  {busyId === 'create-hub' ? 'Adding…' : '+ Add Hub'}
                </button>
              </div>
            </form>
          </div>

          <div className="card">
            <h2>Courier Hubs</h2>
            <div className="hub-grid">
              {hubs.map((hub) => (
                <div key={hub._id} className="hub-item">
                  <div>
                    <strong>{hub.name}</strong>
                    <div className="muted-inline">
                      {hub.city} · PIN {hub.pincode}
                    </div>
                  </div>
                  <div className="hub-item__actions">
                    <span
                      className={`status-pill ${
                        hub.isOperational ? 'pill-online' : 'pill-offline'
                      }`}
                    >
                      {hub.isOperational ? 'Operational' : 'Offline'}
                    </span>
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      disabled={busyId === hub._id}
                      onClick={() => handleToggleHub(hub._id)}
                    >
                      {hub.isOperational ? 'Set Offline' : 'Set Operational'}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
