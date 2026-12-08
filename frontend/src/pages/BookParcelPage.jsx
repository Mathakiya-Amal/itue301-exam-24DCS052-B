import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { apiFetch } from '../utils/api.js';
import { calculateParcelCharge } from '../utils/charge.js';

export default function BookParcelPage() {
  const { token, logout } = useAuth();
  const navigate = useNavigate();

  const [hubs, setHubs] = useState([]);
  const [hubsLoading, setHubsLoading] = useState(true);
  const [originHubId, setOriginHubId] = useState('');
  const [destinationCity, setDestinationCity] = useState('');
  const [weightKg, setWeightKg] = useState('1');
  const [serviceType, setServiceType] = useState('standard');

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [bookedParcel, setBookedParcel] = useState(null);

  // Derived directly during render from weightKg and serviceType (not stored in state)
  const estimatedCharge = calculateParcelCharge(weightKg, serviceType);

  useEffect(() => {
    let ignore = false;

    async function fetchHubs() {
      setHubsLoading(true);
      try {
        const { response, data } = await apiFetch('/hubs');
        if (!response.ok) {
          throw new Error(data.message || 'Failed to load hubs.');
        }
        const hubList = Array.isArray(data) ? data : data.hubs || data.data || [];
        if (!ignore) {
          setHubs(hubList);
          const firstOperational = hubList.find((h) => h.isOperational) || hubList[0];
          if (firstOperational) {
            setOriginHubId(firstOperational._id);
          }
        }
      } catch (err) {
        if (!ignore) {
          setError(err.message || 'Unable to load hubs from the server.');
        }
      } finally {
        if (!ignore) {
          setHubsLoading(false);
        }
      }
    }

    fetchHubs();
    return () => {
      ignore = true;
    };
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setBookedParcel(null);
    setSubmitting(true);

    try {
      const { response, data } = await apiFetch('/parcels', {
        method: 'POST',
        token,
        body: {
          originHubId,
          destinationCity: destinationCity.trim(),
          weightKg: Number(weightKg),
          serviceType
        }
      });

      if (response.status === 401) {
        logout();
        navigate('/', { replace: true });
        return;
      }

      if (!response.ok) {
        throw new Error(data.message || 'Failed to book parcel.');
      }

      const parcel = data.parcel || data.data || data;
      setBookedParcel(parcel);
      setDestinationCity('');
    } catch (err) {
      setError(err.message || 'Unable to book parcel. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section className="page-container">
      <div className="card form-card">
        <div className="section-tag">New Shipment</div>
        <h1>Book a Parcel</h1>
        <p className="muted">
          Choose an operational hub, destination, and service tier. Rate updates live as you type.
        </p>

        {error && <p className="alert alert-error">{error}</p>}
        {bookedParcel && (
          <div className="alert alert-success">
            <div>
              Parcel booked successfully! Tracking ID:{' '}
              <strong>{bookedParcel.trackingId}</strong> — Charge:{' '}
              <strong>₹{bookedParcel.charge}</strong>
              {bookedParcel.assignedAgentId?.name && (
                <span> · Assigned Agent: <strong>{bookedParcel.assignedAgentId.name}</strong></span>
              )}
            </div>
            <div style={{ marginTop: '0.5rem' }}>
              <Link to="/my-parcels" className="btn-link">
                View in My Parcels →
              </Link>
            </div>
          </div>
        )}

        <form onSubmit={handleSubmit} className="form-stack">
          <label className="form-field">
            <span>Origin Hub</span>
            <select
              value={originHubId}
              onChange={(e) => setOriginHubId(e.target.value)}
              disabled={hubsLoading || hubs.length === 0}
              required
            >
              {hubsLoading ? (
                <option value="">Loading hubs…</option>
              ) : hubs.length === 0 ? (
                <option value="">No hubs available</option>
              ) : (
                hubs.map((hub) => (
                  <option key={hub._id} value={hub._id}>
                    {hub.name} ({hub.city})
                    {!hub.isOperational ? ' — Non-operational' : ''}
                  </option>
                ))
              )}
            </select>
          </label>

          <label className="form-field">
            <span>Destination City</span>
            <input
              type="text"
              value={destinationCity}
              onChange={(e) => setDestinationCity(e.target.value)}
              placeholder="e.g. Surat"
              required
            />
          </label>

          <div className="form-row-2">
            <label className="form-field">
              <span>Weight (kg)</span>
              <input
                type="number"
                min="0.1"
                max="30"
                step="0.1"
                value={weightKg}
                onChange={(e) => setWeightKg(e.target.value)}
                required
              />
            </label>

            <label className="form-field">
              <span>Service Type</span>
              <select
                value={serviceType}
                onChange={(e) => setServiceType(e.target.value)}
              >
                <option value="standard">Standard (₹50 + ₹20/kg)</option>
                <option value="express">Express (1.5× Standard)</option>
              </select>
            </label>
          </div>

          <div className="estimate-banner">
            <div>
              <span>Estimated charge: <strong>₹{estimatedCharge}</strong></span>
              <div className="estimate-sub">
                Formula: (₹50 base + ₹20 × {Number(weightKg) || 0} kg)
                {serviceType === 'express' ? ' × 1.5 Express' : ' Standard'}
              </div>
            </div>
          </div>

          <button
            type="submit"
            className="btn btn-primary btn-block"
            disabled={submitting || hubsLoading || !originHubId}
          >
            {submitting ? 'Booking parcel…' : 'Confirm Booking'}
          </button>
        </form>
      </div>
    </section>
  );
}
