import { useState, useEffect, useMemo } from 'react';
import api from '../../api';
import {
  Building2,
  Search,
  CheckCircle2,
  XCircle,
  Phone,
  MessageSquare,
  Eye,
  RefreshCw,
  AlertCircle,
  X,
  Power,
} from 'lucide-react';

export default function PlatformClinics() {
  const [clinics, setClinics] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all'); // 'all' | 'active' | 'inactive'
  const [selectedClinic, setSelectedClinic] = useState(null);
  const [updatingId, setUpdatingId] = useState(null);
  const [actionSuccess, setActionSuccess] = useState('');

  function loadClinics() {
    setLoading(true);
    setError(null);
    api.get('/api/platform/clinics')
      .then(res => setClinics(Array.isArray(res.data) ? res.data : []))
      .catch(err => setError(err.response?.data?.error || 'Failed to load clinics'))
      .finally(() => setLoading(false));
  }

  useEffect(() => {
    let cancelled = false;
    api.get('/api/platform/clinics')
      .then(res => {
        if (!cancelled) setClinics(Array.isArray(res.data) ? res.data : []);
      })
      .catch(err => {
        if (!cancelled) setError(err.response?.data?.error || 'Failed to load clinics');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => { cancelled = true; };
  }, []);

  async function toggleStatus(clinic) {
    const nextActive = !clinic.active;
    const actionLabel = nextActive ? 'activate' : 'deactivate';
    if (!window.confirm(`Are you sure you want to ${actionLabel} "${clinic.name || clinic._id}"?`)) {
      return;
    }

    setUpdatingId(clinic._id);
    setActionSuccess('');
    try {
      const res = await api.patch(`/api/platform/clinics/${clinic._id}`, { active: nextActive });
      const updated = res.data;
      setClinics(prev => prev.map(c => (c._id === clinic._id ? { ...c, active: updated.active } : c)));
      if (selectedClinic && selectedClinic._id === clinic._id) {
        setSelectedClinic(prev => ({ ...prev, active: updated.active }));
      }
      setActionSuccess(`Clinic "${clinic.name}" has been ${nextActive ? 'activated' : 'deactivated'}.`);
      setTimeout(() => setActionSuccess(''), 4000);
    } catch (err) {
      alert(err.response?.data?.error || `Failed to ${actionLabel} clinic`);
    } finally {
      setUpdatingId(null);
    }
  }

  const filteredClinics = useMemo(() => {
    const q = search.trim().toLowerCase();
    return clinics.filter(c => {
      const matchesSearch =
        !q ||
        (c.name || '').toLowerCase().includes(q) ||
        (c.phone || '').includes(q) ||
        (c._id || '').toLowerCase().includes(q);

      const matchesStatus =
        statusFilter === 'all' ||
        (statusFilter === 'active' && c.active !== false) ||
        (statusFilter === 'inactive' && c.active === false);

      return matchesSearch && matchesStatus;
    });
  }, [clinics, search, statusFilter]);

  const metrics = useMemo(() => {
    const total = clinics.length;
    const active = clinics.filter(c => c.active !== false).length;
    const inactive = total - active;
    return { total, active, inactive };
  }, [clinics]);

  return (
    <div className="space-y-6">
      {/* Overview Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white dark:bg-slate-800 p-5 rounded-2xl border border-slate-200 dark:border-slate-700/60 shadow-sm flex items-center gap-4">
          <div className="p-3 bg-blue-500/10 text-blue-600 dark:text-blue-400 rounded-xl">
            <Building2 size={24} />
          </div>
          <div>
            <div className="text-2xl font-bold text-slate-800 dark:text-white">{metrics.total}</div>
            <div className="text-xs text-slate-500 dark:text-slate-400">Total Clinics</div>
          </div>
        </div>

        <div className="bg-white dark:bg-slate-800 p-5 rounded-2xl border border-slate-200 dark:border-slate-700/60 shadow-sm flex items-center gap-4">
          <div className="p-3 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 rounded-xl">
            <CheckCircle2 size={24} />
          </div>
          <div>
            <div className="text-2xl font-bold text-slate-800 dark:text-white">{metrics.active}</div>
            <div className="text-xs text-slate-500 dark:text-slate-400">Active &amp; Answering Calls</div>
          </div>
        </div>

        <div className="bg-white dark:bg-slate-800 p-5 rounded-2xl border border-slate-200 dark:border-slate-700/60 shadow-sm flex items-center gap-4">
          <div className="p-3 bg-rose-500/10 text-rose-600 dark:text-rose-400 rounded-xl">
            <XCircle size={24} />
          </div>
          <div>
            <div className="text-2xl font-bold text-slate-800 dark:text-white">{metrics.inactive}</div>
            <div className="text-xs text-slate-500 dark:text-slate-400">Deactivated Clinics</div>
          </div>
        </div>
      </div>

      {actionSuccess && (
        <div className="p-4 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-900/50 text-emerald-700 dark:text-emerald-300 rounded-xl text-sm flex items-center gap-2">
          <CheckCircle2 size={16} />
          <span>{actionSuccess}</span>
        </div>
      )}

      {error && (
        <div className="p-4 bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900/50 text-rose-600 dark:text-rose-400 rounded-xl flex items-center gap-3 text-sm">
          <AlertCircle size={18} />
          <span className="flex-1">{error}</span>
          <button onClick={loadClinics} className="underline font-semibold">Retry</button>
        </div>
      )}

      {/* Filter and Search Bar */}
      <div className="bg-white dark:bg-slate-800 p-4 rounded-2xl border border-slate-200 dark:border-slate-700/60 shadow-sm flex flex-col sm:flex-row items-center justify-between gap-4">
        <div className="relative w-full sm:w-80">
          <Search size={16} className="absolute left-3 top-3 text-slate-400" />
          <input
            type="text"
            placeholder="Search clinic name, phone or ID..."
            value={search}
            onChange={e => setSearch(e.target.value)}
            className="w-full pl-9 pr-3 py-2 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-amber-500 text-slate-800 dark:text-slate-100"
          />
        </div>

        <div className="flex items-center gap-2 w-full sm:w-auto justify-end">
          <div className="flex bg-slate-100 dark:bg-slate-700 p-1 rounded-xl text-xs font-medium">
            <button
              onClick={() => setStatusFilter('all')}
              className={`px-3 py-1.5 rounded-lg transition-colors ${
                statusFilter === 'all'
                  ? 'bg-white dark:bg-slate-800 text-slate-800 dark:text-white shadow-sm font-semibold'
                  : 'text-slate-500 dark:text-slate-400'
              }`}
            >
              All ({clinics.length})
            </button>
            <button
              onClick={() => setStatusFilter('active')}
              className={`px-3 py-1.5 rounded-lg transition-colors ${
                statusFilter === 'active'
                  ? 'bg-white dark:bg-slate-800 text-slate-800 dark:text-white shadow-sm font-semibold'
                  : 'text-slate-500 dark:text-slate-400'
              }`}
            >
              Active ({metrics.active})
            </button>
            <button
              onClick={() => setStatusFilter('inactive')}
              className={`px-3 py-1.5 rounded-lg transition-colors ${
                statusFilter === 'inactive'
                  ? 'bg-white dark:bg-slate-800 text-slate-800 dark:text-white shadow-sm font-semibold'
                  : 'text-slate-500 dark:text-slate-400'
              }`}
            >
              Inactive ({metrics.inactive})
            </button>
          </div>

          <button
            onClick={loadClinics}
            title="Refresh"
            className="p-2 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700 rounded-xl border border-slate-200 dark:border-slate-700 transition-colors"
          >
            <RefreshCw size={16} className={loading ? 'animate-spin' : ''} />
          </button>
        </div>
      </div>

      {/* Clinics Table */}
      <div className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700/60 shadow-sm overflow-hidden">
        <div className="p-4 border-b border-slate-200 dark:border-slate-700/60 flex items-center justify-between">
          <h3 className="font-semibold text-slate-800 dark:text-white">Registered Clinics</h3>
          <span className="text-xs text-slate-400">{filteredClinics.length} shown</span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="bg-slate-50 dark:bg-slate-900/50 text-slate-500 dark:text-slate-400 text-xs uppercase font-medium border-b border-slate-200 dark:border-slate-700/60">
                <th className="p-4">Clinic</th>
                <th className="p-4">Phone</th>
                <th className="p-4">WhatsApp Alerts</th>
                <th className="p-4">Status</th>
                <th className="p-4">Created Date</th>
                <th className="p-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-700/60">
              {loading && clinics.length === 0 ? (
                <tr>
                  <td colSpan="6" className="p-8 text-center text-slate-400">
                    Loading registered clinics...
                  </td>
                </tr>
              ) : filteredClinics.length === 0 ? (
                <tr>
                  <td colSpan="6" className="p-8 text-center text-slate-400">
                    No clinics match the search criteria.
                  </td>
                </tr>
              ) : (
                filteredClinics.map(clinic => {
                  const isActive = clinic.active !== false;
                  const isUpdating = updatingId === clinic._id;

                  return (
                    <tr
                      key={clinic._id}
                      className="hover:bg-slate-50 dark:hover:bg-slate-700/30 transition-colors"
                    >
                      <td className="p-4">
                        <div className="font-semibold text-slate-800 dark:text-white">
                          {clinic.name || 'Unnamed Clinic'}
                        </div>
                        <div className="text-[11px] text-slate-400 font-mono mt-0.5">
                          ID: {clinic._id}
                        </div>
                      </td>
                      <td className="p-4 text-slate-600 dark:text-slate-300">
                        {clinic.phone ? (
                          <span className="inline-flex items-center gap-1.5">
                            <Phone size={14} className="text-slate-400" />
                            {clinic.phone}
                          </span>
                        ) : (
                          <span className="text-slate-400 italic">Not set</span>
                        )}
                      </td>
                      <td className="p-4 text-slate-600 dark:text-slate-300">
                        {clinic.whatsapp_to ? (
                          <span className="inline-flex items-center gap-1.5 text-emerald-600 dark:text-emerald-400">
                            <MessageSquare size={14} />
                            {clinic.whatsapp_to}
                          </span>
                        ) : (
                          <span className="text-slate-400 italic">None</span>
                        )}
                      </td>
                      <td className="p-4">
                        <span
                          className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold ${
                            isActive
                              ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-400'
                              : 'bg-rose-100 text-rose-700 dark:bg-rose-950/60 dark:text-rose-400'
                          }`}
                        >
                          {isActive ? <CheckCircle2 size={12} /> : <XCircle size={12} />}
                          {isActive ? 'Active' : 'Inactive'}
                        </span>
                      </td>
                      <td className="p-4 text-xs text-slate-500 dark:text-slate-400">
                        {clinic.createdAt
                          ? new Date(clinic.createdAt).toLocaleDateString('en-IN', {
                              day: '2-digit',
                              month: 'short',
                              year: 'numeric',
                            })
                          : 'N/A'}
                      </td>
                      <td className="p-4 text-right">
                        <div className="inline-flex items-center gap-2">
                          <button
                            onClick={() => setSelectedClinic(clinic)}
                            className="p-1.5 text-blue-600 dark:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-950/40 rounded-lg transition-colors"
                            title="View Clinic Details"
                          >
                            <Eye size={16} />
                          </button>
                          <button
                            disabled={isUpdating}
                            onClick={() => toggleStatus(clinic)}
                            className={`px-2.5 py-1 rounded-lg text-xs font-medium transition-all flex items-center gap-1 ${
                              isActive
                                ? 'bg-rose-50 text-rose-600 hover:bg-rose-100 dark:bg-rose-950/40 dark:text-rose-400 dark:hover:bg-rose-900/60'
                                : 'bg-emerald-50 text-emerald-600 hover:bg-emerald-100 dark:bg-emerald-950/40 dark:text-emerald-400 dark:hover:bg-emerald-900/60'
                            }`}
                            title={isActive ? 'Deactivate clinic' : 'Activate clinic'}
                          >
                            <Power size={13} />
                            <span>{isUpdating ? 'Updating...' : isActive ? 'Deactivate' : 'Activate'}</span>
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Clinic Details Modal */}
      {selectedClinic && (
        <div
          className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4"
          onClick={() => setSelectedClinic(null)}
        >
          <div
            className="bg-white dark:bg-slate-800 rounded-3xl p-6 md:p-8 w-full max-w-lg shadow-2xl relative border border-slate-200 dark:border-slate-700"
            onClick={e => e.stopPropagation()}
          >
            <button
              onClick={() => setSelectedClinic(null)}
              className="absolute top-5 right-5 text-slate-400 hover:text-slate-600 dark:hover:text-white"
            >
              <X size={20} />
            </button>

            <div className="flex items-center gap-3 mb-6">
              <div className="p-3 bg-amber-500/10 text-amber-600 dark:text-amber-400 rounded-2xl">
                <Building2 size={24} />
              </div>
              <div>
                <h3 className="text-xl font-bold text-slate-800 dark:text-white">
                  {selectedClinic.name || 'Clinic Details'}
                </h3>
                <p className="text-xs text-slate-400 font-mono">ID: {selectedClinic._id}</p>
              </div>
            </div>

            <div className="space-y-4 text-sm divide-y divide-slate-100 dark:divide-slate-700/60">
              <div className="pt-2 flex justify-between items-center">
                <span className="text-slate-500 dark:text-slate-400">Account Status</span>
                <span
                  className={`px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                    selectedClinic.active !== false
                      ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-400'
                      : 'bg-rose-100 text-rose-700 dark:bg-rose-950/60 dark:text-rose-400'
                  }`}
                >
                  {selectedClinic.active !== false ? 'Active' : 'Inactive'}
                </span>
              </div>

              <div className="pt-3 flex justify-between items-center">
                <span className="text-slate-500 dark:text-slate-400">Inbound Phone</span>
                <span className="font-medium text-slate-800 dark:text-white">
                  {selectedClinic.phone || 'Not configured'}
                </span>
              </div>

              <div className="pt-3 flex justify-between items-center">
                <span className="text-slate-500 dark:text-slate-400">WhatsApp Receiver</span>
                <span className="font-medium text-slate-800 dark:text-white">
                  {selectedClinic.whatsapp_to || 'Not configured'}
                </span>
              </div>

              <div className="pt-3 flex justify-between items-center">
                <span className="text-slate-500 dark:text-slate-400">Timezone</span>
                <span className="font-medium text-slate-800 dark:text-white">
                  {selectedClinic.timezone || 'Asia/Kolkata'}
                </span>
              </div>

              <div className="pt-3 flex justify-between items-center">
                <span className="text-slate-500 dark:text-slate-400">Supported Languages</span>
                <span className="font-medium text-slate-800 dark:text-white">
                  {(selectedClinic.languages || ['hi-IN']).join(', ')}
                </span>
              </div>

              <div className="pt-3">
                <span className="text-slate-500 dark:text-slate-400 block mb-1.5">
                  Voice Bot Greeting
                </span>
                <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs text-slate-700 dark:text-slate-300 leading-relaxed italic">
                  "{selectedClinic.greeting_text || 'Default MediBot greeting'}"
                </div>
              </div>
            </div>

            <div className="mt-6 pt-4 border-t border-slate-100 dark:border-slate-700 flex gap-3">
              <button
                onClick={() => toggleStatus(selectedClinic)}
                className={`flex-1 py-2.5 rounded-xl text-sm font-medium transition-colors flex items-center justify-center gap-2 ${
                  selectedClinic.active !== false
                    ? 'bg-rose-600 hover:bg-rose-700 text-white'
                    : 'bg-emerald-600 hover:bg-emerald-700 text-white'
                }`}
              >
                <Power size={16} />
                <span>
                  {selectedClinic.active !== false ? 'Deactivate Clinic' : 'Activate Clinic'}
                </span>
              </button>
              <button
                onClick={() => setSelectedClinic(null)}
                className="px-5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 text-sm font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
