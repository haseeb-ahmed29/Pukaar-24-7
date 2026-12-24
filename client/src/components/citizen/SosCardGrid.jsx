import { CATEGORY_META } from '../../data/guidancePlaybooks.js';

const CARD_ORDER = ['medical', 'security', 'fire', 'road_accident'];

export default function SosCardGrid({ onTrigger, triggeringCategory, disabled }) {
  return (
    <div className="row g-3">
      {CARD_ORDER.map((key) => {
        const meta = CATEGORY_META[key];
        const isBusy = triggeringCategory === key;
        return (
          <div key={key} className="col-12 col-sm-6">
            <button
              type="button"
              className="sos-card-btn w-100 p-3 p-md-4 d-flex flex-column justify-content-between"
              onClick={() => onTrigger(key)}
              disabled={disabled || Boolean(triggeringCategory)}
            >
              <div className="d-flex align-items-start justify-content-between w-100">
                <span
                  className="rounded-3 bg-danger-subtle text-danger d-inline-flex align-items-center justify-content-center"
                  style={{ width: 52, height: 52 }}
                >
                  <i className={`bi ${meta.icon} fs-3`} />
                </span>
                <span className="badge bg-danger text-white">
                  {isBusy ? 'SENDING...' : '1-TAP SOS'}
                </span>
              </div>
              <div className="mt-3">
                <div className="fs-5 fw-bold text-dark">{meta.label}</div>
                <div className="small text-secondary mt-1">{meta.description}</div>
              </div>
            </button>
          </div>
        );
      })}
    </div>
  );
}
