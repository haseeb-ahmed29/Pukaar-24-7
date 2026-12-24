import { useState } from 'react';
import { apiFetch } from '../services/api.js';
import { useApp } from '../context/AppContext.jsx';
import { unlockAudioContext } from '../services/soundAlert.js';

const BLOOD_GROUPS = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-', 'Unknown'];

export default function AuthPortalPage() {
  const { portal, navigatePortal, setSession, showToast } = useApp();
  const isAdmin = portal === 'admin';

  const [mode, setMode] = useState('login'); // 'login' | 'register'
  const [form, setForm] = useState({
    fullName: '',
    phone: '',
    email: '',
    password: '',
    bloodGroup: 'O+',
    callSign: 'UNIT-09',
  });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setBusy(true);
    unlockAudioContext();

    try {
      const endpoint = isAdmin
        ? mode === 'login'
          ? '/auth/admin/login'
          : '/auth/admin/register'
        : mode === 'login'
        ? '/auth/citizen/login'
        : '/auth/citizen/register';

      const payload =
        mode === 'login'
          ? { email: form.email, password: form.password }
          : isAdmin
          ? {
              fullName: form.fullName,
              phone: form.phone,
              email: form.email,
              password: form.password,
              callSign: form.callSign,
            }
          : {
              fullName: form.fullName,
              phone: form.phone,
              email: form.email,
              password: form.password,
              bloodGroup: form.bloodGroup,
            };

      const res = await apiFetch(endpoint, {
        method: 'POST',
        portal,
        body: JSON.stringify(payload),
      });
      setSession(res.token, res.user);
      showToast(
        isAdmin
          ? `Signed in to Responder Command (${res.user.callSign || res.user.fullName})`
          : `Welcome back, ${res.user.fullName}`,
        'success'
      );
    } catch (err) {
      setError(err.message || 'Authentication failed.');
    } finally {
      setBusy(false);
    }
  };

  const fillDemoCredentials = () => {
    setMode('login');
    setError('');
    if (isAdmin) {
      setForm((f) => ({
        ...f,
        email: 'admin@pukaar247.pk',
        password: 'PukaarAdmin@2026',
      }));
    } else {
      setForm((f) => ({
        ...f,
        email: 'ayesha@pukaar247.pk',
        password: 'Citizen@123',
      }));
    }
  };

  return (
    <div className="min-vh-100 bg-light d-flex flex-column justify-content-center py-4 px-3">
      <div className="container" style={{ maxWidth: 460 }}>
        {/* Portal Selector Header */}
        <div className="text-center mb-3">
          <div
            className={`rounded-3 d-inline-flex align-items-center justify-content-center text-white mb-2 ${
              isAdmin ? 'bg-danger' : 'bg-primary'
            }`}
            style={{ width: 52, height: 52 }}
          >
            <i className={`bi ${isAdmin ? 'bi-headset' : 'bi-shield-check'} fs-3`} />
          </div>
          <h1 className="h3 fw-bold mb-0 text-dark">Pukaar 24/7</h1>
          <div className="small text-secondary">
            by Mehfooz · {isAdmin ? 'Admin & Responder Command Portal' : 'Citizen Safety Portal'}
          </div>
        </div>

        {/* Distinct Panel Switcher */}
        <div className="btn-group w-100 mb-3 shadow-sm" role="group">
          <button
            type="button"
            className={`btn fw-semibold ${!isAdmin ? 'btn-primary' : 'btn-white border bg-white text-dark'}`}
            onClick={() => navigatePortal('citizen')}
          >
            <i className="bi bi-person-fill me-1" />
            Citizen Portal (/citizen)
          </button>
          <button
            type="button"
            className={`btn fw-semibold ${isAdmin ? 'btn-danger' : 'btn-white border bg-white text-dark'}`}
            onClick={() => navigatePortal('admin')}
          >
            <i className="bi bi-headset me-1" />
            Responder / Admin (/admin)
          </button>
        </div>

        <div className="card border shadow-sm pkr-animate-in">
          <div className="card-header bg-white border-bottom py-3 d-flex justify-content-between align-items-center">
            <ul className="nav nav-pills card-header-pills gap-2">
              <li className="nav-item">
                <button
                  type="button"
                  className={`nav-link py-1 px-3 ${mode === 'login' ? 'active' : ''}`}
                  onClick={() => {
                    setMode('login');
                    setError('');
                  }}
                >
                  Sign In
                </button>
              </li>
              <li className="nav-item">
                <button
                  type="button"
                  className={`nav-link py-1 px-3 ${mode === 'register' ? 'active' : ''}`}
                  onClick={() => {
                    setMode('register');
                    setError('');
                  }}
                >
                  Register
                </button>
              </li>
            </ul>
            <button
              type="button"
              className="btn btn-sm btn-outline-secondary"
              onClick={fillDemoCredentials}
              title="Auto-fill seeded demo credentials"
            >
              Demo Fill
            </button>
          </div>

          <form onSubmit={handleSubmit} className="card-body p-4">
            {error && (
              <div className="alert alert-danger py-2 small" role="alert">
                {error}
              </div>
            )}

            {mode === 'register' && (
              <>
                <div className="mb-3">
                  <label className="form-label small fw-semibold">Full Name *</label>
                  <input
                    type="text"
                    className="form-control"
                    required
                    placeholder={isAdmin ? 'Officer Bilal Khan' : 'Ayesha Siddiqui'}
                    value={form.fullName}
                    onChange={(e) => setForm({ ...form, fullName: e.target.value })}
                  />
                </div>
                <div className="row g-2 mb-3">
                  <div className="col-sm-6">
                    <label className="form-label small fw-semibold">Phone *</label>
                    <input
                      type="text"
                      className="form-control"
                      required
                      placeholder="+92 300 1234567"
                      value={form.phone}
                      onChange={(e) => setForm({ ...form, phone: e.target.value })}
                    />
                  </div>
                  {isAdmin ? (
                    <div className="col-sm-6">
                      <label className="form-label small fw-semibold">Call Sign / Unit *</label>
                      <input
                        type="text"
                        className="form-control"
                        required
                        placeholder="CMD-02"
                        value={form.callSign}
                        onChange={(e) => setForm({ ...form, callSign: e.target.value })}
                      />
                    </div>
                  ) : (
                    <div className="col-sm-6">
                      <label className="form-label small fw-semibold">Blood Group</label>
                      <select
                        className="form-select"
                        value={form.bloodGroup}
                        onChange={(e) => setForm({ ...form, bloodGroup: e.target.value })}
                      >
                        {BLOOD_GROUPS.map((bg) => (
                          <option key={bg} value={bg}>
                            {bg}
                          </option>
                        ))}
                      </select>
                    </div>
                  )}
                </div>
              </>
            )}

            <div className="mb-3">
              <label className="form-label small fw-semibold">Email Address *</label>
              <input
                type="email"
                className="form-control"
                required
                placeholder={isAdmin ? 'admin@pukaar247.pk' : 'ayesha@pukaar247.pk'}
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
              />
            </div>

            <div className="mb-4">
              <label className="form-label small fw-semibold">Password *</label>
              <input
                type="password"
                className="form-control"
                required
                minLength={6}
                placeholder="Minimum 6 characters"
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
              />
            </div>

            <button
              type="submit"
              className={`btn w-100 py-2 fw-bold ${isAdmin ? 'btn-danger' : 'btn-primary'}`}
              disabled={busy}
            >
              {busy ? (
                <>
                  <span className="spinner-border spinner-border-sm me-2" />
                  Authenticating…
                </>
              ) : mode === 'login' ? (
                isAdmin ? (
                  'Sign In to Command Center'
                ) : (
                  'Sign In to Citizen Portal'
                )
              ) : isAdmin ? (
                'Register Responder Account'
              ) : (
                'Create Citizen Account'
              )}
            </button>
          </form>
        </div>

        <div className="text-center small text-secondary mt-3">
          {isAdmin ? (
            <span>
              Default Admin: <code>admin@pukaar247.pk</code> / <code>PukaarAdmin@2026</code>
            </span>
          ) : (
            <span>
              Demo Citizen: <code>ayesha@pukaar247.pk</code> / <code>Citizen@123</code>
            </span>
          )}
        </div>
      </div>
    </div>
  );
}
