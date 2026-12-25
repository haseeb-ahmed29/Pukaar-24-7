import { useRef, useState } from 'react';
import { useApp } from '../../context/AppContext.jsx';

const KEYS = ['7', '8', '9', '/', '4', '5', '6', '*', '1', '2', '3', '-', '0', '.', 'C', '+'];

export default function StealthOverlay() {
  const { setStealthActive, activeIncident } = useApp();
  const [display, setDisplay] = useState('0');
  const [expression, setExpression] = useState('');
  const [showExitConfirm, setShowExitConfirm] = useState(false);
  const holdTimerRef = useRef(null);

  const handlePress = (key) => {
    if (key === 'C') {
      setDisplay('0');
      setExpression('');
      return;
    }
    const isOp = ['+', '-', '*', '/'].includes(key);
    if (isOp) {
      setExpression(`${display} ${key} `);
      setDisplay('0');
      return;
    }
    if (key === '.') {
      if (!display.includes('.')) setDisplay(`${display}.`);
      return;
    }
    setDisplay((prev) => (prev === '0' ? key : prev + key));
  };

  const evaluate = () => {
    try {
      const full = `${expression}${display}`.trim();
      if (!/^[0-9+\-*/.\s]+$/.test(full)) return;
      // eslint-disable-next-line no-new-func
      const result = Function(`"use strict"; return (${full});`)();
      if (Number.isFinite(result)) {
        setDisplay(String(Number(result.toFixed(8))));
        setExpression('');
      }
    } catch {
      setDisplay('Error');
    }
  };

  const startHold = () => {
    holdTimerRef.current = setTimeout(() => {
      setShowExitConfirm(true);
    }, 850);
  };

  const endHold = () => {
    if (holdTimerRef.current) {
      clearTimeout(holdTimerRef.current);
      holdTimerRef.current = null;
    }
  };

  return (
    <div className="stealth-overlay" role="dialog" aria-label="Calculator">
      <div className="calc-shell">
        <div className="d-flex justify-content-between align-items-center mb-2">
          <span className="small text-secondary fw-semibold">Calculator</span>
          {activeIncident && (
            <span className="stealth-tiny-dot" title="Active" />
          )}
        </div>

        <div className="border rounded-3 pkr-surface-alt p-3 mb-3 text-end">
          <div className="small text-body-secondary" style={{ minHeight: 18 }}>
            {expression}
          </div>
          <div className="fs-2 fw-bold text-truncate">{display}</div>
        </div>

        <div className="row g-2">
          {KEYS.map((k) => {
            const isOp = ['+', '-', '*', '/'].includes(k);
            const isClear = k === 'C';
            return (
              <div key={k} className="col-3">
                <button
                  type="button"
                  className={`btn w-100 calc-btn btn-3d ${
                    isClear
                      ? 'btn-outline-secondary'
                      : isOp
                      ? 'btn-outline-primary'
                      : 'pkr-surface-alt border'
                  }`}
                  onClick={() => handlePress(k)}
                >
                  {k === '*' ? '×' : k === '/' ? '÷' : k}
                </button>
              </div>
            );
          })}
          <div className="col-12 mt-2">
            <button
              type="button"
              className="btn btn-primary w-100 calc-btn btn-3d"
              onClick={evaluate}
              onMouseDown={startHold}
              onMouseUp={endHold}
              onMouseLeave={endHold}
              onTouchStart={startHold}
              onTouchEnd={endHold}
            >
              =
            </button>
          </div>
        </div>

        <div className="text-center mt-2">
          <small className="text-muted" style={{ fontSize: '0.68rem' }}>
            Standard Mode
          </small>
        </div>

        {showExitConfirm && (
          <div className="pkr-surface-alt border rounded mt-3 mb-0 p-2 text-center">
            <div className="small fw-semibold mb-2">Return to Pukaar 24/7?</div>
            <div className="d-flex gap-2 justify-content-center">
              <button
                type="button"
                className="btn btn-sm btn-primary"
                onClick={() => setStealthActive(false)}
              >
                Return
              </button>
              <button
                type="button"
                className="btn btn-sm btn-outline-secondary"
                onClick={() => setShowExitConfirm(false)}
              >
                Stay Disguised
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
