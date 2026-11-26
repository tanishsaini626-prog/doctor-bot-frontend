import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { AlertTriangle, Clock, ShieldCheck, AlertCircle, X, Sparkles, Lock, ArrowUpRight } from 'lucide-react';
import api, { subscribeQuotaWarning, clearQuotaWarning } from '../api';

function formatTrialDays(trialEndsAt) {
  if (!trialEndsAt) return null;
  const diffMs = new Date(trialEndsAt).getTime() - Date.now();
  return Math.max(0, Math.ceil(diffMs / (24 * 60 * 60 * 1000)));
}

function formatDate(isoStr) {
  if (!isoStr) return '';
  try {
    const d = new Date(isoStr);
    return isNaN(d.getTime()) ? '' : d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
  } catch {
    return '';
  }
}

export default function SubscriptionBanner() {
  const [subData, setSubData] = useState(null);
  const [quotaWarning, setQuotaWarning] = useState(null);

  useEffect(() => {
    let cancelled = false;
    api.get('/api/subscription')
      .then((res) => {
        if (!cancelled && res.data) setSubData(res.data);
      })
      .catch(() => {
        // Non-blocking
      });

    const unsubscribe = subscribeQuotaWarning((warning) => {
      if (!cancelled) setQuotaWarning(warning);
    });

    return () => {
      cancelled = true;
      unsubscribe();
    };
  }, []);

  const evalStatus = subData?.evaluation?.status || subData?.subscription?.status || null;
  const plan = subData?.plan;
  const usage = subData?.usage;
  const limits = subData?.limits;
  const trialDays = formatTrialDays(subData?.evaluation?.trial_ends_at || subData?.subscription?.trial_ends_at);

  return (
    <div className="space-y-3">
      {/* 1. Dynamic Server-Side Quota Warning Banner (X-Quota-Warning) */}
      {quotaWarning && (
        <div className="flex items-start sm:items-center justify-between gap-3 p-3.5 rounded-2xl border border-amber-300 bg-amber-50 dark:bg-amber-950/40 dark:border-amber-800 text-amber-800 dark:text-amber-200 text-xs shadow-sm">
          <div className="flex items-center gap-2.5">
            <AlertTriangle size={16} className="text-amber-600 dark:text-amber-400 shrink-0" />
            <span>
              <strong>Quota Notice:</strong> {quotaWarning}
            </span>
          </div>
          <button
            onClick={() => {
              clearQuotaWarning();
              setQuotaWarning(null);
            }}
            className="p-1 text-amber-600 dark:text-amber-400 hover:text-amber-800 dark:hover:text-amber-100 rounded-lg shrink-0"
            title="Dismiss warning"
          >
            <X size={14} />
          </button>
        </div>
      )}

      {/* 2. Authoritative Subscription Status Banners */}
      {evalStatus === 'trial' && (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-4 py-3 rounded-2xl border border-blue-200 bg-blue-50/70 dark:bg-blue-950/30 dark:border-blue-900/50 text-xs text-blue-900 dark:text-blue-200 shadow-sm">
          <div className="flex items-center gap-2.5">
            <Clock size={16} className="text-blue-600 dark:text-blue-400 shrink-0" />
            <div>
              <span className="font-bold">14-Day Free Trial Active</span>
              {trialDays !== null && (
                <span className="ml-1.5 font-semibold text-blue-700 dark:text-blue-300">
                  ({trialDays} {trialDays === 1 ? 'day' : 'days'} remaining)
                </span>
              )}
              <span className="text-slate-500 dark:text-slate-400 ml-1.5">
                • Full dashboard access and local browser AI receptionist included at ₹0.
              </span>
            </div>
          </div>
          <div className="flex items-center gap-3 shrink-0">
            {usage && limits && (
              <div className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                Bookings: {usage.booking_count || 0}/{limits.included_bookings || 150}
              </div>
            )}
            <Link
              to="/app/billing"
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-[11px] font-bold transition-colors"
            >
              Plans & Billing <ArrowUpRight size={12} />
            </Link>
          </div>
        </div>
      )}

      {evalStatus === 'active' && (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 px-4 py-2.5 rounded-2xl border border-slate-200 dark:border-slate-700/60 bg-white dark:bg-slate-800 text-xs text-slate-700 dark:text-slate-300 shadow-sm">
          <div className="flex items-center gap-2">
            <ShieldCheck size={16} className="text-emerald-500 shrink-0" />
            <span>
              <strong>Plan:</strong> {plan?.name || 'Starter Plan'}
              <span className="ml-1.5 px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300">
                Active
              </span>
            </span>
          </div>
          <div className="flex items-center gap-3">
            {usage && limits && (
              <div className="flex items-center gap-3 text-[11px] text-slate-500 dark:text-slate-400">
                <span>Bookings: <strong>{usage.booking_count || 0}</strong> / {limits.included_bookings || 150}</span>
                <span>Calls: <strong>{usage.call_minutes || 0}m</strong> / {limits.included_call_minutes || 350}m</span>
                <span>Doctors: <strong>{limits.active_doctors || 1}</strong> / {limits.max_doctors || 2}</span>
              </div>
            )}
            <Link
              to="/app/billing"
              className="text-[11px] font-bold text-blue-600 dark:text-blue-400 hover:underline inline-flex items-center gap-0.5"
            >
              Manage <ArrowUpRight size={11} />
            </Link>
          </div>
        </div>
      )}

      {evalStatus === 'past_due' && (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 rounded-2xl border border-amber-300 bg-amber-50 dark:bg-amber-950/40 dark:border-amber-800 text-amber-900 dark:text-amber-200 text-xs shadow-sm">
          <div className="flex items-start sm:items-center gap-3">
            <AlertTriangle size={18} className="text-amber-600 dark:text-amber-400 shrink-0 mt-0.5 sm:mt-0" />
            <div className="flex-1">
              <div className="font-bold text-sm">Payment Past Due</div>
              <p className="mt-0.5 text-amber-800 dark:text-amber-300">
                Your subscription renewal payment could not be processed. Historical appointments and patients remain accessible.
              </p>
            </div>
          </div>
          <Link
            to="/app/billing"
            className="shrink-0 px-3 py-1.5 rounded-xl bg-amber-600 hover:bg-amber-700 text-white font-bold text-xs inline-flex items-center gap-1 self-start sm:self-auto"
          >
            Update Plan <ArrowUpRight size={13} />
          </Link>
        </div>
      )}

      {evalStatus === 'canceled' && (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 rounded-2xl border border-slate-300 bg-slate-50 dark:bg-slate-800/90 dark:border-slate-700 text-slate-800 dark:text-slate-200 text-xs shadow-sm">
          <div className="flex items-start sm:items-center gap-3">
            <AlertCircle size={18} className="text-slate-500 dark:text-slate-400 shrink-0 mt-0.5 sm:mt-0" />
            <div className="flex-1">
              <div className="font-bold text-sm">Subscription Canceled</div>
              <p className="mt-0.5 text-slate-600 dark:text-slate-400">
                {subData?.evaluation?.cancel_at_period_end && subData?.evaluation?.active_until ? (
                  <>Your access remains active until <strong>{formatDate(subData.evaluation.active_until)}</strong>. After this date, your clinic will transition to read-only mode.</>
                ) : (
                  <>Your subscription is canceled. Your clinic is currently in read-only mode. All past appointments, patients, and analytics remain fully readable.</>
                )}
              </p>
            </div>
          </div>
          <Link
            to="/app/billing"
            className="shrink-0 px-3 py-1.5 rounded-xl bg-slate-800 dark:bg-slate-700 hover:bg-slate-900 text-white font-bold text-xs inline-flex items-center gap-1 self-start sm:self-auto"
          >
            Reactivate Plan <ArrowUpRight size={13} />
          </Link>
        </div>
      )}

      {evalStatus === 'expired' && (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 rounded-2xl border border-rose-300 bg-rose-50 dark:bg-rose-950/40 dark:border-rose-900 text-rose-900 dark:text-rose-200 text-xs shadow-sm">
          <div className="flex items-start sm:items-center gap-3">
            <Lock size={18} className="text-rose-600 dark:text-rose-400 shrink-0 mt-0.5 sm:mt-0" />
            <div className="flex-1">
              <div className="font-bold text-sm">Subscription Expired — Read-Only Mode</div>
              <p className="mt-0.5 text-rose-800 dark:text-rose-300">
                Your subscription has expired. All existing appointments and call history remain fully viewable. New bookings require an active subscription plan.
              </p>
            </div>
          </div>
          <Link
            to="/app/billing"
            className="shrink-0 px-3 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs inline-flex items-center gap-1 self-start sm:self-auto"
          >
            View Plans <ArrowUpRight size={13} />
          </Link>
        </div>
      )}
    </div>
  );
}
