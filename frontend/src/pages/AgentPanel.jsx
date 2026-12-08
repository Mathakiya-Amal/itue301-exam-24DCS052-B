import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { apiFetch } from '../utils/api.js';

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

export default function AgentPanel() {
  const { customer, role, token, logout } = useAuth();
  const navigate = useNavigate();

  const [parcels, setParcels] = useState([]);
  const [hubs, setHubs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [feedback, setFeedback] = useState('');
  const [busyId, setBusyId] = useState('');

  useEffect(() => {
    let ignore = false;

    async function loadAgentWorkspace() {
      setLoading(true);
      setError('');

      try {
        const [parcelsRes, hubsRes] = await Promise.all([
          apiFetch('/parcels/assigned', { token }),
          apiFetch('/hubs')
        ]);

        if (parcelsRes.response.status === 401) {
          logout();
          navigate('/', { replace: true });
          return;
        }

        if (!parcelsRes.response.ok) {
          throw new Error(parcelsRes.data.message || 'Failed to load assigned parcels.');
        }

        if (!ignore) {
          setParcels(parcelsRes.data.parcels || []);
          setHubs(hubsRes.data.hubs || []);
        }
      } catch (err) {
        if (!ignore) {
          setError(err.message || 'Unable to load agent workspace.');
        }
      } finally {
        if (!ignore) {
          setLoading(false);
        }
      }
    }

    loadAgentWorkspace();
    return () => {
      ignore = true;
    };
  }, [token, logout, navigate]);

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

      if (response.status === 401) {
        logout();
        navigate('/', { replace: true });
        return;
      }

      if (!response.ok) {
        throw new Error(data.message || 'Could not update parcel status.');
      }

      const updated = data.parcel;
      setParcels((prev) => prev.map((p) => (p._id === updated._id ? updated : p)));
      setFeedback(`Updated ${updated.trackingId} to "${updated.status}".`);
    } catch (err) {
      setError(err.message || 'Failed to update parcel status.');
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

      if (response.status === 401) {
        logout();
        navigate('/', { replace: true });
        return;
      }

      if (!response.ok) {
        throw new Error(data.message || 'Could not update hub status.');
      }

      const updatedHub = data.hub;
      setHubs((prev) => prev.map((h) => (h._id === updatedHub._id ? updatedHub : h)));
      setFeedback(
        `${updatedHub.name} is now ${updatedHub.isOperational ? 'Operational' : 'Offline'} (hub cache invalidated).`
      );
    } catch (err) {
      setError(err.message || 'Failed to update hub status.');
    } finally {
      setBusyId('');
    }
  };

  const activeCount = parcels.filter(
    (p) => p.status !== 'delivered' && p.status !== 'cancelled'
  ).length;
  const deliveredCount = parcels.filter((p) => p.status === 'delivered').length;
  const operationalHubs = hubs.filter((h) => h.isOperational).length;

  return (
    <section className="page-container">
      <div className="page-header">
        <div>
          <div className="section-tag">
            {role === 'admin' ? 'All Dispatch Runs (Admin View)' : 'My Assigned Dispatch Runs'}
          </div>
          <h1>Delivery Agent Panel</h1>
          <p className="muted">
            Signed in as <strong>{customer?.name}</strong> ({customer?.email}).{' '}
            {role === 'agent'
              ? 'Showing only parcels assigned to you so agents never overwrite each other.'
              : 'Admin view: viewing all parcels across agents.'}
          </p>
        </div>
      </div>

      {!loading && (
        <div className="stats-grid stats-grid--4">
          <div className="stat-card">
            <span className="stat-card__label">Assigned Parcels</span>
            <strong className="stat-card__value">{parcels.length}</strong>
          </div>
          <div className="stat-card">
            <span className="stat-card__label">Pending / In Progress</span>
            <strong className="stat-card__value stat-card__value--orange">{activeCount}</strong>
          </div>
          <div className="stat-card">
            <span className="stat-card__label">Delivered</span>
            <strong className="stat-card__value stat-card__value--green">{deliveredCount}</strong>
          </div>
          <div className="stat-card">
            <span className="stat-card__label">Operational Hubs</span>
            <strong className="stat-card__value stat-card__value--blue">
              {operationalHubs} / {hubs.length}
            </strong>
          </div>
        </div>
      )}

      {error && <p className="alert alert-error">{error}</p>}
      {feedback && <p className="alert alert-success">{feedback}</p>}

      {loading ? (
        <div className="card status-message" role="status">
          Loading assigned parcels and hubs…
        </div>
      ) : (
        <div className="workspace-stack">
          <div className="card">
            <div className="card-header-row">
              <div>
                <h2>Parcel Status Updates</h2>
                <p className="muted" style={{ marginBottom: 0 }}>
                  Advance each assigned parcel step-by-step: booked → in-transit → out-for-delivery → delivered.
                </p>
              </div>
            </div>

            {parcels.length === 0 ? (
              <p className="status-message" style={{ padding: '1.5rem 0' }}>
                No parcels are currently assigned to your account.
              </p>
            ) : (
              <div className="parcel-grid" style={{ marginTop: '1.25rem' }}>
                {parcels.map((parcel) => {
                  const nextStatus = NEXT_STATUS[parcel.status];
                  const badgeStyle =
                    STATUS_STYLES[parcel.status] || STATUS_STYLES.cancelled;
                  return (
                    <article key={parcel._id} className="parcel-card">
                      <div className="parcel-card__header">
                        <div>
                          <span className="parcel-card__label">Tracking ID</span>
                          <h3 className="parcel-card__tracking">{parcel.trackingId}</h3>
                        </div>
                        <div className="parcel-card__badges">
                          {parcel.serviceType === 'express' && (
                            <span className="express-tag">EXPRESS</span>
                          )}
                          <span className="status-pill" style={badgeStyle}>
                            {parcel.status}
                          </span>
                        </div>
                      </div>

                      <dl className="parcel-card__details">
                        <div>
                          <dt>Customer</dt>
                          <dd>{parcel.customerId?.name || 'Customer'}</dd>
                        </div>
                        <div>
                          <dt>Destination</dt>
                          <dd>{parcel.destinationCity}</dd>
                        </div>
                        <div>
                          <dt>Origin Hub</dt>
                          <dd>{parcel.originHubId?.name || '—'}</dd>
                        </div>
                        <div>
                          <dt>Weight / Charge</dt>
                          <dd>
                            {parcel.weightKg} kg · ₹{parcel.charge}
                          </dd>
                        </div>
                        <div style={{ gridColumn: '1 / -1' }}>
                          <dt>Assigned Agent</dt>
                          <dd>
                            {parcel.assignedAgentId ? (
                              <span className="agent-chip">
                                {parcel.assignedAgentId.name} ({parcel.assignedAgentId.email})
                              </span>
                            ) : (
                              <span className="muted-inline">Unassigned</span>
                            )}
                          </dd>
                        </div>
                      </dl>

                      <div className="parcel-card__actions">
                        {nextStatus ? (
                          <button
                            type="button"
                            className="btn btn-primary btn-sm"
                            disabled={busyId === parcel._id}
                            onClick={() => handleAdvanceStatus(parcel)}
                          >
                            {busyId === parcel._id
                              ? 'Updating…'
                              : `Advance → ${nextStatus}`}
                          </button>
                        ) : (
                          <span className="muted-inline">No further transitions</span>
                        )}
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </div>

          <div className="card">
            <h2>Hub Operational Controls</h2>
            <p className="muted">
              Toggle hub availability. Updating a hub automatically invalidates the Redis/node-cache hub list.
            </p>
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
                      {busyId === hub._id
                        ? 'Saving…'
                        : hub.isOperational
                          ? 'Set Offline'
                          : 'Set Operational'}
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
