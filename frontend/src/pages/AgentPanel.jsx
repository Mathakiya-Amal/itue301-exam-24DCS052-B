export default function AgentPanel() {
  return (
    <section className="page-container">
      <div className="card">
        <h1>Delivery Agent Panel</h1>
        <p className="muted">
          Status Update Workspace — agents can advance parcels through
          booked → in-transit → out-for-delivery → delivered and manage hub availability.
        </p>

        <div className="placeholder-box">
          <h2>Parcel Status Updates</h2>
          <p>
            Placeholder for agent status progression controls and hub operational toggles.
          </p>
        </div>
      </div>
    </section>
  );
}
