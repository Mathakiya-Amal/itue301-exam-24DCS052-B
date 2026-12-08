import { useState } from 'react';
import ParcelCard from '../components/ParcelCard.jsx';

const INITIAL_PARCELS = [
  {
    _id: 'sample-1',
    trackingId: 'SP1733640101',
    destinationCity: 'Surat',
    weightKg: 2,
    serviceType: 'express',
    status: 'booked',
    charge: 135
  },
  {
    _id: 'sample-2',
    trackingId: 'SP1733640102',
    destinationCity: 'Rajkot',
    weightKg: 4,
    serviceType: 'standard',
    status: 'in-transit',
    charge: 130
  },
  {
    _id: 'sample-3',
    trackingId: 'SP1733640103',
    destinationCity: 'Ahmedabad',
    weightKg: 1.5,
    serviceType: 'standard',
    status: 'delivered',
    charge: 80
  }
];

export default function MyParcelsPage() {
  const [parcels, setParcels] = useState(INITIAL_PARCELS);

  const handleCancel = (trackingId) => {
    setParcels((prev) =>
      prev.map((parcel) =>
        parcel.trackingId === trackingId
          ? { ...parcel, status: 'cancelled' }
          : parcel
      )
    );
  };

  return (
    <section className="page-container">
      <div className="page-header">
        <div>
          <h1>My Parcels</h1>
          <p className="muted">Track your booked parcels and manage pending shipments.</p>
        </div>
      </div>

      <div className="parcel-grid">
        {parcels.map((parcel) => (
          <ParcelCard
            key={parcel.trackingId}
            trackingId={parcel.trackingId}
            destinationCity={parcel.destinationCity}
            weightKg={parcel.weightKg}
            serviceType={parcel.serviceType}
            status={parcel.status}
            charge={parcel.charge}
            onCancel={handleCancel}
          />
        ))}
      </div>
    </section>
  );
}
