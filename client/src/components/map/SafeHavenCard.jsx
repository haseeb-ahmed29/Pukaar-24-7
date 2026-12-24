export default function SafeHavenCard({ haven, distanceKm }) {
  const [lng, lat] = haven.location?.coordinates || [67.0011, 24.8607];
  const dirUrl = `https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}`;

  return (
    <div className="border rounded-3 bg-white p-3 mb-2">
      <div className="d-flex justify-content-between align-items-start gap-2">
        <div>
          <span className="badge bg-primary mb-1">
            {(haven.category || 'haven').replace('_', ' ').toUpperCase()}
          </span>
          {haven.is24x7 && <span className="badge bg-success ms-1 mb-1">24/7</span>}
          <div className="fw-bold text-dark">{haven.name}</div>
          <div className="small text-secondary">{haven.address}</div>
        </div>
        {distanceKm !== undefined && (
          <span className="badge bg-light text-dark border flex-shrink-0">
            {distanceKm.toFixed(1)} km
          </span>
        )}
      </div>
      <div className="d-flex gap-2 mt-2 flex-wrap">
        {haven.phone && (
          <a href={`tel:${haven.phone}`} className="btn btn-sm btn-outline-primary">
            <i className="bi bi-telephone-fill me-1" />
            {haven.phone}
          </a>
        )}
        <a
          href={dirUrl}
          target="_blank"
          rel="noreferrer"
          className="btn btn-sm btn-primary"
        >
          <i className="bi bi-sign-turn-right-fill me-1" />
          Directions
        </a>
      </div>
    </div>
  );
}
