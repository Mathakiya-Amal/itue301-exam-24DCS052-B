import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import ParcelCard from '../components/ParcelCard.jsx';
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

export default function MyParcelsPage() {
  const { token, logout } = useAuth();
  const navigate = useNavigate();

  const [parcels, setParcels] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [actionError, setActionError] = useState('');

  useEffect(() => {
    let ignore = false;

    async function fetchMyParcels() {
      setLoading(true);
      setError('');

      try {
        const { response, data } = await apiFetch('/parcels/my', { token });

        if (response.status === 401) {
          logout();
          navigate('/', { replace: true });
          return;
        }

        if (!response.ok) {
          throw new Error(data.message || 'Failed to load parcels');
        }

        const list = Array.isArray(data)
          ? data
          : data.parcels || data.data || [];
        if (!ignore) {
          setParcels(list);
        }
      } catch {
        if (!ignore) {
          setError('Unable to load your parcels. Please try again.');
        }
      } finally {
        if (!ignore) {
          setLoading(false);
        }
      }
    }

    fetchMyParcels();
    return () => {
      ignore = true;
    };
  }, [token, logout, navigate]);

  const handleCancel = async (trackingId) => {
    setActionError('');
    const target = parcels.find((p) => p.trackingId === trackingId);
    const parcelId = target?._id || trackingId;

    try {
      const { response, data } = await apiFetch(`/parcels/${parcelId}/cancel`, {
        method: 'PATCH',
        token
      });

      if (response.status === 401) {
        logout();
        navigate('/', { replace: true });
        return;
      }

      if (!response.ok) {
        throw new Error(data.message || 'Could not cancel parcel.');
      }

      const updatedParcel = data.parcel || data.data || data;
      setParcels((prev) =>
        prev.map((parcel) =>
          parcel._id === updatedParcel._id || parcel.trackingId === trackingId
            ? updatedParcel
            : parcel
        )
      );
    } catch (err) {
      setActionError(err.message || 'Could not cancel parcel.');
    }
  };

  // Derive the filtered list at render time; keep full array in state
  const filteredParcels =
    statusFilter === 'All'
      ? parcels
      : parcels.filter((parcel) => parcel.status === statusFilter);

  const bookedCount = parcels.filter((p) => p.status === 'booked').length;
  const activeCount = parcels.filter(
    (p) => p.status === 'in-transit' || p.status === 'out-for-delivery'
  ).length;
  const deliveredCount = parcels.filter((p) => p.status === 'delivered').length;

  return (
    <section className="page-container">
      <div className="page-header">
        <div>
          <div className="section-tag">Customer Shipments</div>
          <h1>My Parcels</h1>
          <p className="muted">Track your booked parcels, assigned delivery agents, and shipment progress.</p>
        </div>

        <div className="header-actions">
          <label className="filter-control">
            <span>Filter by Status</span>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              aria-label="Filter parcels by status"
            >
              {STATUS_OPTIONS.map((status) => (
                <option key={status} value={status}>
                  {status}
                </option>
              ))}
            </select>
          </label>
          <Link to="/book" className="btn btn-primary">
            + Book Parcel
          </Link>
        </div>
      </div>

      {!loading && !error && (
        <div className="stats-grid stats-grid--4">
          <div className="stat-card">
            <span className="stat-card__label">Total Parcels</span>
            <strong className="stat-card__value">{parcels.length}</strong>
          </div>
          <div className="stat-card">
            <span className="stat-card__label">Booked</span>
            <strong className="stat-card__value stat-card__value--blue">{bookedCount}</strong>
          </div>
          <div className="stat-card">
            <span className="stat-card__label">In Transit / OFD</span>
            <strong className="stat-card__value stat-card__value--orange">{activeCount}</strong>
          </div>
          <div className="stat-card">
            <span className="stat-card__label">Delivered</span>
            <strong className="stat-card__value stat-card__value--green">{deliveredCount}</strong>
          </div>
        </div>
      )}

      {actionError && <p className="alert alert-error">{actionError}</p>}

      {loading ? (
        <div className="card status-message" role="status">
          Loading your parcels…
        </div>
      ) : error ? (
        <div className="alert alert-error">{error}</div>
      ) : filteredParcels.length === 0 ? (
        <div className="card status-message">
          {parcels.length === 0
            ? 'You have not booked any parcels yet.'
            : `No parcels found with status "${statusFilter}".`}
        </div>
      ) : (
        <div className="parcel-grid">
          {filteredParcels.map((parcel) => (
            <ParcelCard
              key={parcel._id || parcel.trackingId}
              trackingId={parcel.trackingId}
              destinationCity={parcel.destinationCity}
              weightKg={parcel.weightKg}
              serviceType={parcel.serviceType}
              status={parcel.status}
              charge={parcel.charge}
              originHub={
                parcel.originHubId?.name
                  ? `${parcel.originHubId.name} (${parcel.originHubId.city})`
                  : undefined
              }
              assignedAgent={parcel.assignedAgentId?.name || null}
              onCancel={handleCancel}
            />
          ))}
        </div>
      )}
    </section>
  );
}
