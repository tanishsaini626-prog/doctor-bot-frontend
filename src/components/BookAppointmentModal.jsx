import { useState, useEffect } from 'react';
import { X, Calendar, Clock, User, Phone, Stethoscope, AlertCircle, Loader2, CheckCircle2 } from 'lucide-react';
import api from '../api';

function toDDMMYYYY(yyyyMmDd) {
  if (!yyyyMmDd) return '';
  const parts = yyyyMmDd.split('-');
  if (parts.length === 3) {
    return `${parts[2]}/${parts[1]}/${parts[0]}`;
  }
  return yyyyMmDd;
}

function getTodayString() {
  const d = new Date();
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
}

const COMMON_SLOTS = [
  '09:00 AM', '09:30 AM', '10:00 AM', '10:30 AM', '11:00 AM', '11:30 AM',
  '12:00 PM', '12:30 PM', '02:00 PM', '02:30 PM', '03:00 PM', '03:30 PM',
  '04:00 PM', '04:30 PM', '05:00 PM', '05:30 PM', '06:00 PM', '06:30 PM',
];

export default function BookAppointmentModal({ isOpen, onClose, onSuccess, initialDoctors = [] }) {
  const [doctors, setDoctors] = useState(initialDoctors);
  const [form, setForm] = useState({
    name: '',
    phone: '',
    doctorId: '',
    date: getTodayString(),
    time_slot: '10:00 AM',
    reason: '',
  });
  const [loadingDoctors, setLoadingDoctors] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);
  const [quotaDetails, setQuotaDetails] = useState(null);

  useEffect(() => {
    if (!isOpen) return;
    setError(null);
    setQuotaDetails(null);
    if (doctors.length === 0) {
      setLoadingDoctors(true);
      api.get('/api/doctors')
        .then((res) => {
          const list = Array.isArray(res.data) ? res.data.filter((d) => d.active !== false) : [];
          setDoctors(list);
          if (list.length > 0 && !form.doctorId) {
            setForm((prev) => ({ ...prev, doctorId: list[0]._id || list[0].id }));
          }
        })
        .catch(() => {})
        .finally(() => setLoadingDoctors(false));
    } else if (!form.doctorId && doctors.length > 0) {
      setForm((prev) => ({ ...prev, doctorId: doctors[0]._id || doctors[0].id }));
    }
  }, [isOpen]);

  if (!isOpen) return null;

  async function handleSubmit(e) {
    e.preventDefault();
    setError(null);
    setQuotaDetails(null);

    if (form.name.trim().length < 2) {
      return setError('Patient name must be at least 2 characters.');
    }
    const cleanPhone = form.phone.replace(/\D/g, '');
    if (cleanPhone.length < 10) {
      return setError('Please enter a valid 10-digit Indian phone number.');
    }
    if (!form.date) {
      return setError('Please select an appointment date.');
    }
    if (!form.time_slot.trim()) {
      return setError('Please select a time slot.');
    }

    const payload = {
      name: form.name.trim(),
      phone: form.phone.trim(),
      date: toDDMMYYYY(form.date),
      time_slot: form.time_slot.trim(),
      reason: form.reason.trim() || 'General Consultation',
      doctorId: form.doctorId || undefined,
    };

    setSaving(true);
    try {
      const res = await api.post('/api/appointments', payload);
      if (onSuccess) onSuccess(res.data);
      onClose();
    } catch (err) {
      // Preserve all entered form data so the user can easily adjust and retry
      const errMsg = err.userMessage || err.response?.data?.error || 'Failed to book appointment.';
      setError(errMsg);
      if (err.errorCode === 'QUOTA_EXCEEDED' && err.quotaDetails) {
        setQuotaDetails(err.quotaDetails);
      }
    } finally {
      setSaving(false);
    }
  }

  const selectedDoc = doctors.find((d) => String(d._id || d.id) === String(form.doctorId));

  return (
    <div className="fixed inset-0 bg-slate-950/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <div className="bg-white dark:bg-slate-800 rounded-3xl max-w-lg w-full p-6 sm:p-7 shadow-2xl relative border border-slate-200 dark:border-slate-700 max-h-[92vh] overflow-y-auto">
        <button
          onClick={onClose}
          className="absolute top-5 right-5 text-slate-400 hover:text-slate-600 dark:hover:text-white rounded-lg p-1"
          aria-label="Close"
        >
          <X size={20} />
        </button>

        <div className="mb-5">
          <div className="flex items-center gap-2 text-blue-600 dark:text-blue-400 mb-1">
            <Calendar size={18} />
            <span className="text-xs font-bold uppercase tracking-wider">Manual Appointment Booking</span>
          </div>
          <h3 className="text-xl font-bold text-slate-800 dark:text-white">
            Book In-Clinic Appointment
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Create an appointment on behalf of a patient. Checks doctor availability and enforces quotas atomically.
          </p>
        </div>

        {error && (
          <div className="mb-4 p-3.5 rounded-2xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900 text-xs text-rose-700 dark:text-rose-300 space-y-1">
            <div className="flex items-center gap-2 font-semibold">
              <AlertCircle size={15} className="shrink-0" />
              <span>{error}</span>
            </div>
            {quotaDetails && (
              <p className="text-[11px] text-rose-600 dark:text-rose-400 pl-6">
                Current usage: {quotaDetails.usage} / Limit: {quotaDetails.limit}. Please upgrade plan or try another month.
              </p>
            )}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Patient Name *
              </label>
              <div className="relative">
                <User size={15} className="absolute left-3 top-3 text-slate-400" />
                <input
                  type="text"
                  required
                  placeholder="e.g. Ramesh Kumar"
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  className="w-full pl-9 pr-3 py-2 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl text-xs sm:text-sm text-slate-800 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Phone Number *
              </label>
              <div className="relative">
                <Phone size={15} className="absolute left-3 top-3 text-slate-400" />
                <input
                  type="tel"
                  required
                  placeholder="9876543210"
                  value={form.phone}
                  onChange={(e) => setForm({ ...form, phone: e.target.value })}
                  className="w-full pl-9 pr-3 py-2 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl text-xs sm:text-sm text-slate-800 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Select Doctor *
            </label>
            <div className="relative">
              <Stethoscope size={15} className="absolute left-3 top-3 text-slate-400" />
              <select
                value={form.doctorId}
                onChange={(e) => setForm({ ...form, doctorId: e.target.value })}
                disabled={loadingDoctors || doctors.length === 0}
                className="w-full pl-9 pr-3 py-2 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl text-xs sm:text-sm text-slate-800 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:opacity-60"
              >
                {doctors.length === 0 ? (
                  <option value="">No doctors available (add doctor in roster first)</option>
                ) : (
                  doctors.map((d) => (
                    <option key={d._id || d.id} value={d._id || d.id}>
                      {d.name} ({d.specialty || 'General'})
                    </option>
                  ))
                )}
              </select>
            </div>
            {selectedDoc && selectedDoc.working_hours && (
              <p className="text-[11px] text-slate-400 mt-1">
                Doctor availability is enforced automatically on save.
              </p>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Appointment Date *
              </label>
              <div className="relative">
                <input
                  type="date"
                  required
                  min={getTodayString()}
                  value={form.date}
                  onChange={(e) => setForm({ ...form, date: e.target.value })}
                  className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl text-xs sm:text-sm text-slate-800 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Preferred Time Slot *
              </label>
              <div className="relative">
                <Clock size={15} className="absolute left-3 top-3 text-slate-400" />
                <input
                  type="text"
                  required
                  placeholder="e.g. 10:00 AM or 05:00 PM"
                  value={form.time_slot}
                  onChange={(e) => setForm({ ...form, time_slot: e.target.value })}
                  className="w-full pl-9 pr-3 py-2 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl text-xs sm:text-sm text-slate-800 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
            </div>
          </div>

          <div>
            <span className="block text-[11px] font-medium text-slate-500 dark:text-slate-400 mb-1.5">
              Quick Time Slots:
            </span>
            <div className="flex flex-wrap gap-1.5 max-h-20 overflow-y-auto p-1 bg-slate-50 dark:bg-slate-900/60 rounded-xl border border-slate-200/80 dark:border-slate-800">
              {COMMON_SLOTS.map((slot) => (
                <button
                  key={slot}
                  type="button"
                  onClick={() => setForm({ ...form, time_slot: slot })}
                  className={`px-2 py-1 rounded-lg text-[11px] font-semibold transition-colors ${
                    form.time_slot === slot
                      ? 'bg-blue-600 text-white'
                      : 'bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:border-blue-400 border border-slate-200 dark:border-slate-700'
                  }`}
                >
                  {slot}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Reason for Visit / Symptoms
            </label>
            <textarea
              rows={2}
              placeholder="e.g. Fever, body pain, routine health consultation"
              value={form.reason}
              onChange={(e) => setForm({ ...form, reason: e.target.value })}
              className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl text-xs sm:text-sm text-slate-800 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <div className="flex items-center gap-3 pt-3 border-t border-slate-100 dark:border-slate-700/60">
            <button
              type="button"
              onClick={onClose}
              disabled={saving}
              className="flex-1 py-2.5 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700 disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="flex-1 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-semibold shadow-md shadow-blue-500/20 disabled:opacity-50 inline-flex items-center justify-center gap-2"
            >
              {saving ? (
                <>
                  <Loader2 size={14} className="animate-spin" />
                  <span>Checking &amp; Booking...</span>
                </>
              ) : (
                <>
                  <CheckCircle2 size={15} />
                  <span>Confirm Booking</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
