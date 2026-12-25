import { useEffect, useState } from 'react';
import { useApp } from '../context/AppContext.jsx';
import { useGeo } from '../context/GeoContext.jsx';
import { useOffline } from '../context/OfflineContext.jsx';
import { apiFetch } from '../services/api.js';
import { buildCompactSmsPayload } from '../services/offlineQueue.js';
import OfflineBanner from '../components/citizen/OfflineBanner.jsx';

const BLOOD_GROUPS = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-', 'Unknown'];

export default function IceCardPage() {
  const { profile, setProfile, activeIncident, showToast } = useApp();
  const { coords } = useGeo();
  const { queue, pendingCount, isOnline, syncNow, syncing } = useOffline();

  const [form, setForm] = useState({
    fullName: '',
    phone: '',
    bloodGroup: 'O+',
    allergies: '',
    medicalConditions: '',
    medications: '',
    homeAddress: '',
    emergencyName: '',
    emergencyRelation: 'Father',
    emergencyPhone: '',
  });
  const [saving, setSaving] = useState(false);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [smsCategory, setSmsCategory] = useState('medical');

  useEffect(() => {
    if (!profile) return;
    const primary = profile.emergencyContacts?.[0] || {};
    setForm({
      fullName: profile.fullName || '',
      phone: profile.phone || '',
      bloodGroup: profile.bloodGroup || 'O+',
      allergies: (profile.allergies || []).join(', '),
      medicalConditions: (profile.medicalConditions || []).join(', '),
      medications: (profile.medications || []).join(', '),
      homeAddress: profile.homeAddress || '',
      emergencyName: primary.name || '',
      emergencyRelation: primary.relation || 'Family',
      emergencyPhone: primary.phone || '',
    });
  }, [profile]);

  const smsText = buildCompactSmsPayload({
    category: activeIncident?.category || smsCategory,
    lat: activeIncident?.location?.coordinates?.[1] ?? coords.lat,
    lng: activeIncident?.location?.coordinates?.[0] ?? coords.lng,
    bloodGroup: form.bloodGroup,
  });

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const splitList = (s) =>
        s
          .split(',')
          .map((x) => x.trim())
          .filter(Boolean);

      const updates = {
        fullName: form.fullName,
        phone: form.phone,
        bloodGroup: form.bloodGroup,
        allergies: splitList(form.allergies),
        medicalConditions: splitList(form.medicalConditions),
        medications: splitList(form.medications),
        homeAddress: form.homeAddress,
        emergencyContacts: form.emergencyPhone
          ? [
              {
                name: form.emergencyName || 'Emergency Contact',
                relation: form.emergencyRelation || 'Family',
                phone: form.emergencyPhone,
                isPrimary: true,
              },
            ]
          : [],
      };
      const res = await apiFetch(`/profile/${profile?._id || 'me'}`, {
        method: 'PUT',
        portal: 'citizen',
        body: JSON.stringify(updates),
      });
      setProfile(res.profile);
      localStorage.setItem('pukaar247_ice_cache', JSON.stringify(res.profile));
      showToast('ICE Medical Card saved & synced.', 'success');
    } catch (err) {
      showToast(err.message, 'danger');
    } finally {
      setSaving(false);
    }
  };

  const handleAvatarUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingAvatar(true);
    try {
      const fd = new FormData();
      fd.append('image', file);
      const res = await apiFetch(`/profile/${profile?._id || 'me'}/avatar`, {
        method: 'POST',
        portal: 'citizen',
        body: fd,
      });
      setProfile(res.profile);
      showToast('Profile avatar uploaded via Cloudinary.', 'success');
    } catch (err) {
      showToast(err.message || 'Avatar upload failed.', 'warning');
    } finally {
      setUploadingAvatar(false);
    }
  };

  const copySms = async () => {
    try {
      await navigator.clipboard.writeText(smsText);
      showToast('Offline SMS payload copied!', 'success');
    } catch {
      showToast('Please select and copy manually.', 'warning');
    }
  };

  return (
    <div className="container-fluid px-0" style={{ maxWidth: 1120 }}>
      <OfflineBanner />

      <div className="mb-3">
        <h1 className="h4 fw-bold mb-0">Digital Medical / ICE Card &amp; Offline SOS</h1>
        <small className="text-secondary">
          Automatically attached to every SOS alert so paramedics see critical info immediately.
        </small>
      </div>

      <div className="row g-3">
        {/* Editable ICE Card */}
        <div className="col-12 col-lg-7">
          <div className="card border shadow-sm">
            <div className="card-header bg-danger text-white py-3 d-flex align-items-center gap-3">
              {profile?.imageUrl ? (
                <img
                  src={profile.imageUrl}
                  alt={profile.fullName}
                  className="rounded-circle border border-2 border-white"
                  style={{ width: 58, height: 58, objectFit: 'cover' }}
                />
              ) : (
                <div
                  className="rounded-circle bg-white text-danger fw-bold d-flex align-items-center justify-content-center fs-4"
                  style={{ width: 58, height: 58 }}
                >
                  {(form.fullName || 'A').slice(0, 1).toUpperCase()}
                </div>
              )}
              <div className="flex-grow-1">
                <div className="small text-uppercase opacity-75">In Case of Emergency (ICE)</div>
                <div className="fs-5 fw-bold">{form.fullName || 'Citizen'}</div>
              </div>
              <span className="badge bg-white text-danger fs-5 px-3 py-2">{form.bloodGroup}</span>
            </div>

            <form onSubmit={handleSave} className="card-body">
              <div className="mb-3">
                <label className="form-label small fw-semibold">Upload Avatar (Cloudinary, JPG/PNG)</label>
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  className="form-control form-control-sm"
                  onChange={handleAvatarUpload}
                  disabled={uploadingAvatar}
                />
                {uploadingAvatar && <small className="text-primary">Uploading avatar…</small>}
              </div>

              <div className="row g-2 mb-2">
                <div className="col-sm-6">
                  <label className="form-label small fw-semibold">Full Name</label>
                  <input
                    className="form-control"
                    value={form.fullName}
                    onChange={(e) => setForm({ ...form, fullName: e.target.value })}
                    required
                  />
                </div>
                <div className="col-sm-6">
                  <label className="form-label small fw-semibold">Phone</label>
                  <input
                    className="form-control"
                    value={form.phone}
                    onChange={(e) => setForm({ ...form, phone: e.target.value })}
                    required
                  />
                </div>
              </div>

              <div className="row g-2 mb-2">
                <div className="col-sm-4">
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
                <div className="col-sm-8">
                  <label className="form-label small fw-semibold">Allergies (comma-separated)</label>
                  <input
                    className="form-control"
                    value={form.allergies}
                    onChange={(e) => setForm({ ...form, allergies: e.target.value })}
                    placeholder="e.g., Penicillin, Peanuts"
                  />
                </div>
              </div>

              <div className="row g-2 mb-2">
                <div className="col-sm-6">
                  <label className="form-label small fw-semibold">Medical Conditions</label>
                  <input
                    className="form-control"
                    value={form.medicalConditions}
                    onChange={(e) => setForm({ ...form, medicalConditions: e.target.value })}
                  />
                </div>
                <div className="col-sm-6">
                  <label className="form-label small fw-semibold">Medications</label>
                  <input
                    className="form-control"
                    value={form.medications}
                    onChange={(e) => setForm({ ...form, medications: e.target.value })}
                  />
                </div>
              </div>

              <hr />
              <div className="small fw-bold text-dark mb-2">Primary Emergency Contact</div>
              <div className="row g-2 mb-3">
                <div className="col-sm-4">
                  <input
                    className="form-control"
                    placeholder="Name"
                    value={form.emergencyName}
                    onChange={(e) => setForm({ ...form, emergencyName: e.target.value })}
                  />
                </div>
                <div className="col-sm-4">
                  <input
                    className="form-control"
                    placeholder="Relation"
                    value={form.emergencyRelation}
                    onChange={(e) => setForm({ ...form, emergencyRelation: e.target.value })}
                  />
                </div>
                <div className="col-sm-4">
                  <input
                    className="form-control"
                    placeholder="Phone"
                    value={form.emergencyPhone}
                    onChange={(e) => setForm({ ...form, emergencyPhone: e.target.value })}
                  />
                </div>
              </div>

              <button type="submit" className="btn btn-primary btn-3d fw-semibold" disabled={saving}>
                <i className="bi bi-save2 me-1" />
                {saving ? 'Saving…' : 'Save ICE Medical Card'}
              </button>
            </form>
          </div>
        </div>

        {/* Compact SMS & Offline Sync Queue */}
        <div className="col-12 col-lg-5 d-flex flex-column gap-3">
          <div className="card border shadow-sm">
            <div className="card-header bg-white fw-bold py-2 d-flex justify-content-between align-items-center">
              <span>Compact Offline SMS Generator</span>
              <span className="badge bg-light text-dark border">{smsText.length}/160</span>
            </div>
            <div className="card-body">
              <label className="form-label small fw-semibold">Emergency Type</label>
              <select
                className="form-select form-select-sm mb-2"
                value={smsCategory}
                onChange={(e) => setSmsCategory(e.target.value)}
              >
                <option value="medical">Medical Emergency</option>
                <option value="security">Security / Threat</option>
                <option value="fire">Fire Emergency</option>
                <option value="road_accident">Road Accident</option>
              </select>
              <textarea
                readOnly
                rows={3}
                className="form-control font-monospace small bg-light mb-2"
                value={smsText}
              />
              <div className="d-flex gap-2">
                <button type="button" className="btn btn-outline-primary btn-sm flex-grow-1" onClick={copySms}>
                  <i className="bi bi-clipboard me-1" />
                  Copy Text
                </button>
                <a
                  href={`sms:${form.emergencyPhone}?body=${encodeURIComponent(smsText)}`}
                  className="btn btn-primary btn-sm flex-grow-1"
                >
                  <i className="bi bi-chat-dots-fill me-1" />
                  Send via SMS
                </a>
              </div>
            </div>
          </div>

          <div className="card border shadow-sm">
            <div className="card-header bg-white fw-bold py-2 d-flex justify-content-between align-items-center">
              <span>Offline Sync Queue</span>
              <span className={`badge ${pendingCount > 0 ? 'bg-warning text-dark' : 'bg-success'}`}>
                {pendingCount} Pending
              </span>
            </div>
            <div className="card-body">
              {pendingCount === 0 ? (
                <div className="small text-secondary text-center py-3">
                  <i className="bi bi-cloud-check text-success fs-3 d-block mb-1" />
                  All alerts synced. Toggle &ldquo;Offline Sim&rdquo; in the top bar to test queuing!
                </div>
              ) : (
                <>
                  <ul className="list-group list-group-flush mb-3 small">
                    {queue.incidents.map((inc) => (
                      <li key={inc.clientRequestId} className="list-group-item px-0 d-flex justify-content-between">
                        <span className="fw-semibold text-danger">SOS · {inc.category}</span>
                        <span className="text-muted">Queued</span>
                      </li>
                    ))}
                    {queue.hazards.map((hz) => (
                      <li key={hz.clientRequestId} className="list-group-item px-0 d-flex justify-content-between">
                        <span className="fw-semibold text-dark">Hazard · {hz.title}</span>
                        <span className="text-muted">Queued</span>
                      </li>
                    ))}
                  </ul>
                  <button
                    type="button"
                    className="btn btn-primary btn-sm w-100"
                    onClick={syncNow}
                    disabled={!isOnline || syncing}
                  >
                    {syncing ? 'Syncing…' : isOnline ? 'Sync Now' : 'Waiting for Connection…'}
                  </button>
                </>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
