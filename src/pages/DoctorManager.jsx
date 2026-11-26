import { useState, useEffect } from 'react';
import api from '../api';
import { useAuth } from '../AuthContext';
import { Stethoscope, Plus, Trash2, Edit2, CheckCircle, Clock, AlertCircle, X, Lock, Info } from 'lucide-react';

const DAYS = [
  { day: 1, short: 'Mon' },
  { day: 2, short: 'Tue' },
  { day: 3, short: 'Wed' },
  { day: 4, short: 'Thu' },
  { day: 5, short: 'Fri' },
  { day: 6, short: 'Sat' },
  { day: 0, short: 'Sun' },
];

const DEFAULT_DAYS = [1, 2, 3, 4, 5, 6];

function formatSchedule(workingHours) {
  if (!Array.isArray(workingHours) || workingHours.length === 0) {
    return 'Not configured yet';
  }
  const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const sorted = [...workingHours].sort((a, b) => a.day - b.day);
  const labels = sorted.map((w) => dayNames[w.day] || '?').join(', ');
  const first = sorted[0];
  return `${labels} (${first.start || '09:00'} - ${first.end || '18:00'})`;
}

export default function DoctorManager() {
  const { user } = useAuth();
  const isOwner = user?.role === 'clinic_owner' || user?.role === 'admin';

  const [doctors, setDoctors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [showModal, setShowModal] = useState(false);
  const [editingDoc, setEditingDoc] = useState(null);
  const [formError, setFormError] = useState('');
  const [form, setForm] = useState({
    name: '',
    specialty: 'General Physician',
    slot_minutes: 15,
    active: true,
    days: DEFAULT_DAYS,
    start_time: '09:00',
    end_time: '18:00',
  });
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    loadDoctors();
  }, []);

  async function loadDoctors() {
    try {
      setLoading(true);
      setError(null);
      const res = await api.get('/api/doctors');
      setDoctors(res.data || []);
    } catch (err) {
      setError(err.userMessage || err.response?.data?.error || 'Could not load doctors');
    } finally {
      setLoading(false);
    }
  }

  function openCreate() {
    if (!isOwner) return;
    setEditingDoc(null);
    setFormError('');
    setForm({
      name: '',
      specialty: 'General Physician',
      slot_minutes: 15,
      active: true,
      days: DEFAULT_DAYS,
      start_time: '09:00',
      end_time: '18:00',
    });
    setShowModal(true);
  }

  function openEdit(doc) {
    if (!isOwner) return;
    setEditingDoc(doc);
    setFormError('');
    const existingHours = Array.isArray(doc.working_hours) && doc.working_hours.length > 0 ? doc.working_hours : null;
    setForm({
      name: doc.name,
      specialty: doc.specialty || 'General Physician',
      slot_minutes: doc.slot_minutes || 15,
      active: doc.active !== false,
      days: existingHours ? existingHours.map((w) => w.day) : DEFAULT_DAYS,
      start_time: existingHours ? (existingHours[0].start || '09:00') : '09:00',
      end_time: existingHours ? (existingHours[0].end || '18:00') : '18:00',
    });
    setShowModal(true);
  }

  function toggleDay(dayNum) {
    setForm((prev) => {
      const exists = prev.days.includes(dayNum);
      return {
        ...prev,
        days: exists ? prev.days.filter((d) => d !== dayNum) : [...prev.days, dayNum],
      };
    });
  }

  async function handleSubmit(e) {
    e.preventDefault();
    if (!isOwner) return;
    setFormError('');

    if (!form.name.trim()) {
      return setFormError('Doctor name is required.');
    }
    if (!form.days.length) {
      return setFormError('Please select at least one working day.');
    }
    if (!form.start_time || !form.end_time || form.start_time >= form.end_time) {
      return setFormError('Start time must be earlier than end time.');
    }

    const payload = {
      name: form.name.trim(),
      specialty: (form.specialty || 'General Physician').trim(),
      slot_minutes: Number(form.slot_minutes) || 15,
      active: form.active,
      working_hours: form.days.map((day) => ({
        day,
        start: form.start_time,
        end: form.end_time,
      })),
    };

    try {
      setSaving(true);
      if (editingDoc) {
        await api.patch('/api/doctors/' + editingDoc._id, payload);
      } else {
        await api.post('/api/doctors', payload);
      }
      setShowModal(false);
      loadDoctors();
    } catch (err) {
      setFormError(err.userMessage || err.response?.data?.error || 'Failed to save doctor');
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(id) {
    if (!isOwner) return;
    if (!confirm('Are you sure you want to remove this doctor?')) return;
    try {
      setError(null);
      await api.delete('/api/doctors/' + id);
      loadDoctors();
    } catch (err) {
      setError(err.userMessage || err.response?.data?.error || 'Could not delete doctor');
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white dark:bg-slate-800 p-4 rounded-2xl border border-slate-200 dark:border-slate-700/60 shadow-sm">
        <div className="flex items-center gap-3">
          <div className="p-2.5 bg-blue-500/10 text-blue-600 dark:text-blue-400 rounded-xl">
            <Stethoscope size={20} />
          </div>
          <div>
            <h3 className="font-semibold text-slate-800 dark:text-white">Doctor Roster</h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Manage clinic doctors, working days, and available hours
            </p>
          </div>
        </div>

        {isOwner && (
          <button
            onClick={openCreate}
            className="flex items-center justify-center gap-2 bg-blue-600 hover:bg-blue-700 text-white px-4 py-2.5 rounded-xl font-medium text-sm transition-colors shadow-md shadow-blue-500/20"
          >
            <Plus size={18} /> Add Doctor
          </button>
        )}
      </div>

      <div className="flex items-start gap-2.5 rounded-xl border border-blue-200 dark:border-blue-900/50 bg-blue-50/70 dark:bg-blue-950/30 px-4 py-3 text-xs text-blue-800 dark:text-blue-200">
        <Info size={16} className="shrink-0 mt-0.5" />
        <span>
          <strong>Availability controls AI appointment suggestions:</strong> The AI receptionist only books slots within a doctor&apos;s configured working days and hours, and suggests alternative times when a doctor is off.
        </span>
      </div>

      {!isOwner && (
        <div className="p-4 rounded-xl flex items-center gap-3 text-sm border bg-amber-50 dark:bg-amber-950/30 border-amber-200 dark:border-amber-800 text-amber-800 dark:text-amber-300">
          <Lock size={18} className="shrink-0" />
          <span>View-only mode: Only the clinic owner can add, edit, or remove doctors.</span>
        </div>
      )}

      {error && (
        <div className="p-4 bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900/50 text-rose-600 dark:text-rose-400 rounded-xl flex items-center gap-3 text-sm">
          <AlertCircle size={18} className="shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {loading ? (
        <div className="p-12 text-center text-slate-400">Loading doctors...</div>
      ) : doctors.length === 0 ? (
        <div className="bg-white dark:bg-slate-800 rounded-2xl p-12 text-center border border-slate-200 dark:border-slate-700/60">
          <Stethoscope size={40} className="mx-auto text-slate-300 dark:text-slate-600 mb-3" />
          <h4 className="text-base font-semibold text-slate-700 dark:text-slate-300">No doctors added yet</h4>
          <p className="text-xs text-slate-400 mt-1 mb-4">
            {isOwner
              ? 'Add your first clinic doctor and set working days & hours so the AI receptionist can suggest valid slots.'
              : 'Ask your clinic owner to add a doctor and configure working hours.'}
          </p>
          {isOwner && (
            <button onClick={openCreate} className="inline-flex items-center gap-2 bg-blue-600 text-white px-4 py-2 rounded-xl text-sm font-medium">
              <Plus size={16} /> Add Doctor
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {doctors.map((doc) => (
            <div key={doc._id} className="bg-white dark:bg-slate-800 rounded-2xl p-6 border border-slate-200 dark:border-slate-700/60 shadow-sm flex flex-col justify-between">
              <div>
                <div className="flex items-start justify-between mb-4">
                  <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-blue-500 to-indigo-600 text-white font-bold flex items-center justify-center text-lg shadow-md shadow-blue-500/20">
                    {(doc.name || 'D').replace(/^Dr\.\s*/i, '')[0] || 'D'}
                  </div>
                  <span className={`text-xs px-2.5 py-1 rounded-full font-medium border ${
                    doc.active !== false
                      ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-200 dark:border-emerald-900/50 text-emerald-600 dark:text-emerald-400'
                      : 'bg-slate-100 dark:bg-slate-700 border-slate-200 dark:border-slate-600 text-slate-500'
                  }`}>
                    {doc.active !== false ? 'Active' : 'Inactive'}
                  </span>
                </div>

                <h4 className="text-base font-bold text-slate-800 dark:text-white">{doc.name}</h4>
                <p className="text-xs font-medium text-blue-600 dark:text-blue-400 mb-3">{doc.specialty}</p>

                <div className="space-y-2 border-t border-slate-100 dark:border-slate-700/60 pt-3 text-xs text-slate-600 dark:text-slate-300">
                  <div className="flex items-center gap-2">
                    <Clock size={14} className="text-slate-400 shrink-0" />
                    <span>Slot Duration: <strong>{doc.slot_minutes || 15} minutes</strong></span>
                  </div>
                  <div className="flex items-start gap-2">
                    <CheckCircle size={14} className="text-slate-400 shrink-0 mt-0.5" />
                    <span>Schedule: <strong>{formatSchedule(doc.working_hours)}</strong></span>
                  </div>
                </div>
              </div>

              {isOwner && (
                <div className="flex gap-2 border-t border-slate-100 dark:border-slate-700/60 pt-4 mt-5">
                  <button
                    onClick={() => openEdit(doc)}
                    className="flex-1 flex items-center justify-center gap-1.5 bg-slate-100 dark:bg-slate-700/60 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 py-2 rounded-xl text-xs font-medium transition-colors"
                  >
                    <Edit2 size={14} /> Edit
                  </button>
                  <button
                    onClick={() => handleDelete(doc._id)}
                    className="flex items-center justify-center p-2 bg-rose-50 dark:bg-rose-950/40 hover:bg-rose-100 dark:hover:bg-rose-900/50 text-rose-600 dark:text-rose-400 rounded-xl text-xs transition-colors"
                    title="Remove doctor"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {showModal && isOwner && (
        <div className="fixed inset-0 bg-slate-950/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-800 rounded-2xl max-w-md w-full p-6 shadow-2xl relative border border-slate-200 dark:border-slate-700 max-h-[92vh] overflow-y-auto">
            <button
              onClick={() => setShowModal(false)}
              className="absolute top-4 right-4 text-slate-400 hover:text-slate-600 dark:hover:text-white"
            >
              <X size={20} />
            </button>

            <h3 className="text-lg font-bold text-slate-800 dark:text-white mb-4">
              {editingDoc ? 'Edit Doctor Profile' : 'Add New Doctor'}
            </h3>

            {formError && (
              <div className="mb-4 p-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-xs text-rose-700 dark:text-rose-300 flex items-center gap-2">
                <AlertCircle size={15} className="shrink-0" />
                <span>{formError}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">Doctor Name *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Dr. Meera Verma"
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 text-slate-800 dark:text-slate-100"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">Specialty *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Dentist, General Physician"
                  value={form.specialty}
                  onChange={(e) => setForm({ ...form, specialty: e.target.value })}
                  className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 text-slate-800 dark:text-slate-100"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">Working Days *</label>
                <div className="flex flex-wrap gap-1.5">
                  {DAYS.map(({ day, short }) => {
                    const selected = form.days.includes(day);
                    return (
                      <button
                        key={day}
                        type="button"
                        onClick={() => toggleDay(day)}
                        className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold border transition-colors ${
                          selected
                            ? 'bg-blue-600 border-blue-600 text-white'
                            : 'bg-slate-50 dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:border-blue-400'
                        }`}
                      >
                        {short}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">Start Time *</label>
                  <input
                    type="time"
                    required
                    value={form.start_time}
                    onChange={(e) => setForm({ ...form, start_time: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 text-slate-800 dark:text-slate-100"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">End Time *</label>
                  <input
                    type="time"
                    required
                    value={form.end_time}
                    onChange={(e) => setForm({ ...form, end_time: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 text-slate-800 dark:text-slate-100"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">Appointment Slot Duration (mins)</label>
                <select
                  value={form.slot_minutes}
                  onChange={(e) => setForm({ ...form, slot_minutes: Number(e.target.value) })}
                  className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 text-slate-800 dark:text-slate-100"
                >
                  <option value={10}>10 minutes</option>
                  <option value={15}>15 minutes</option>
                  <option value={20}>20 minutes</option>
                  <option value={30}>30 minutes</option>
                  <option value={45}>45 minutes</option>
                  <option value={60}>60 minutes</option>
                </select>
              </div>

              <div className="flex items-center gap-2 pt-1">
                <input
                  type="checkbox"
                  id="doc-active"
                  checked={form.active}
                  onChange={(e) => setForm({ ...form, active: e.target.checked })}
                  className="rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                />
                <label htmlFor="doc-active" className="text-sm font-medium text-slate-700 dark:text-slate-200">
                  Active (Receiving appointments)
                </label>
              </div>

              <div className="flex gap-3 pt-4 border-t border-slate-100 dark:border-slate-700/60">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="flex-1 py-2.5 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="flex-1 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-medium shadow-md shadow-blue-500/20 disabled:opacity-50"
                >
                  {saving ? 'Saving...' : 'Save Doctor'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
