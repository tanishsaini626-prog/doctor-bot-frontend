import { useState, useEffect } from 'react';
import {
  CreditCard,
  CheckCircle2,
  AlertTriangle,
  Clock,
  ShieldCheck,
  Lock,
  ArrowUpRight,
  Check,
  AlertCircle,
  HelpCircle,
  Calendar,
  PhoneCall,
  Users,
  MessageSquare,
  Sparkles,
  Loader2,
  X,
  FileText,
} from 'lucide-react';
import api from '../api';
import { useAuth } from '../AuthContext';

function formatDate(isoStr) {
  if (!isoStr) return null;
  try {
    const d = new Date(isoStr);
    return isNaN(d.getTime())
      ? null
      : d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
  } catch {
    return null;
  }
}

function formatTrialDays(trialEndsAt) {
  if (!trialEndsAt) return null;
  const diffMs = new Date(trialEndsAt).getTime() - Date.now();
  return Math.max(0, Math.ceil(diffMs / (24 * 60 * 60 * 1000)));
}

export default function Billing() {
  const { user } = useAuth();
  const isOwner = user?.role === 'clinic_owner' || user?.role === 'admin' || user?.role === 'platform_admin';

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [billingData, setBillingData] = useState(null);
  const [plans, setPlans] = useState([]);
  const [invoices, setInvoices] = useState([]);

  // Upgrade simulation modal state
  const [selectedPlan, setSelectedPlan] = useState(null);
  const [simulating, setSimulating] = useState(false);
  const [simulationResult, setSimulationResult] = useState(null);
  const [simulationError, setSimulationError] = useState(null);

  useEffect(() => {
    loadAllData();
  }, []);

  async function loadAllData() {
    setLoading(true);
    setError(null);
    try {
      const [subRes, plansRes, invRes] = await Promise.all([
        api.get('/api/billing/subscription'),
        api.get('/api/billing/plans').catch(() => ({ data: { plans: [] } })),
        api.get('/api/billing/invoices').catch(() => ({ data: { invoices: [] } })),
      ]);
      setBillingData(subRes.data);
      setPlans(plansRes.data?.plans || []);
      setInvoices(invRes.data?.invoices || []);
    } catch (err) {
      console.error('Failed to load billing data:', err);
      setError(err.userMessage || err.response?.data?.error || 'Could not load billing information.');
    } finally {
      setLoading(false);
    }
  }

  async function handleSimulateUpgrade() {
    if (!selectedPlan) return;
    setSimulating(true);
    setSimulationError(null);
    try {
      const res = await api.post('/api/billing/simulate-upgrade', {
        plan_id: selectedPlan.plan_id,
      });
      setSimulationResult(res.data);
    } catch (err) {
      console.error('Simulated upgrade request failed:', err);
      setSimulationError(err.userMessage || err.response?.data?.error || 'Simulation failed.');
    } finally {
      setSimulating(false);
    }
  }

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[400px] text-slate-500 dark:text-slate-400">
        <Loader2 className="w-8 h-8 animate-spin text-blue-600 mb-3" />
        <p className="text-sm font-medium">Loading subscription details and usage quotas...</p>
      </div>
    );
  }

  if (error && !billingData) {
    return (
      <div className="p-6 max-w-4xl mx-auto">
        <div className="p-5 rounded-2xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900 text-rose-800 dark:text-rose-200 flex items-start gap-3">
          <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
          <div className="flex-1">
            <h4 className="font-bold text-sm">Failed to Load Billing</h4>
            <p className="text-xs mt-1">{error}</p>
            <button
              onClick={loadAllData}
              className="mt-3 px-3 py-1.5 bg-rose-600 hover:bg-rose-700 text-white rounded-lg text-xs font-semibold"
            >
              Retry
            </button>
          </div>
        </div>
      </div>
    );
  }

  const subscription = billingData?.subscription;
  const evaluation = billingData?.evaluation;
  const currentPlan = billingData?.plan;
  const usage = billingData?.usage || {};
  const limits = billingData?.limits || {};
  const status = evaluation?.status || subscription?.status || 'trial';

  const trialDaysRemaining = formatTrialDays(evaluation?.trial_ends_at || subscription?.trial_ends_at);
  const periodEndFormatted = formatDate(subscription?.current_period_end);
  const periodStartFormatted = formatDate(subscription?.current_period_start);
  const trialEndFormatted = formatDate(evaluation?.trial_ends_at || subscription?.trial_ends_at);

  // Usage percentages
  const bookingLimit = limits.included_bookings || 150;
  const bookingUsed = usage.booking_count || 0;
  const bookingPct = Math.min(100, Math.round((bookingUsed / bookingLimit) * 100));

  const callLimit = limits.included_call_minutes || 350;
  const callUsed = usage.call_minutes || 0;
  const callPct = Math.min(100, Math.round((callUsed / callLimit) * 100));

  const doctorLimit = limits.max_doctors || 2;
  const doctorUsed = usage.doctor_count || 1;
  const doctorPct = Math.min(100, Math.round((doctorUsed / doctorLimit) * 100));

  const whatsappUsed = usage.whatsapp_count || 0;

  return (
    <div className="space-y-8 max-w-6xl mx-auto pb-12">
      {/* 1. Header & Demonstration Mode Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-blue-600 dark:text-blue-400 mb-1">
            <CreditCard size={20} />
            <span className="text-xs font-bold uppercase tracking-wider">Subscription & Quotas</span>
          </div>
          <h2 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            Billing & Usage
          </h2>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">
            Monitor real-time monthly usage, view plan quotas, and explore subscription options for {billingData?.clinicName || 'your clinic'}.
          </p>
        </div>

        <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-300 text-xs font-medium self-start sm:self-auto">
          <Sparkles size={14} className="text-emerald-600 dark:text-emerald-400" />
          <span>Demonstration Mode (₹0 Development Cost)</span>
        </div>
      </div>

      {/* Staff View-Only Banner */}
      {!isOwner && (
        <div className="p-3.5 rounded-2xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/60 text-amber-900 dark:text-amber-200 text-xs flex items-center gap-2.5">
          <Lock size={15} className="shrink-0 text-amber-600 dark:text-amber-400" />
          <span>
            <strong>View-Only Access:</strong> You are logged in as clinic staff. Only clinic owners can modify subscription plans or initiate upgrade requests.
          </span>
        </div>
      )}

      {/* 2. Current Plan & Status Card */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 p-6 rounded-3xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700/60 shadow-sm relative overflow-hidden">
          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-xl font-bold text-slate-900 dark:text-white">
                  {currentPlan?.name || 'Clinic Starter'}
                </h3>
                {status === 'trial' && (
                  <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-blue-100 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-800">
                    14-Day Free Trial
                  </span>
                )}
                {status === 'active' && (
                  <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800">
                    Active Plan
                  </span>
                )}
                {status === 'past_due' && (
                  <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-amber-100 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300 border border-amber-200 dark:border-amber-800">
                    Past Due
                  </span>
                )}
                {status === 'canceled' && (
                  <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-slate-100 dark:bg-slate-700 text-slate-700 dark:text-slate-300 border border-slate-300">
                    Canceled
                  </span>
                )}
                {status === 'expired' && (
                  <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-rose-100 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-800">
                    Expired — Read-Only
                  </span>
                )}
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                Standard monthly subscription for private clinics in India.
              </p>
            </div>

            <div className="text-left sm:text-right">
              <div className="text-2xl font-extrabold text-slate-900 dark:text-white">
                ₹{(currentPlan?.price_inr || 1499).toLocaleString('en-IN')}
                <span className="text-xs font-medium text-slate-500 dark:text-slate-400">/month</span>
              </div>
              <div className="text-[11px] text-slate-400 mt-0.5">
                Billed monthly in INR
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mt-6 pt-6 border-t border-slate-100 dark:border-slate-700/60">
            <div>
              <div className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">
                {status === 'trial' ? 'Trial Status' : 'Billing Cycle'}
              </div>
              <div className="text-sm font-semibold text-slate-800 dark:text-slate-200 mt-0.5">
                {status === 'trial' ? (
                  trialDaysRemaining !== null ? `${trialDaysRemaining} days remaining` : 'Active'
                ) : (
                  billingData?.currentBillingMonth || 'Current Month'
                )}
              </div>
              {status === 'trial' && trialEndFormatted && (
                <div className="text-[11px] text-slate-400 mt-0.5">Ends on {trialEndFormatted}</div>
              )}
              {status !== 'trial' && periodStartFormatted && (
                <div className="text-[11px] text-slate-400 mt-0.5">Started {periodStartFormatted}</div>
              )}
            </div>

            <div>
              <div className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">
                {status === 'trial' ? 'Next Action' : 'Next Renewal'}
              </div>
              <div className="text-sm font-semibold text-slate-800 dark:text-slate-200 mt-0.5">
                {status === 'trial'
                  ? 'Upgrade after trial'
                  : periodEndFormatted || 'Automatic Renewal'}
              </div>
              <div className="text-[11px] text-slate-400 mt-0.5">
                {status === 'expired' ? 'New bookings paused' : 'Cancel anytime before renewal'}
              </div>
            </div>

            <div>
              <div className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">
                Payment Provider
              </div>
              <div className="text-sm font-semibold text-slate-800 dark:text-slate-200 mt-0.5 flex items-center gap-1.5">
                <ShieldCheck size={14} className="text-emerald-500" />
                <span>Local Sandbox (₹0)</span>
              </div>
              <div className="text-[11px] text-slate-400 mt-0.5">
                Simulated provider
              </div>
            </div>
          </div>
        </div>

        {/* Quick Upgrade Callout */}
        <div className="p-6 rounded-3xl bg-gradient-to-br from-blue-600 to-indigo-700 text-white shadow-lg shadow-blue-500/10 flex flex-col justify-between">
          <div>
            <div className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-white/20 text-white text-[10px] font-bold uppercase tracking-wider mb-3">
              Growth Plan Available
            </div>
            <h4 className="text-lg font-bold">Need more call minutes or doctors?</h4>
            <p className="text-xs text-blue-100 mt-2 leading-relaxed">
              Upgrade to the Growth Plan for 750 voice minutes, 350 monthly bookings, up to 5 doctors, and priority support.
            </p>
          </div>

          <div className="mt-6 pt-4 border-t border-white/10">
            <a
              href="#plans-section"
              className="inline-flex items-center justify-center gap-2 w-full py-2.5 px-4 rounded-xl bg-white text-blue-700 text-xs font-bold hover:bg-blue-50 transition-colors shadow-sm"
            >
              Compare Plans & Simulate <ArrowUpRight size={14} />
            </a>
          </div>
        </div>
      </div>

      {/* 3. Real-Time Usage & Quotas */}
      <div>
        <div className="mb-4">
          <h3 className="text-lg font-bold text-slate-900 dark:text-white">
            Current Billing Month Usage ({billingData?.currentBillingMonth || 'Current'})
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Usage counters are recorded authoritatively by the backend. Once limits are reached, atomic quotas protect from overbooking.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {/* Card 1: Bookings */}
          <div className="p-5 rounded-2xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700/60 shadow-sm">
            <div className="flex items-center justify-between text-slate-500 dark:text-slate-400 text-xs mb-2">
              <span className="font-semibold flex items-center gap-1.5">
                <Calendar size={14} className="text-blue-500" /> Appointments
              </span>
              <span className={`text-[11px] font-bold px-1.5 py-0.5 rounded ${bookingPct >= 90 ? 'bg-rose-100 text-rose-700' : 'bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300'}`}>
                {bookingPct}%
              </span>
            </div>
            <div className="text-2xl font-extrabold text-slate-900 dark:text-white">
              {bookingUsed}{' '}
              <span className="text-xs font-medium text-slate-400">/ {bookingLimit}</span>
            </div>
            <div className="w-full bg-slate-100 dark:bg-slate-700 h-2 rounded-full overflow-hidden mt-3">
              <div
                className={`h-full transition-all duration-300 ${bookingPct >= 90 ? 'bg-rose-500' : bookingPct >= 75 ? 'bg-amber-500' : 'bg-blue-600'}`}
                style={{ width: `${bookingPct}%` }}
              />
            </div>
            <div className="flex items-center justify-between text-[11px] text-slate-400 mt-2">
              <span>{Math.max(0, bookingLimit - bookingUsed)} remaining</span>
              <span>Reset monthly</span>
            </div>
          </div>

          {/* Card 2: Voice Minutes */}
          <div className="p-5 rounded-2xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700/60 shadow-sm">
            <div className="flex items-center justify-between text-slate-500 dark:text-slate-400 text-xs mb-2">
              <span className="font-semibold flex items-center gap-1.5">
                <PhoneCall size={14} className="text-indigo-500" /> Voice Minutes
              </span>
              <span className={`text-[11px] font-bold px-1.5 py-0.5 rounded ${callPct >= 90 ? 'bg-rose-100 text-rose-700' : 'bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300'}`}>
                {callPct}%
              </span>
            </div>
            <div className="text-2xl font-extrabold text-slate-900 dark:text-white">
              {callUsed}m{' '}
              <span className="text-xs font-medium text-slate-400">/ {callLimit}m</span>
            </div>
            <div className="w-full bg-slate-100 dark:bg-slate-700 h-2 rounded-full overflow-hidden mt-3">
              <div
                className={`h-full transition-all duration-300 ${callPct >= 90 ? 'bg-rose-500' : callPct >= 75 ? 'bg-amber-500' : 'bg-indigo-600'}`}
                style={{ width: `${callPct}%` }}
              />
            </div>
            <div className="flex items-center justify-between text-[11px] text-slate-400 mt-2">
              <span>{Math.max(0, callLimit - callUsed)}m remaining</span>
              <span>Browser demo: ₹0</span>
            </div>
          </div>

          {/* Card 3: Doctor Seats */}
          <div className="p-5 rounded-2xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700/60 shadow-sm">
            <div className="flex items-center justify-between text-slate-500 dark:text-slate-400 text-xs mb-2">
              <span className="font-semibold flex items-center gap-1.5">
                <Users size={14} className="text-emerald-500" /> Doctors Active
              </span>
              <span className="text-[11px] font-bold px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300">
                {doctorPct}%
              </span>
            </div>
            <div className="text-2xl font-extrabold text-slate-900 dark:text-white">
              {doctorUsed}{' '}
              <span className="text-xs font-medium text-slate-400">/ {doctorLimit}</span>
            </div>
            <div className="w-full bg-slate-100 dark:bg-slate-700 h-2 rounded-full overflow-hidden mt-3">
              <div
                className="h-full bg-emerald-500 transition-all duration-300"
                style={{ width: `${doctorPct}%` }}
              />
            </div>
            <div className="flex items-center justify-between text-[11px] text-slate-400 mt-2">
              <span>{Math.max(0, doctorLimit - doctorUsed)} slots left</span>
              <span>Individual schedules</span>
            </div>
          </div>

          {/* Card 4: WhatsApp Usage */}
          <div className="p-5 rounded-2xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700/60 shadow-sm">
            <div className="flex items-center justify-between text-slate-500 dark:text-slate-400 text-xs mb-2">
              <span className="font-semibold flex items-center gap-1.5">
                <MessageSquare size={14} className="text-emerald-600" /> WhatsApp Alerts
              </span>
              <span className="text-[10px] font-semibold text-slate-400">Tracked</span>
            </div>
            <div className="text-2xl font-extrabold text-slate-900 dark:text-white">
              {whatsappUsed}{' '}
              <span className="text-xs font-medium text-slate-400">sent</span>
            </div>
            <div className="w-full bg-slate-100 dark:bg-slate-700 h-2 rounded-full overflow-hidden mt-3">
              <div className="h-full bg-emerald-400 w-1/3" />
            </div>
            <div className="flex items-center justify-between text-[11px] text-slate-400 mt-2">
              <span className="text-slate-400 italic">Limit: Not configured</span>
              <span>Authoritative</span>
            </div>
          </div>
        </div>

        {/* Warning if any metric is high */}
        {(bookingPct >= 80 || callPct >= 80) && (
          <div className="mt-4 p-3.5 rounded-2xl bg-amber-50 dark:bg-amber-950/40 border border-amber-300 dark:border-amber-800 text-xs text-amber-900 dark:text-amber-200 flex items-center gap-2.5">
            <AlertTriangle size={16} className="text-amber-600 dark:text-amber-400 shrink-0" />
            <span>
              <strong>Quota Warning:</strong> Your clinic is nearing or has reached 80% of its monthly booking or call-minute limit. Consider simulating an upgrade to Growth Plan to avoid booking interruption.
            </span>
          </div>
        )}
      </div>

      {/* 4. Plan Comparison & Upgrade Section */}
      <div id="plans-section" className="scroll-mt-6">
        <div className="mb-4">
          <h3 className="text-lg font-bold text-slate-900 dark:text-white">
            Available Subscription Plans
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Compare plans tailored for outpatient clinics in India. Prices and feature allowances are enforced server-side.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {plans.map((p) => {
            const isCurrent = currentPlan?.plan_id === p.plan_id;
            return (
              <div
                key={p.plan_id}
                className={`p-6 sm:p-7 rounded-3xl bg-white dark:bg-slate-800 border transition-all relative flex flex-col justify-between ${
                  isCurrent
                    ? 'border-blue-500 ring-2 ring-blue-500/20 shadow-md'
                    : 'border-slate-200 dark:border-slate-700/60 shadow-sm hover:border-slate-300'
                }`}
              >
                {isCurrent && (
                  <div className="absolute top-4 right-4 px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-blue-100 dark:bg-blue-950 text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-800">
                    Your Current Plan
                  </div>
                )}

                <div>
                  <h4 className="text-xl font-bold text-slate-900 dark:text-white">
                    {p.name}
                  </h4>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                    {p.plan_id === 'starter_1499'
                      ? 'Ideal for solo practitioners and small local clinics.'
                      : 'Built for multi-doctor clinics with high call volume.'}
                  </p>

                  <div className="mt-5 pb-5 border-b border-slate-100 dark:border-slate-700/60">
                    <span className="text-3xl font-extrabold text-slate-900 dark:text-white">
                      ₹{p.price_inr.toLocaleString('en-IN')}
                    </span>
                    <span className="text-xs text-slate-400 font-medium"> / month</span>
                  </div>

                  <ul className="space-y-3 mt-5 text-xs text-slate-600 dark:text-slate-300">
                    <li className="flex items-center gap-2.5">
                      <CheckCircle2 size={15} className="text-emerald-500 shrink-0" />
                      <span>
                        <strong>{p.included_bookings}</strong> monthly appointment bookings
                      </span>
                    </li>
                    <li className="flex items-center gap-2.5">
                      <CheckCircle2 size={15} className="text-emerald-500 shrink-0" />
                      <span>
                        <strong>{p.included_call_minutes}</strong> Hindi/Hinglish voice call minutes
                      </span>
                    </li>
                    <li className="flex items-center gap-2.5">
                      <CheckCircle2 size={15} className="text-emerald-500 shrink-0" />
                      <span>
                        Up to <strong>{p.max_doctors}</strong> doctor profiles with working hours
                      </span>
                    </li>
                    <li className="flex items-center gap-2.5">
                      <CheckCircle2 size={15} className="text-emerald-500 shrink-0" />
                      <span>Local browser AI receptionist simulation included (₹0)</span>
                    </li>
                    <li className="flex items-center gap-2.5">
                      <CheckCircle2 size={15} className="text-emerald-500 shrink-0" />
                      <span>WhatsApp patient booking alert notifications</span>
                    </li>
                    <li className="flex items-center gap-2.5">
                      <CheckCircle2 size={15} className="text-emerald-500 shrink-0" />
                      <span>Patient records directory and call log history</span>
                    </li>
                    {p.plan_id === 'growth_2499' && (
                      <>
                        <li className="flex items-center gap-2.5">
                          <CheckCircle2 size={15} className="text-emerald-500 shrink-0" />
                          <span>Custom clinic voice greeting support</span>
                        </li>
                        <li className="flex items-center gap-2.5">
                          <CheckCircle2 size={15} className="text-emerald-500 shrink-0" />
                          <span>Priority clinic customer support</span>
                        </li>
                      </>
                    )}
                  </ul>
                </div>

                <div className="mt-8 pt-4">
                  {isCurrent ? (
                    <button
                      disabled
                      className="w-full py-2.5 px-4 rounded-xl bg-slate-100 dark:bg-slate-700/50 text-slate-400 dark:text-slate-500 text-xs font-bold cursor-default"
                    >
                      Active Plan
                    </button>
                  ) : (
                    <button
                      onClick={() => {
                        setSelectedPlan(p);
                        setSimulationResult(null);
                        setSimulationError(null);
                      }}
                      disabled={!isOwner}
                      className={`w-full py-2.5 px-4 rounded-xl text-xs font-bold transition-all shadow-sm ${
                        isOwner
                          ? 'bg-blue-600 hover:bg-blue-700 text-white shadow-blue-500/20'
                          : 'bg-slate-100 text-slate-400 dark:bg-slate-700 cursor-not-allowed'
                      }`}
                    >
                      {isOwner ? `Simulate Upgrade to ${p.name}` : 'Owner Permission Required'}
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* 5. Billing History Section */}
      <div>
        <div className="mb-4">
          <h3 className="text-lg font-bold text-slate-900 dark:text-white">
            Billing History & Invoices
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            View transaction references, invoices, and past subscription payments.
          </p>
        </div>

        {invoices.length === 0 ? (
          <div className="p-8 rounded-3xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700/60 text-center shadow-sm">
            <div className="w-12 h-12 rounded-2xl bg-slate-100 dark:bg-slate-700/60 flex items-center justify-center mx-auto text-slate-400 mb-3">
              <FileText size={22} />
            </div>
            <h4 className="text-sm font-bold text-slate-700 dark:text-slate-200">
              No billing history yet.
            </h4>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 max-w-md mx-auto">
              Invoices will appear here once subscription renewals or charges occur. Demonstrations in local mode do not generate live invoices.
            </p>
          </div>
        ) : (
          <div className="rounded-3xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700/60 shadow-sm overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 dark:bg-slate-700/50 text-slate-500 dark:text-slate-400 border-b border-slate-200 dark:border-slate-700">
                  <tr>
                    <th className="py-3 px-4 font-semibold">Invoice Number</th>
                    <th className="py-3 px-4 font-semibold">Date</th>
                    <th className="py-3 px-4 font-semibold">Plan</th>
                    <th className="py-3 px-4 font-semibold">Amount</th>
                    <th className="py-3 px-4 font-semibold">Status</th>
                    <th className="py-3 px-4 font-semibold">Reference</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-700">
                  {invoices.map((inv) => (
                    <tr key={inv._id || inv.invoice_number} className="hover:bg-slate-50 dark:hover:bg-slate-700/30">
                      <td className="py-3 px-4 font-mono font-medium text-slate-800 dark:text-slate-200">
                        {inv.invoice_number}
                      </td>
                      <td className="py-3 px-4 text-slate-600 dark:text-slate-300">
                        {formatDate(inv.issued_at || inv.createdAt)}
                      </td>
                      <td className="py-3 px-4 text-slate-800 dark:text-slate-200 font-medium">
                        {inv.plan_name || inv.plan_id}
                      </td>
                      <td className="py-3 px-4 font-semibold text-slate-900 dark:text-white">
                        ₹{(inv.amount_inr || 0).toLocaleString('en-IN')}
                      </td>
                      <td className="py-3 px-4">
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                            inv.status === 'paid'
                              ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300'
                              : 'bg-amber-100 text-amber-700 dark:bg-amber-950 dark:text-amber-300'
                          }`}
                        >
                          {inv.status}
                        </span>
                      </td>
                      <td className="py-3 px-4 font-mono text-slate-400 text-[11px]">
                        {inv.transaction_ref || 'Demo'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>

      {/* 6. Upgrade Simulation Modal */}
      {selectedPlan && (
        <div className="fixed inset-0 bg-slate-950/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-800 rounded-3xl max-w-lg w-full p-6 sm:p-7 shadow-2xl relative border border-slate-200 dark:border-slate-700">
            <button
              onClick={() => {
                setSelectedPlan(null);
                setSimulationResult(null);
                setSimulationError(null);
              }}
              className="absolute top-5 right-5 text-slate-400 hover:text-slate-600 dark:hover:text-white rounded-lg p-1"
              aria-label="Close"
            >
              <X size={20} />
            </button>

            <div className="mb-4">
              <div className="flex items-center gap-2 text-blue-600 dark:text-blue-400 mb-1">
                <Sparkles size={18} />
                <span className="text-xs font-bold uppercase tracking-wider">Simulated Plan Upgrade</span>
              </div>
              <h3 className="text-xl font-bold text-slate-900 dark:text-white">
                Upgrade to {selectedPlan.name}
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Review the proposed plan parameters below.
              </p>
            </div>

            {simulationResult ? (
              <div className="space-y-4">
                <div className="p-4 rounded-2xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-xs text-emerald-800 dark:text-emerald-200">
                  <div className="flex items-center gap-2 font-bold text-sm mb-1">
                    <CheckCircle2 size={16} className="text-emerald-600 dark:text-emerald-400 shrink-0" />
                    <span>Simulated Request Confirmed</span>
                  </div>
                  <p>{simulationResult.message}</p>
                  <p className="mt-1 text-[11px] text-emerald-700 dark:text-emerald-300 italic">
                    {simulationResult.note}
                  </p>
                </div>

                <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-700/40 text-xs space-y-1.5">
                  <div className="flex justify-between">
                    <span className="text-slate-500">Current Plan:</span>
                    <span className="font-semibold text-slate-800 dark:text-slate-200">{simulationResult.currentPlan?.name}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Selected Target:</span>
                    <span className="font-semibold text-slate-800 dark:text-slate-200">{simulationResult.targetPlan?.name}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Proposed Monthly Price:</span>
                    <span className="font-bold text-slate-900 dark:text-white">₹{simulationResult.proposedPriceInr?.toLocaleString('en-IN')}</span>
                  </div>
                </div>

                <button
                  onClick={() => {
                    setSelectedPlan(null);
                    setSimulationResult(null);
                  }}
                  className="w-full py-2.5 px-4 rounded-xl bg-slate-800 dark:bg-slate-700 hover:bg-slate-900 text-white text-xs font-bold transition-colors"
                >
                  Done
                </button>
              </div>
            ) : (
              <div className="space-y-4">
                <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-700/40 border border-slate-200 dark:border-slate-600 space-y-2 text-xs">
                  <div className="flex items-center justify-between pb-2 border-b border-slate-200 dark:border-slate-600">
                    <span className="text-slate-500 dark:text-slate-400">Current Plan</span>
                    <span className="font-bold text-slate-800 dark:text-slate-200">{currentPlan?.name || 'Clinic Starter'}</span>
                  </div>
                  <div className="flex items-center justify-between pb-2 border-b border-slate-200 dark:border-slate-600">
                    <span className="text-slate-500 dark:text-slate-400">Target Plan</span>
                    <span className="font-bold text-blue-600 dark:text-blue-400">{selectedPlan.name}</span>
                  </div>
                  <div className="flex items-center justify-between pb-2 border-b border-slate-200 dark:border-slate-600">
                    <span className="text-slate-500 dark:text-slate-400">Proposed Monthly Fee</span>
                    <span className="font-extrabold text-slate-900 dark:text-white">₹{selectedPlan.price_inr.toLocaleString('en-IN')}/mo</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-slate-500 dark:text-slate-400">New Allowances</span>
                    <span className="font-semibold text-slate-800 dark:text-slate-200">
                      {selectedPlan.included_bookings} bookings • {selectedPlan.included_call_minutes}m voice
                    </span>
                  </div>
                </div>

                {/* Demonstration Mode Warning */}
                <div className="p-3.5 rounded-2xl bg-blue-50 dark:bg-blue-950/40 border border-blue-200 dark:border-blue-900 text-xs text-blue-800 dark:text-blue-200 flex items-start gap-2.5">
                  <HelpCircle size={16} className="text-blue-600 dark:text-blue-400 shrink-0 mt-0.5" />
                  <div>
                    <strong>Demonstration Guarantee:</strong> Real payment gateways are not connected in this phase. Confirming this request will test the simulation workflow at ₹0 cost without activating charges.
                  </div>
                </div>

                {simulationError && (
                  <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs">
                    {simulationError}
                  </div>
                )}

                <div className="flex items-center justify-end gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() => setSelectedPlan(null)}
                    disabled={simulating}
                    className="px-4 py-2.5 rounded-xl border border-slate-300 dark:border-slate-600 text-slate-600 dark:text-slate-300 text-xs font-semibold hover:bg-slate-100 dark:hover:bg-slate-700"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={handleSimulateUpgrade}
                    disabled={simulating}
                    className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold shadow-md shadow-blue-500/20 disabled:opacity-50"
                  >
                    {simulating ? <Loader2 size={14} className="animate-spin" /> : null}
                    Confirm Simulated Upgrade
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
