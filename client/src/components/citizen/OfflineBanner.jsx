import { useOffline } from '../../context/OfflineContext.jsx';

export default function OfflineBanner() {
  const { isOnline, simulatedOffline, pendingCount, syncing, syncNow } = useOffline();

  if (isOnline && pendingCount === 0) return null;

  return (
    <div
      className={`alert ${
        !isOnline ? 'alert-warning' : 'alert-primary'
      } d-flex flex-wrap align-items-center justify-content-between gap-2 py-2 px-3 mb-3 border`}
      role="alert"
    >
      <div className="d-flex align-items-center gap-2">
        <i className={`bi ${!isOnline ? 'bi-wifi-off' : 'bi-cloud-arrow-up-fill'} fs-5`} />
        <div>
          <strong>
            {!isOnline
              ? simulatedOffline
                ? 'Simulated Offline Mode Active'
                : 'You are Offline'
              : 'Connection Restored'}
          </strong>
          <span className="ms-2 small">
            {pendingCount > 0
              ? `${pendingCount} alert(s) queued locally — will auto-sync with deduplication.`
              : 'New SOS alerts will queue locally and generate a compact offline SMS payload.'}
          </span>
        </div>
      </div>
      {isOnline && pendingCount > 0 && (
        <button
          type="button"
          className="btn btn-sm btn-primary"
          onClick={syncNow}
          disabled={syncing}
        >
          {syncing ? 'Syncing...' : `Sync Now (${pendingCount})`}
        </button>
      )}
    </div>
  );
}
