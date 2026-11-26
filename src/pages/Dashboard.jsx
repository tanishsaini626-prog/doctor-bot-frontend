import { useState, useEffect, useMemo } from 'react';
import { Link } from 'react-router-dom';
import {
  Search,
  Eye,
  X,
  RefreshCw,
  Check,
  Phone,
  AlertTriangle,
  Plus,
  Bot,
  Sparkles,
  CheckCircle2,
} from 'lucide-react';
import api from '../api';
import OnboardingChecklist from '../components/OnboardingChecklist';
import SubscriptionBanner from '../components/SubscriptionBanner';
import SourceBadge from '../components/SourceBadge';
import BookAppointmentModal from '../components/BookAppointmentModal';

const STATUS_STYLES = {
  Confirmed: 'bg-green-100 text-green-700 dark:bg-green-900/40 dark:text-green-300',
  Completed: 'bg-blue-100 text-blue-700 dark:bg-blue-900/40 dark:text-blue-300',
  Incomplete: 'bg-orange-100 text-orange-700 dark:bg-orange-900/40 dark:text-orange-300',
  Abandoned: 'bg-slate-200 text-slate-700 dark:bg-slate-700 dark:text-slate-200',
  Emergency: 'bg-red-100 text-red-700 dark:bg-red-900/40 dark:text-red-300',
  Cancelled: 'bg-rose-100 text-rose-700 dark:bg-rose-900/40 dark:text-rose-300',
  Duplicate: 'bg-purple-100 text-purple-700 dark:bg-purple-900/40 dark:text-purple-300',
};

const statusOf = (apt) => apt.status || (apt.date ? 'Confirmed' : 'Incomplete');
const firstLetter = (name) => (name || '?').trim().charAt(0).toUpperCase() || '?';

export default function Dashboard() {
  const [appointments, setAppointments] = useState([]);
  const [doctors, setDoctors] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [selectedPatient, setSelectedPatient] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const [successToast, setSuccessToast] = useState('');
  const [showBookingModal, setShowBookingModal] = useState(false);
  const [voiceAvailable, setVoiceAvailable] = useState(null);

  function loadAppointments() {
    setLoading(true);
    setError('');
    api.get('/api/appointments')
      .then(({ data }) => setAppointments(Array.isArray(data) ? data : (data?.data || [])))
      .catch((err) => setError(err.userMessage || err.response?.data?.error || 'Cannot reach the API'))
      .finally(() => setLoading(false));
  }

  useEffect(() => {
    let cancelled = false;
    api.get('/api/appointments')
      .then(({ data }) => {
        if (!cancelled) setAppointments(Array.isArray(data) ? data : (data?.data || []));
      })
      .catch((err) => {
        if (!cancelled) setError(err.userMessage || err.response?.data?.error || 'Cannot reach the API');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    api.get('/api/doctors')
      .then(({ data }) => {
        if (!cancelled) setDoctors(Array.isArray(data) ? data : []);
      })
      .catch(() => {});

    api.get('/api/receptionist/capabilities')
      .then(({ data }) => {
        if (!cancelled) setVoiceAvailable(Boolean(data?.voice?.available));
      })
      .catch(() => {});

    return () => { cancelled = true; };
  }, []);

  const filteredAppointments = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return appointments.filter((apt) => {
      const matchesSearch = !q ||
        (apt.name || '').toLowerCase().includes(q) ||
        (apt.phone || '').includes(q) ||
        (apt.reason || '').toLowerCase().includes(q);
      const matchesStatus = statusFilter === 'All' || statusOf(apt) === statusFilter;
      return matchesSearch && matchesStatus;
    });
  }, [appointments, searchTerm, statusFilter]);

  const counts = useMemo(() => ({
    total: appointments.length,
    confirmed: appointments.filter((a) => statusOf(a) === 'Confirmed').length,
    incomplete: appointments.filter((a) => ['Incomplete', 'Abandoned'].includes(statusOf(a))).length,
    emergency: appointments.filter((a) => statusOf(a) === 'Emergency').length,
  }), [appointments]);

  async function updateStatus(apt, status) {
    if (!apt?._id) { setSelectedPatient(null); return; }
    setSaving(true);
    try {
      const { data } = await api.patch(`/api/appointments/${apt._id}`, { status });
      setAppointments((rows) => rows.map((r) => (r._id === apt._id ? { ...r, ...data } : r)));
      setSelectedPatient((p) => (p && p._id === apt._id ? { ...p, ...data } : p));
      setSuccessToast(`Appointment marked as ${status}`);
      setTimeout(() => setSuccessToast(''), 3000);
    } catch (err) {
      setError(err.userMessage || err.response?.data?.error || `Could not mark this appointment as ${status}`);
    } finally {
      setSaving(false);
    }
  }

  function handleBookingSuccess(newAppt) {
    loadAppointments();
    setSuccessToast(`Appointment booked successfully for ${newAppt.name || 'patient'}!`);
    setTimeout(() => setSuccessToast(''), 3500);
  }

  const cards = [
    { label: 'Total Appointments', value: counts.total, gradient: 'from-blue-500 to-blue-600', ring: 'text-blue-100' },
    { label: 'Confirmed', value: counts.confirmed, gradient: 'from-emerald-500 to-emerald-600', ring: 'text-emerald-100' },
    { label: 'Need Follow-up', value: counts.incomplete, gradient: 'from-orange-500 to-orange-600', ring: 'text-orange-100' },
    { label: 'Emergency Flagged', value: counts.emergency, gradient: 'from-red-500 to-red-600', ring: 'text-red-100' },
  ];

  return (
    <div className="space-y-6">
      {/* 1. Subscription & Quota Warning Banners */}
      <SubscriptionBanner />

      {/* 2. Onboarding Setup Checklist */}
      <OnboardingChecklist appointmentsCount={appointments.length} />

      {/* Toast Alert */}
      {successToast && (
        <div className="flex items-center gap-2.5 rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-emerald-800 dark:border-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-200 text-xs shadow-sm">
          <CheckCircle2 size={16} className="text-emerald-600 dark:text-emerald-400 shrink-0" />
          <span className="font-semibold">{successToast}</span>
        </div>
      )}

      {error && (
        <div className="flex items-center gap-3 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-red-700 dark:border-red-900 dark:bg-red-900/30 dark:text-red-300">
          <AlertTriangle size={18} className="shrink-0" />
          <span className="flex-1 text-sm">{error}</span>
          <button onClick={loadAppointments} className="font-semibold underline text-sm">Retry</button>
        </div>
      )}

      {/* QUICK ACTIONS & SUMMARY BAR */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white dark:bg-slate-800 p-4 rounded-2xl border border-slate-200 dark:border-slate-700/60 shadow-sm">
        <div>
          <h3 className="font-bold text-slate-800 dark:text-white text-base">Appointments Overview</h3>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Manage patient bookings, view call sources, and test receptionist simulation.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            onClick={() => setShowBookingModal(true)}
            className="inline-flex items-center justify-center gap-2 bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold px-4 py-2.5 rounded-xl transition-colors shadow-md shadow-blue-500/20"
          >
            <Plus size={16} />
            <span>Book Appointment</span>
          </button>

          <Link
            to="/app/ai-receptionist"
            className="inline-flex items-center justify-center gap-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold px-4 py-2.5 rounded-xl transition-colors shadow-md shadow-emerald-500/20"
            title="Open browser-based AI receptionist test simulator (₹0 non-billable)"
          >
            <Bot size={16} />
            <span>AI Receptionist Demo</span>
            <span className="bg-emerald-800/60 text-[10px] font-bold px-1.5 py-0.5 rounded uppercase tracking-wider">
              {voiceAvailable === false ? 'Text Mode' : 'Browser Demo'}
            </span>
          </Link>
        </div>
      </div>

      {/* SUMMARY CARDS */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 sm:gap-6">
        {cards.map((card) => (
          <div key={card.label} className={`bg-gradient-to-r ${card.gradient} p-5 sm:p-6 rounded-2xl text-white shadow-lg`}>
            <p className={`text-xs sm:text-sm font-medium ${card.ring}`}>{card.label}</p>
            <h2 className="text-2xl sm:text-3xl font-bold mt-2">{card.value}</h2>
          </div>
        ))}
      </div>

      {/* SEARCH AND CONTROLS */}
      <div className="bg-white dark:bg-slate-800 p-4 rounded-2xl border border-slate-200 dark:border-slate-700/60 shadow-sm flex flex-col sm:flex-row items-center justify-between gap-4">
        <div className="relative w-full sm:w-80">
          <Search className="absolute left-3 top-2.5 text-slate-400" size={18} />
          <input
            type="text"
            placeholder="Search name, phone or reason..."
            className="pl-9 pr-4 py-2 w-full border border-slate-200 dark:border-slate-700 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 bg-slate-50 dark:bg-slate-900 dark:text-white"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>

        <div className="flex items-center gap-2 w-full sm:w-auto justify-end">
          <button
            onClick={loadAppointments}
            title="Refresh"
            className="p-2 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors"
          >
            <RefreshCw size={18} className={loading ? 'animate-spin' : ''} />
          </button>
        </div>
      </div>

      {/* FILTER CHIPS */}
      <div className="flex flex-wrap gap-2">
        {['All', 'Confirmed', 'Incomplete', 'Emergency', 'Cancelled'].map((s) => (
          <button
            key={s}
            onClick={() => setStatusFilter(s)}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold border transition-all ${
              statusFilter === s
                ? 'bg-blue-600 border-blue-600 text-white shadow-sm'
                : 'bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:border-blue-400'
            }`}
          >
            {s}
          </button>
        ))}
      </div>

      {/* TABLE */}
      <div className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700/60 shadow-sm overflow-hidden">
        <div className="p-4 sm:p-5 border-b border-slate-200 dark:border-slate-700 flex items-center justify-between">
          <h3 className="font-semibold text-slate-800 dark:text-white">Recent Appointments</h3>
          <span className="text-xs text-slate-400">{filteredAppointments.length} appointments</span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="bg-slate-50 dark:bg-slate-900/50 text-slate-500 dark:text-slate-400 text-xs uppercase font-medium border-b border-slate-200 dark:border-slate-700/60">
                <th className="p-4">Patient</th>
                <th className="p-4">Date</th>
                <th className="p-4">Time Slot</th>
                <th className="p-4">Reason</th>
                <th className="p-4">Source</th>
                <th className="p-4">Status</th>
                <th className="p-4 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-700/60">
              {loading && appointments.length === 0 ? (
                <tr><td colSpan="7" className="p-8 text-center text-slate-400">Loading appointments...</td></tr>
              ) : filteredAppointments.length === 0 ? (
                <tr><td colSpan="7" className="p-8 text-center text-slate-400">No appointments found.</td></tr>
              ) : (
                filteredAppointments.map((apt, index) => {
                  const status = statusOf(apt);
                  return (
                    <tr key={apt._id || index} className="hover:bg-slate-50 dark:hover:bg-slate-700/30 transition-colors">
                      <td className="p-4">
                        <div className="flex items-center gap-3">
                          <div className="w-8 h-8 bg-blue-100 text-blue-600 rounded-full flex items-center justify-center font-bold text-xs shrink-0">
                            {firstLetter(apt.name)}
                          </div>
                          <div>
                            <div className="font-semibold text-slate-800 dark:text-white">{apt.name || 'Unknown'}</div>
                            {apt.phone && <div className="text-xs text-slate-400">{apt.phone}</div>}
                          </div>
                        </div>
                      </td>
                      <td className="p-4 text-slate-600 dark:text-slate-300">{apt.date || 'Pending'}</td>
                      <td className="p-4 text-slate-600 dark:text-slate-300">{apt.time_slot_display || apt.time_slot || 'Pending'}</td>
                      <td className="p-4 text-slate-600 dark:text-slate-300">{apt.reason || 'Pending'}</td>
                      <td className="p-4">
                        <SourceBadge source={apt.source} />
                      </td>
                      <td className="p-4">
                        <span className={`px-2.5 py-1 rounded-full text-xs font-semibold ${STATUS_STYLES[status] || STATUS_STYLES.Incomplete}`}>
                          {status}
                        </span>
                      </td>
                      <td className="p-4 text-right">
                        <button
                          onClick={() => setSelectedPatient(apt)}
                          className="px-3 py-1.5 bg-blue-500/10 hover:bg-blue-500/20 text-blue-600 dark:text-blue-400 rounded-lg text-xs font-medium transition-colors inline-flex items-center gap-1.5"
                        >
                          <Eye size={14} /> View
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* --- MANUAL BOOKING MODAL --- */}
      <BookAppointmentModal
        isOpen={showBookingModal}
        onClose={() => setShowBookingModal(false)}
        onSuccess={handleBookingSuccess}
        initialDoctors={doctors}
      />

      {/* --- APPOINTMENT DETAILS MODAL --- */}
      {selectedPatient && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4" onClick={() => setSelectedPatient(null)}>
          <div className="bg-white dark:bg-slate-800 rounded-3xl p-6 sm:p-8 w-full max-w-md shadow-2xl relative border border-slate-200 dark:border-slate-700" onClick={(e) => e.stopPropagation()}>
            <button
              onClick={() => setSelectedPatient(null)}
              className="absolute top-5 right-5 text-slate-400 hover:text-slate-800 dark:hover:text-white"
            >
              <X size={20} />
            </button>
            <div className="text-center mb-6">
              <div className="w-14 h-14 bg-blue-100 text-blue-600 rounded-full flex items-center justify-center font-bold text-xl mx-auto mb-3">
                {firstLetter(selectedPatient.name)}
              </div>
              <h2 className="text-xl font-bold dark:text-white">{selectedPatient.name || 'Unknown'}</h2>
              <div className="flex items-center justify-center gap-2 mt-2">
                <span className={`px-3 py-1 rounded-full text-xs font-semibold ${STATUS_STYLES[statusOf(selectedPatient)] || STATUS_STYLES.Incomplete}`}>
                  {statusOf(selectedPatient)}
                </span>
                <SourceBadge source={selectedPatient.source} />
              </div>
            </div>
            <div className="space-y-3 text-sm text-slate-600 dark:text-slate-300 divide-y divide-slate-100 dark:divide-slate-700/60">
              {selectedPatient.phone && (
                <div className="flex justify-between pt-2">
                  <span className="text-slate-400 flex items-center gap-1.5"><Phone size={14} /> Phone:</span>
                  <span className="font-medium text-slate-800 dark:text-white">{selectedPatient.phone}</span>
                </div>
              )}
              <div className="flex justify-between pt-3">
                <span className="text-slate-400">Date:</span>
                <span className="font-medium text-slate-800 dark:text-white">{selectedPatient.date || 'Pending'}</span>
              </div>
              <div className="flex justify-between pt-3">
                <span className="text-slate-400">Time:</span>
                <span className="font-medium text-slate-800 dark:text-white">{selectedPatient.time_slot_display || selectedPatient.time_slot || 'Pending'}</span>
              </div>
              <div className="flex justify-between pt-3">
                <span className="text-slate-400">Reason:</span>
                <span className="font-medium text-slate-800 dark:text-white">{selectedPatient.reason || 'Pending'}</span>
              </div>
              <div className="flex justify-between pt-3">
                <span className="text-slate-400">Booking For:</span>
                <span className="font-medium text-slate-800 dark:text-white">{selectedPatient.booking_for || 'Self'}</span>
              </div>
              <div className="flex justify-between pt-3">
                <span className="text-slate-400">Source:</span>
                <SourceBadge source={selectedPatient.source} />
              </div>
            </div>
            <div className="flex gap-3 mt-6">
              <button
                disabled={saving}
                onClick={() => updateStatus(selectedPatient, 'Completed')}
                className="flex-1 bg-emerald-600 text-white py-2.5 rounded-xl hover:bg-emerald-700 transition-colors disabled:opacity-50 flex items-center justify-center gap-2 text-sm font-medium"
              >
                <Check size={16} /> Done
              </button>
              <button
                disabled={saving}
                onClick={() => updateStatus(selectedPatient, 'Cancelled')}
                className="flex-1 bg-rose-600 text-white py-2.5 rounded-xl hover:bg-rose-700 transition-colors disabled:opacity-50 text-sm font-medium"
              >
                Cancel
              </button>
            </div>
            <button
              onClick={() => setSelectedPatient(null)}
              className="w-full mt-3 bg-slate-100 dark:bg-slate-700 text-slate-700 dark:text-slate-200 py-2.5 rounded-xl hover:bg-slate-200 dark:hover:bg-slate-600 transition-colors text-sm font-medium"
            >
              Close
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
