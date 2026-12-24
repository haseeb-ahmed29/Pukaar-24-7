import { useState } from 'react';
import { GUIDANCE_PLAYBOOKS } from '../../data/guidancePlaybooks.js';

export default function GuidancePanel({ category = 'medical' }) {
  const playbook = GUIDANCE_PLAYBOOKS[category] || GUIDANCE_PLAYBOOKS.medical;
  const [checked, setChecked] = useState({});

  const toggle = (idx) => {
    setChecked((prev) => ({ ...prev, [idx]: !prev[idx] }));
  };

  return (
    <div className="card border shadow-sm h-100">
      <div className="card-header bg-white border-bottom py-3">
        <div className="d-flex align-items-center justify-content-between">
          <div>
            <h2 className="h5 mb-0 fw-bold text-dark">
              <i className="bi bi-check2-square text-primary me-2" />
              {playbook.title}
            </h2>
            <small className="text-secondary">{playbook.subtitle}</small>
          </div>
          <span className="badge bg-success-subtle text-success border border-success-subtle">
            Works Offline
          </span>
        </div>
      </div>
      <div className="card-body">
        <div className="list-group list-group-flush">
          {playbook.steps.map((step, idx) => {
            const isDone = Boolean(checked[idx]);
            return (
              <label
                key={idx}
                className={`list-group-item d-flex align-items-start gap-3 px-2 py-3 rounded ${
                  isDone ? 'bg-success-subtle text-decoration-line-through text-secondary' : ''
                }`}
                style={{ cursor: 'pointer' }}
              >
                <input
                  type="checkbox"
                  className="form-check-input mt-1 flex-shrink-0"
                  style={{ width: 20, height: 20 }}
                  checked={isDone}
                  onChange={() => toggle(idx)}
                />
                <div>
                  <span className="fw-semibold me-1">{idx + 1}.</span>
                  {step}
                </div>
              </label>
            );
          })}
        </div>
      </div>
    </div>
  );
}
