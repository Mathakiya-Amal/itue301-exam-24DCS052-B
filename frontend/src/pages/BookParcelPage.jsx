import { useState } from 'react';
import { calculateParcelCharge } from '../utils/charge.js';

const DEFAULT_HUBS = [
  { _id: 'hub-anand', name: 'Anand Central Hub', city: 'Anand', isOperational: true },
  { _id: 'hub-ahmedabad', name: 'Ahmedabad West Hub', city: 'Ahmedabad', isOperational: true },
  { _id: 'hub-vadodara', name: 'Vadodara South Hub', city: 'Vadodara', isOperational: false }
];

export default function BookParcelPage() {
  const [originHubId, setOriginHubId] = useState(DEFAULT_HUBS[0]._id);
  const [destinationCity, setDestinationCity] = useState('');
  const [weightKg, setWeightKg] = useState('1');
  const [serviceType, setServiceType] = useState('standard');
  const [confirmation, setConfirmation] = useState('');

  // Derived directly during render from weightKg and serviceType (not stored in state)
  const estimatedCharge = calculateParcelCharge(weightKg, serviceType);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!destinationCity.trim()) return;

    const previewTrackingId = `SP${Date.now().toString().slice(-6)}`;
    setConfirmation(
      `Parcel booked for ${destinationCity.trim()} (Tracking ID: ${previewTrackingId}, Charge: ₹${estimatedCharge})`
    );
    setDestinationCity('');
  };

  return (
    <section className="page-container">
      <div className="card form-card">
        <h1>Book a Parcel</h1>
        <p className="muted">
          Enter shipment details below to calculate your rate and create a booking.
        </p>

        {confirmation && <p className="alert alert-success">{confirmation}</p>}

        <form onSubmit={handleSubmit} className="form-stack">
          <label className="form-field">
            <span>Origin Hub</span>
            <select
              value={originHubId}
              onChange={(e) => setOriginHubId(e.target.value)}
              required
            >
              {DEFAULT_HUBS.map((hub) => (
                <option key={hub._id} value={hub._id} disabled={!hub.isOperational}>
                  {hub.name} ({hub.city}){!hub.isOperational ? ' — Offline' : ''}
                </option>
              ))}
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

          <div className="estimate-banner">
            Estimated charge: <strong>₹{estimatedCharge}</strong>
          </div>

          <button type="submit" className="btn btn-primary">
            Confirm Booking
          </button>
        </form>
      </div>
    </section>
  );
}
