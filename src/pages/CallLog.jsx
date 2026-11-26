import { useEffect, useState } from 'react';
import { PhoneCall, RefreshCw, AlertTriangle, ChevronDown, Clock } from 'lucide-react';
import api from '../api';

const CALL_STYLES = {
  booked: 'bg-green-100 text-green-700 dark:bg-green-900/40 dark:text-green-300',
  emergency: 'bg-red-100 text-red-700 dark:bg-red-900/40 dark:text-red-300',
  'wrong-number': 'bg-slate-200 text-slate-700 dark:bg-slate-700 dark:text-slate-200',
  callback: 'bg-purple-100 text-purple-700 dark:bg-purple-900/40 dark:text-purple-300',
  incomplete: 'bg-orange-100 text-orange-700 dark:bg-orange-900/40 dark:text-orange-300',
  abandoned: 'bg-slate-200 text-slate-700 dark:bg-slate-700 dark:text-slate-200',
  duplicate: 'bg-purple-100 text-purple-700 dark:bg-purple-900/40 dark:text-purple-300',
  completed: 'bg-blue-100 text-blue-700 dark:bg-blue-900/40 dark:text-blue-300',
  'in-progress': 'bg-yellow-100 text-yellow-700 dark:bg-yellow-900/40 dark:text-yellow-300',
};

function statusFromLogs(log) {
  const last = log.turns?.[log.turns.length - 1];
  return (last?.bot_action || 'in-progress').replace(/^asked:.*$/, 'in-progress');
}

export default function CallLog() {
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [openId, setOpenId] = useState(null);

  function load() {
    setLoading(true);
    setError('');
    api.get('/api/calls')
      .then(({ data }) => setLogs(Array.isArray(data) ? data : []))
      .catch((err) => setError(err.response?.data?.error || 'Cannot reach the API'))
      .finally(() => setLoading(false));
  }

  useEffect(() => {
    let cancelled = false;
    api.get('/api/calls')
      .then(({ data }) => {
        if (!cancelled) setLogs(Array.isArray(data) ? data : []);
      })
      .catch((err) => {
        if (!cancelled) setError(err.response?.data?.error || 'Cannot reach the API');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => { cancelled = true; };
  }, []);

  return (
    <div className="space-y-6">
      {/* Header Bar */}
      <div className="bg-white dark:bg-slate-800 p-4 rounded-2xl border border-slate-200 dark:border-slate-700/60 shadow-sm flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="p-2.5 bg-blue-500/10 text-blue-600 dark:text-blue-400 rounded-xl">
            <PhoneCall size={20} />
          </div>
          <div>
            <h3 className="font-semibold text-slate-800 dark:text-white">Call Log History</h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Every patient phone call recorded with conversational turns and bot decisions
            </p>
          </div>
        </div>

        <button
          onClick={load}
          title="Refresh"
          className="p-2 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors"
        >
          <RefreshCw size={18} className={loading ? 'animate-spin' : ''} />
        </button>
      </div>

      {error && (
        <div className="flex items-center gap-3 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-red-700 dark:border-red-900 dark:bg-red-900/30 dark:text-red-300">
          <AlertTriangle size={18} />
          <span className="flex-1 text-sm">{error}</span>
          <button onClick={load} className="font-semibold underline text-sm">Retry</button>
        </div>
      )}

      {loading && logs.length === 0 && (
        <div className="p-12 text-center text-slate-400">Loading call recordings...</div>
      )}

      {!loading && logs.length === 0 && !error && (
        <div className="bg-white dark:bg-slate-800 rounded-2xl p-12 text-center text-slate-400 border border-slate-200 dark:border-slate-700/60">
          No calls recorded yet. Incoming calls to your clinic phone number will appear here with full Hindi speech transcripts.
        </div>
      )}

      <div className="space-y-3">
        {logs.map((log) => {
          const status = statusFromLogs(log);
          const open = openId === log._id;

          return (
            <div
              key={log._id}
              className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700/60 shadow-sm overflow-hidden"
            >
              <button
                onClick={() => setOpenId(open ? null : log._id)}
                className="w-full flex items-center justify-between gap-4 p-4 text-left hover:bg-slate-50 dark:hover:bg-slate-700/40 transition-colors"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-9 h-9 bg-blue-100 text-blue-600 rounded-full flex items-center justify-center shrink-0">
                    <PhoneCall size={16} />
                  </div>
                  <div className="min-w-0">
                    <div className="font-semibold text-slate-800 dark:text-white truncate">
                      {log.phone || 'Unknown Caller'}
                    </div>
                    <div className="text-xs text-slate-400 font-mono truncate">
                      Sid: {log.call_sid || log._id}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-3 shrink-0">
                  <span className="text-xs text-slate-400 hidden sm:block">
                    {log.turns?.length || 0} turn{log.turns?.length === 1 ? '' : 's'}
                  </span>
                  <span className={`px-2.5 py-1 rounded-full text-xs font-semibold ${CALL_STYLES[status] || CALL_STYLES['in-progress']}`}>
                    {status}
                  </span>
                  <ChevronDown
                    size={18}
                    className={`text-slate-400 transition-transform ${open ? 'rotate-180' : ''}`}
                  />
                </div>
              </button>

              {open && (
                <div className="border-t border-slate-100 dark:border-slate-700 p-4 sm:p-5 space-y-3 bg-slate-50/50 dark:bg-slate-900/30">
                  <div className="text-xs font-semibold uppercase tracking-wider text-slate-400 mb-2">
                    Turn-by-turn Transcript
                  </div>
                  {(log.turns || []).map((turn, i) => (
                    <div
                      key={i}
                      className="flex flex-col sm:flex-row sm:items-start gap-2 sm:gap-4 p-3 bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700"
                    >
                      <span className="text-xs text-slate-400 font-mono w-24 shrink-0 flex items-center gap-1">
                        <Clock size={12} />
                        {turn.at ? new Date(turn.at).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', second: '2-digit' }) : `turn ${i + 1}`}
                      </span>
                      <div className="flex-1">
                        <p className="text-sm text-slate-800 dark:text-slate-100">
                          {turn.transcript || <em className="text-slate-400">(no speech detected)</em>}
                        </p>
                        {turn.bot_action && (
                          <span className="inline-block mt-1.5 text-[11px] px-2 py-0.5 rounded-md font-mono bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-900">
                            action: {turn.bot_action}
                          </span>
                        )}
                      </div>
                    </div>
                  ))}
                  {(!log.turns || log.turns.length === 0) && (
                    <p className="text-sm text-slate-400 italic">No turns recorded for this call.</p>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
