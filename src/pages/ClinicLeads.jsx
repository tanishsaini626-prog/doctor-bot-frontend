import { useState, useEffect, useMemo } from 'react';
import api from '../api';
import {
  Inbox,
  Search,
  Phone,
  Eye,
  RefreshCw,
  AlertCircle,
  X,
  User,
} from 'lucide-react';

export default function ClinicLeads() {
  const [leads, setLeads] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [search, setSearch] = useState('');
  const [selectedLead, setSelectedLead] = useState(null);

  function loadLeads() {
    setLoading(true);
    setError(null);
    api.get('/api/leads')
      .then(res => setLeads(Array.isArray(res.data) ? res.data : []))
      .catch(err => setError(err.response?.data?.error || 'Could not load clinic leads'))
      .finally(() => setLoading(false));
  }

  useEffect(() => {
    let cancelled = false;
    api.get('/api/leads')
      .then(res => {
        if (!cancelled) setLeads(Array.isArray(res.data) ? res.data : []);
      })
      .catch(err => {
        if (!cancelled) setError(err.response?.data?.error || 'Could not load clinic leads');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => { cancelled = true; };
  }, []);

  const filteredLeads = useMemo(() => {
    const q = search.trim().toLowerCase();
    return leads.filter(l => {
      return (
        !q ||
        (l.name || '').toLowerCase().includes(q) ||
        (l.phone || '').includes(q) ||
        (l.email || '').toLowerCase().includes(q) ||
        (l.message || '').toLowerCase().includes(q)
      );
    });
  }, [leads, search]);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white dark:bg-slate-800 p-4 rounded-2xl border border-slate-200 dark:border-slate-700/60 shadow-sm">
        <div className="flex items-center gap-3">
          <div className="p-2.5 bg-blue-500/10 text-blue-600 dark:text-blue-400 rounded-xl">
            <Inbox size={20} />
          </div>
          <div>
            <h3 className="font-semibold text-slate-800 dark:text-white">Clinic Inquiries &amp; Leads</h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Patients and inquiries received through clinic contact forms and bot referrals
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <div className="relative w-full sm:w-64">
            <Search size={16} className="absolute left-3 top-2.5 text-slate-400" />
            <input
              type="text"
              placeholder="Search leads..."
              value={search}
              onChange={e => setSearch(e.target.value)}
              className="w-full pl-9 pr-3 py-1.5 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 text-slate-800 dark:text-slate-100"
            />
          </div>
          <button
            onClick={loadLeads}
            title="Refresh"
            className="p-2 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700 rounded-xl border border-slate-200 dark:border-slate-700 transition-colors"
          >
            <RefreshCw size={16} className={loading ? 'animate-spin' : ''} />
          </button>
        </div>
      </div>

      {error && (
        <div className="p-4 bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900/50 text-rose-600 dark:text-rose-400 rounded-xl flex items-center gap-3 text-sm">
          <AlertCircle size={18} />
          <span className="flex-1">{error}</span>
          <button onClick={loadLeads} className="underline font-semibold">Retry</button>
        </div>
      )}

      {/* Leads Table */}
      <div className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700/60 shadow-sm overflow-hidden">
        <div className="p-4 border-b border-slate-200 dark:border-slate-700/60 flex items-center justify-between">
          <h3 className="font-semibold text-slate-800 dark:text-white">Recent Leads</h3>
          <span className="text-xs text-slate-400">{filteredLeads.length} leads</span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="bg-slate-50 dark:bg-slate-900/50 text-slate-500 dark:text-slate-400 text-xs uppercase font-medium border-b border-slate-200 dark:border-slate-700/60">
                <th className="p-4">Name</th>
                <th className="p-4">Phone</th>
                <th className="p-4">Email</th>
                <th className="p-4">Message / Query</th>
                <th className="p-4">Received</th>
                <th className="p-4 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-700/60">
              {loading && leads.length === 0 ? (
                <tr>
                  <td colSpan="6" className="p-8 text-center text-slate-400">
                    Loading inquiries...
                  </td>
                </tr>
              ) : filteredLeads.length === 0 ? (
                <tr>
                  <td colSpan="6" className="p-8 text-center text-slate-400">
                    No inquiries recorded yet for your clinic.
                  </td>
                </tr>
              ) : (
                filteredLeads.map(lead => (
                  <tr
                    key={lead._id}
                    className="hover:bg-slate-50 dark:hover:bg-slate-700/30 transition-colors"
                  >
                    <td className="p-4">
                      <div className="font-semibold text-slate-800 dark:text-white">
                        {lead.name || 'Unnamed Caller'}
                      </div>
                    </td>
                    <td className="p-4 text-slate-600 dark:text-slate-300">
                      <span className="inline-flex items-center gap-1.5">
                        <Phone size={13} className="text-slate-400" />
                        {lead.phone}
                      </span>
                    </td>
                    <td className="p-4 text-slate-600 dark:text-slate-300">
                      {lead.email || <span className="text-slate-400 italic">None</span>}
                    </td>
                    <td className="p-4 text-xs text-slate-500 dark:text-slate-400 max-w-xs truncate">
                      {lead.message || <em className="text-slate-400">No message</em>}
                    </td>
                    <td className="p-4 text-xs text-slate-500 dark:text-slate-400">
                      {lead.createdAt
                        ? new Date(lead.createdAt).toLocaleDateString('en-IN', {
                            day: '2-digit',
                            month: 'short',
                            year: 'numeric',
                          })
                        : 'N/A'}
                    </td>
                    <td className="p-4 text-right">
                      <button
                        onClick={() => setSelectedLead(lead)}
                        className="px-3 py-1.5 bg-blue-500/10 hover:bg-blue-500/20 text-blue-600 dark:text-blue-400 rounded-lg text-xs font-medium transition-colors inline-flex items-center gap-1.5"
                      >
                        <Eye size={14} />
                        <span>View</span>
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal */}
      {selectedLead && (
        <div
          className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4"
          onClick={() => setSelectedLead(null)}
        >
          <div
            className="bg-white dark:bg-slate-800 rounded-3xl p-6 md:p-8 w-full max-w-lg shadow-2xl relative border border-slate-200 dark:border-slate-700"
            onClick={e => e.stopPropagation()}
          >
            <button
              onClick={() => setSelectedLead(null)}
              className="absolute top-5 right-5 text-slate-400 hover:text-slate-600 dark:hover:text-white"
            >
              <X size={20} />
            </button>

            <div className="flex items-center gap-3 mb-6">
              <div className="p-3 bg-blue-500/10 text-blue-600 dark:text-blue-400 rounded-2xl">
                <User size={24} />
              </div>
              <div>
                <h3 className="text-xl font-bold text-slate-800 dark:text-white">
                  {selectedLead.name}
                </h3>
                <p className="text-xs text-slate-400">Clinic Patient Lead</p>
              </div>
            </div>

            <div className="space-y-4 text-sm divide-y divide-slate-100 dark:divide-slate-700/60">
              <div className="pt-2 flex justify-between items-center">
                <span className="text-slate-500 dark:text-slate-400">Phone</span>
                <a
                  href={`tel:${selectedLead.phone}`}
                  className="font-medium text-blue-600 dark:text-blue-400 hover:underline"
                >
                  {selectedLead.phone}
                </a>
              </div>

              {selectedLead.email && (
                <div className="pt-3 flex justify-between items-center">
                  <span className="text-slate-500 dark:text-slate-400">Email</span>
                  <a
                    href={`mailto:${selectedLead.email}`}
                    className="font-medium text-blue-600 dark:text-blue-400 hover:underline"
                  >
                    {selectedLead.email}
                  </a>
                </div>
              )}

              <div className="pt-3 flex justify-between items-center">
                <span className="text-slate-500 dark:text-slate-400">Received Date</span>
                <span className="text-slate-700 dark:text-slate-300">
                  {selectedLead.createdAt
                    ? new Date(selectedLead.createdAt).toLocaleString('en-IN')
                    : 'N/A'}
                </span>
              </div>

              <div className="pt-3">
                <span className="text-slate-500 dark:text-slate-400 block mb-1.5">
                  Message / Details
                </span>
                <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs text-slate-700 dark:text-slate-300 leading-relaxed whitespace-pre-wrap">
                  {selectedLead.message || 'No additional note provided.'}
                </div>
              </div>
            </div>

            <div className="mt-6 pt-4 border-t border-slate-100 dark:border-slate-700 flex justify-end">
              <button
                onClick={() => setSelectedLead(null)}
                className="px-5 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-700 dark:hover:bg-slate-600 text-sm font-medium text-slate-700 dark:text-slate-200 transition-colors"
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
