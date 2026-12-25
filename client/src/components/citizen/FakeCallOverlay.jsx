import { useEffect, useState } from 'react';
import { useApp } from '../../context/AppContext.jsx';

export default function FakeCallOverlay() {
  const { setFakeCallActive, activeIncident } = useApp();
  const [answered, setAnswered] = useState(false);
  const [seconds, setSeconds] = useState(0);
  const [callerName, setCallerName] = useState('Dad (Abu)');

  useEffect(() => {
    if (!answered) return;
    const t = setInterval(() => setSeconds((s) => s + 1), 1000);
    return () => clearInterval(t);
  }, [answered]);

  const fmt = (s) =>
    `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;

  return (
    <div className="stealth-overlay" role="dialog" aria-label="Incoming Call">
      <div className="fakecall-shell text-center">
        <div className="d-flex justify-content-between align-items-center mb-3">
          <select
            className="form-select form-select-sm w-auto border-0 pkr-surface-alt small"
            aria-label="Caller preset"
            value={callerName}
            onChange={(e) => setCallerName(e.target.value)}
          >
            <option value="Dad (Abu)">Dad (Abu)</option>
            <option value="Ammi (Mom)">Ammi (Mom)</option>
            <option value="Office Supervisor">Office Supervisor</option>
          </select>
          {activeIncident && (
            <span className="stealth-tiny-dot" title="GPS Streaming Active" />
          )}
        </div>

        <div
          className="rounded-circle bg-primary-subtle text-primary mx-auto d-flex align-items-center justify-content-center mb-3"
          style={{ width: 88, height: 88 }}
        >
          <i className="bi bi-person-fill display-4" />
        </div>

        <h2 className="h3 fw-bold mb-1">{callerName}</h2>
        <div className="text-secondary mb-4">
          {answered ? (
            <span className="text-success fw-semibold">
              Connected · {fmt(seconds)}
            </span>
          ) : (
            <span>Mobile · Incoming Call…</span>
          )}
        </div>

        {answered && (
          <div className="pkr-surface-alt border rounded p-2 small text-body-secondary mb-4">
            &ldquo;Haan Abu, bas 2 minute mein gate par pahunch rahi hoon, aap wahin rukein.&rdquo;
          </div>
        )}

        <div className="d-flex justify-content-center gap-4 mt-3">
          {!answered ? (
            <>
              <button
                type="button"
                className="btn btn-danger rounded-circle d-flex align-items-center justify-content-center shadow"
                style={{ width: 64, height: 64 }}
                onClick={() => setFakeCallActive(false)}
                title="Decline & return"
              >
                <i className="bi bi-telephone-x-fill fs-4" />
              </button>
              <button
                type="button"
                className="btn btn-success rounded-circle d-flex align-items-center justify-content-center shadow"
                style={{ width: 64, height: 64 }}
                onClick={() => setAnswered(true)}
                title="Answer call"
              >
                <i className="bi bi-telephone-fill fs-4" />
              </button>
            </>
          ) : (
            <button
              type="button"
              className="btn btn-danger rounded-pill px-4 py-3 fw-bold shadow"
              onClick={() => setFakeCallActive(false)}
            >
              <i className="bi bi-telephone-x-fill me-2" />
              End Call &amp; Return
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
