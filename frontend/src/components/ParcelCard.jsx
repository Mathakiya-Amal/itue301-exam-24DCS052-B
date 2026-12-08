const STATUS_STYLES = {
  booked: { backgroundColor: '#dbeafe', color: '#1d4ed8', borderColor: '#93c5fd' },
  'in-transit': { backgroundColor: '#ffedd5', color: '#c2410c', borderColor: '#fdba74' },
  'out-for-delivery': { backgroundColor: '#f3e8ff', color: '#7e22ce', borderColor: '#d8b4fe' },
  delivered: { backgroundColor: '#dcfce7', color: '#15803d', borderColor: '#86efac' },
  cancelled: { backgroundColor: '#f3f4f6', color: '#4b5563', borderColor: '#d1d5db' }
};

export default function ParcelCard({
  trackingId,
  destinationCity,
  weightKg,
  serviceType,
  status,
  charge,
  onCancel,
  originHub,
  assignedAgent
}) {
  const badgeStyle = STATUS_STYLES[status] || STATUS_STYLES.cancelled;

  return (
    <article className="parcel-card">
      <div className="parcel-card__header">
        <div>
          <span className="parcel-card__label">Tracking ID</span>
          <h3 className="parcel-card__tracking">{trackingId}</h3>
        </div>
        <div className="parcel-card__badges">
          {serviceType === 'express' && (
            <span className="express-tag">EXPRESS</span>
          )}
          <span className="status-pill" style={badgeStyle}>
            {status}
          </span>
        </div>
      </div>

      <dl className="parcel-card__details">
        <div>
          <dt>Destination City</dt>
          <dd>{destinationCity}</dd>
        </div>
        <div>
          <dt>Weight</dt>
          <dd>{weightKg} kg</dd>
        </div>
        <div>
          <dt>Service Type</dt>
          <dd className="capitalize">{serviceType}</dd>
        </div>
        <div>
          <dt>Charge</dt>
          <dd className="price-text">₹{charge}</dd>
        </div>
        {originHub && (
          <div>
            <dt>Origin Hub</dt>
            <dd>{originHub}</dd>
          </div>
        )}
        {assignedAgent !== undefined && (
          <div>
            <dt>Assigned Agent</dt>
            <dd>
              {assignedAgent ? (
                <span className="agent-chip">{assignedAgent}</span>
              ) : (
                <span className="muted-inline">Unassigned</span>
              )}
            </dd>
          </div>
        )}
      </dl>

      {status === 'booked' && typeof onCancel === 'function' && (
        <div className="parcel-card__actions">
          <button
            type="button"
            className="btn btn-danger btn-sm"
            onClick={() => onCancel(trackingId)}
          >
            Cancel Parcel
          </button>
        </div>
      )}
    </article>
  );
}
