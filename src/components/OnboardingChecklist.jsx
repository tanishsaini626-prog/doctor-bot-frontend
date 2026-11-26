import { useState, useEffect, useCallback } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  CheckCircle2,
  Circle,
  Building2,
  Stethoscope,
  Bot,
  ArrowRight,
  Sparkles,
  AlertCircle,
  Loader2,
  ChevronDown,
  ChevronUp,
  Info,
} from 'lucide-react';
import api from '../api';
import { useAuth } from '../AuthContext';

const DAYS = [
  { day: 1, short: 'Mon' },
  { day: 2, short: 'Tue' },
  { day: 3, short: 'Wed' },
  { day: 4, short: 'Thu' },
  { day: 5, short: 'Fri' },
  { day: 6, short: 'Sat' },
  { day: 0, short: 'Sun' },
];

function computeTrialDaysLeft(subData) {
  const trialEnd = subData?.subscription?.trial_ends_at;
  if (!trialEnd) return null;
  const diffMs = new Date(trialEnd).getTime() - Date.now();
  return Math.max(0, Math.ceil(diffMs / (24 * 60 * 60 * 1000)));
}

export default function OnboardingChecklist({ appointmentsCount = 0 }) {
  const { user } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const isOwner = user?.role === 'clinic_owner' || user?.role === 'admin';
  const isWelcome = searchParams.get('welcome') === '1';

  const [loading, setLoading] = useState(true);
  const [clinic, setClinic] = useState(null);
  const [doctors, setDoctors] = useState([]);
  const [subscription, setSubscription] = useState(null);
  const [expanded, setExpanded] = useState(isWelcome);
  const [dismissed, setDismissed] = useState(false);

  // Step 1 inline form state
  const [clinicForm, setClinicForm] = useState({ name: '', phone: '', greeting_text: '' });
  const [savingClinic, setSavingClinic] = useState(false);
  const [clinicMsg, setClinicMsg] = useState(null);

  // Step 2 inline form state
  const [docForm, setDocForm] = useState({
    name: '',
    specialty: 'General Physician',
    days: [1, 2, 3, 4, 5, 6],
    start_time: '09:00',
    end_time: '18:00',
  });
  const [savingDoc, setSavingDoc] = useState(false);
  const [docMsg, setDocMsg] = useState(null);

  const loadOnboardingData = useCallback(async () => {
    if (!isOwner) {
      setLoading(false);
      return;
    }
    try {
      setLoading(true);
      const [clinicRes, doctorsRes, subRes] = await Promise.all([
        api.get('/api/clinic'),
        api.get('/api/doctors'),
        api.get('/api/subscription').catch(() => ({ data: null })),
      ]);
      const c = clinicRes.data || null;
      const d = Array.isArray(doctorsRes.data) ? doctorsRes.data : [];
      setClinic(c);
      setDoctors(d);
      setSubscription(subRes.data || null);

      if (c) {
        setClinicForm({
          name: c.name || '',
          phone: c.phone || '',
          greeting_text:
            c.greeting_text ||
            `नमस्ते! मैं ${c.name || 'हमारे क्लिनिक'} से बोल रही हूँ। अपॉइंटमेंट बुक करने के लिए कृपया अपना पूरा नाम बताइए।`,
        });
      }
    } catch {
      // Non-blocking: normal dashboard continues to function even if onboarding data fails
    } finally {
      setLoading(false);
    }
  }, [isOwner]);

  useEffect(() => {
    loadOnboardingData();
  }, [loadOnboardingData]);

  // Only clinic owners / admins see the setup checklist
  if (!isOwner || loading || !clinic) return null;

  // Backend-derived completion (never relies on localStorage)
  const phoneDigits = String(clinic.phone || '').replace(/\D/g, '');
  const hasCustomGreeting =
    Boolean(clinic.greeting_text && clinic.greeting_text.trim().length >= 10) &&
    (String(clinic.name || '').toLowerCase().includes('sharma') ||
      !String(clinic.greeting_text).includes('डॉ. शर्मा क्लिनिक'));
  const step1Done = Boolean(clinic.name && clinic.name.trim().length >= 2 && phoneDigits.length >= 10 && hasCustomGreeting);

  const activeDoctors = doctors.filter((d) => d.active !== false);
  const step2Done =
    activeDoctors.length >= 1 &&
    activeDoctors.some((d) => Array.isArray(d.working_hours) && d.working_hours.length > 0);

  const step3Done = Boolean(clinic.onboarding_demo_completed_at) || appointmentsCount > 0;

  const completedCount = [step1Done, step2Done, step3Done].filter(Boolean).length;
  const allDone = completedCount === 3;

  // Existing clinics with appointments (and not arriving via ?welcome=1) are not forced through onboarding
  const isExistingActiveClinic = !isWelcome && (allDone || appointmentsCount > 0);
  if (dismissed || (isExistingActiveClinic && !expanded)) {
    if (allDone) return null;
    return (
      <div className="flex items-center justify-between rounded-2xl border border-slate-200 dark:border-slate-700/60 bg-white dark:bg-slate-800 px-4 py-3 text-xs shadow-sm">
        <div className="flex items-center gap-2 text-slate-600 dark:text-slate-300">
          <Sparkles size={15} className="text-blue-600 dark:text-blue-400" />
          <span>Clinic setup progress: <strong>{completedCount}/3 steps completed</strong></span>
        </div>
        <button
          onClick={() => { setDismissed(false); setExpanded(true); }}
          className="font-semibold text-blue-600 dark:text-blue-400 hover:underline inline-flex items-center gap-1"
        >
          Open Setup Guide <ChevronDown size={14} />
        </button>
      </div>
    );
  }

  const trialDaysLeft = computeTrialDaysLeft(subscription);
  const isTrial = subscription?.subscription?.status === 'trial';

  function applyPersonalizedGreeting() {
    const label = (clinicForm.name || clinic.name || 'हमारे क्लिनिक').trim();
    setClinicForm((prev) => ({
      ...prev,
      greeting_text: `नमस्ते! मैं ${label} से बोल रही हूँ। अपॉइंटमेंट बुक करने के लिए कृपया अपना पूरा नाम बताइए।`,
    }));
  }

  async function handleSaveClinic(e) {
    e.preventDefault();
    setClinicMsg(null);
    if (clinicForm.name.trim().length < 2) {
      return setClinicMsg({ type: 'error', text: 'Clinic name must be at least 2 characters.' });
    }
    if (clinicForm.phone.replace(/\D/g, '').length < 10) {
      return setClinicMsg({ type: 'error', text: 'Please enter a valid 10-digit clinic phone number.' });
    }
    if (!clinicForm.greeting_text.trim()) {
      return setClinicMsg({ type: 'error', text: 'Hindi greeting message cannot be empty.' });
    }

    try {
      setSavingClinic(true);
      const { data } = await api.patch('/api/clinic', {
        name: clinicForm.name.trim(),
        phone: clinicForm.phone.trim(),
        greeting_text: clinicForm.greeting_text.trim(),
      });
      if (data) setClinic(data);
      setClinicMsg({ type: 'success', text: 'Clinic profile saved!' });
    } catch (err) {
      setClinicMsg({ type: 'error', text: err.userMessage || err.response?.data?.error || 'Could not save clinic profile.' });
    } finally {
      setSavingClinic(false);
    }
  }

  function toggleDocDay(dayNum) {
    setDocForm((prev) => ({
      ...prev,
      days: prev.days.includes(dayNum) ? prev.days.filter((d) => d !== dayNum) : [...prev.days, dayNum],
    }));
  }

  async function handleAddDoctor(e) {
    e.preventDefault();
    setDocMsg(null);
    if (!docForm.name.trim()) {
      return setDocMsg({ type: 'error', text: 'Please enter the doctor name.' });
    }
    if (!docForm.days.length) {
      return setDocMsg({ type: 'error', text: 'Select at least one working day.' });
    }
    if (!docForm.start_time || !docForm.end_time || docForm.start_time >= docForm.end_time) {
      return setDocMsg({ type: 'error', text: 'Start time must be earlier than end time.' });
    }

    try {
      setSavingDoc(true);
      await api.post('/api/doctors', {
        name: docForm.name.trim(),
        specialty: (docForm.specialty || 'General Physician').trim(),
        slot_minutes: 15,
        active: true,
        working_hours: docForm.days.map((day) => ({
          day,
          start: docForm.start_time,
          end: docForm.end_time,
        })),
      });
      setDocForm((prev) => ({ ...prev, name: '' }));
      setDocMsg({ type: 'success', text: 'Doctor & schedule saved!' });
      await loadOnboardingData();
    } catch (err) {
      setDocMsg({ type: 'error', text: err.userMessage || err.response?.data?.error || 'Could not add doctor.' });
    } finally {
      setSavingDoc(false);
    }
  }

  function handleDismiss() {
    setDismissed(true);
    setExpanded(false);
    if (isWelcome) {
      searchParams.delete('welcome');
      setSearchParams(searchParams, { replace: true });
    }
  }

  return (
    <div className="bg-white dark:bg-slate-800 rounded-2xl border border-blue-200/80 dark:border-blue-900/50 shadow-sm overflow-hidden">
      {/* Header */}
      <div className="bg-gradient-to-r from-blue-600 to-indigo-600 px-5 py-4 text-white flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="text-base sm:text-lg font-bold">
              {isWelcome ? `Welcome to MediBot, ${clinic.name}!` : `Clinic Setup Checklist`}
            </h3>
            {isTrial && (
              <span className="text-[11px] font-semibold bg-white/20 px-2.5 py-0.5 rounded-full">
                14-Day Free Trial{trialDaysLeft !== null ? ` · ${trialDaysLeft}d left` : ''}
              </span>
            )}
          </div>
          <p className="text-xs text-blue-100 mt-1">
            Complete these 3 quick steps to try your Hindi/Hinglish browser AI receptionist demo.
          </p>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          <div className="text-right">
            <div className="text-xs font-bold">{completedCount} of 3 done</div>
            <div className="w-28 h-1.5 bg-white/25 rounded-full mt-1 overflow-hidden">
              <div
                className="h-full bg-emerald-300 rounded-full transition-all"
                style={{ width: `${Math.round((completedCount / 3) * 100)}%` }}
              />
            </div>
          </div>
          <button
            type="button"
            onClick={handleDismiss}
            className="text-xs font-medium bg-white/15 hover:bg-white/25 px-2.5 py-1.5 rounded-lg inline-flex items-center gap-1"
            title="Hide setup guide"
          >
            Hide <ChevronUp size={14} />
          </button>
        </div>
      </div>

      {/* Honest trial & demo scope notice */}
      <div className="px-5 py-2.5 bg-blue-50/70 dark:bg-blue-950/30 border-b border-blue-100 dark:border-slate-700/60 flex items-start gap-2 text-xs text-blue-900 dark:text-blue-200">
        <Info size={14} className="shrink-0 mt-0.5 text-blue-600 dark:text-blue-400" />
        <span>
          Your 14-day free trial lets you configure your clinic and test the <strong>local browser AI receptionist</strong> at ₹0 extra cost. Connecting a real clinic phone number for live patient calls is a separate setup step.
        </span>
      </div>

      {/* 3 Steps */}
      <div className="divide-y divide-slate-100 dark:divide-slate-700/60">
        {/* STEP 1: Clinic Profile */}
        <div className="p-5">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-start gap-3">
              {step1Done ? (
                <CheckCircle2 size={20} className="text-emerald-500 shrink-0 mt-0.5" />
              ) : (
                <Circle size={20} className="text-slate-300 dark:text-slate-600 shrink-0 mt-0.5" />
              )}
              <div>
                <div className="flex items-center gap-2">
                  <Building2 size={15} className="text-blue-600 dark:text-blue-400" />
                  <h4 className="text-sm font-bold text-slate-800 dark:text-white">
                    Step 1 — Clinic Profile &amp; Hindi Greeting
                  </h4>
                  {step1Done && (
                    <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-emerald-100 dark:bg-emerald-900/40 text-emerald-700 dark:text-emerald-300">
                      Completed
                    </span>
                  )}
                </div>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  Confirm your clinic name, phone number, and the Hindi greeting patients hear first.
                </p>
              </div>
            </div>
            <Link
              to="/app/settings"
              className="text-xs font-semibold text-blue-600 dark:text-blue-400 hover:underline shrink-0"
            >
              Full Settings
            </Link>
          </div>

          {!step1Done && (
            <form onSubmit={handleSaveClinic} className="mt-4 ml-8 space-y-3 max-w-2xl">
              {clinicMsg && (
                <div className={`p-2.5 rounded-xl text-xs flex items-center gap-2 border ${
                  clinicMsg.type === 'success'
                    ? 'bg-emerald-50 dark:bg-emerald-950/30 border-emerald-200 dark:border-emerald-800 text-emerald-700 dark:text-emerald-300'
                    : 'bg-rose-50 dark:bg-rose-950/30 border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300'
                }`}>
                  {clinicMsg.type === 'success' ? <CheckCircle2 size={14} /> : <AlertCircle size={14} />}
                  <span>{clinicMsg.text}</span>
                </div>
              )}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">Clinic Name *</label>
                  <input
                    type="text"
                    required
                    value={clinicForm.name}
                    onChange={(e) => setClinicForm({ ...clinicForm, name: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl text-xs text-slate-800 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">Clinic Phone *</label>
                  <input
                    type="tel"
                    required
                    value={clinicForm.phone}
                    onChange={(e) => setClinicForm({ ...clinicForm, phone: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl text-xs text-slate-800 dark:text-white"
                  />
                </div>
              </div>
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300">Hindi Greeting Message *</label>
                  <button
                    type="button"
                    onClick={applyPersonalizedGreeting}
                    className="text-[11px] font-semibold text-blue-600 dark:text-blue-400 hover:underline inline-flex items-center gap-1"
                  >
                    <Sparkles size={11} /> Personalize for my clinic
                  </button>
                </div>
                <textarea
                  rows={2}
                  required
                  value={clinicForm.greeting_text}
                  onChange={(e) => setClinicForm({ ...clinicForm, greeting_text: e.target.value })}
                  className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl text-xs text-slate-800 dark:text-white"
                />
              </div>
              <button
                type="submit"
                disabled={savingClinic}
                className="inline-flex items-center gap-1.5 bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold px-4 py-2 rounded-xl disabled:opacity-50"
              >
                {savingClinic && <Loader2 size={13} className="animate-spin" />}
                {savingClinic ? 'Saving...' : 'Save Clinic Profile'}
              </button>
            </form>
          )}
        </div>

        {/* STEP 2: Doctor Setup */}
        <div className="p-5">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-start gap-3">
              {step2Done ? (
                <CheckCircle2 size={20} className="text-emerald-500 shrink-0 mt-0.5" />
              ) : (
                <Circle size={20} className="text-slate-300 dark:text-slate-600 shrink-0 mt-0.5" />
              )}
              <div>
                <div className="flex items-center gap-2">
                  <Stethoscope size={15} className="text-blue-600 dark:text-blue-400" />
                  <h4 className="text-sm font-bold text-slate-800 dark:text-white">
                    Step 2 — Add a Doctor &amp; Working Hours
                  </h4>
                  {step2Done && (
                    <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-emerald-100 dark:bg-emerald-900/40 text-emerald-700 dark:text-emerald-300">
                      Completed ({activeDoctors.length} active)
                    </span>
                  )}
                </div>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  Doctor working days and hours control which appointment slots the AI receptionist suggests and books.
                </p>
              </div>
            </div>
            <Link
              to="/app/doctors"
              className="text-xs font-semibold text-blue-600 dark:text-blue-400 hover:underline shrink-0"
            >
              Manage Doctors
            </Link>
          </div>

          {!step2Done && (
            <form onSubmit={handleAddDoctor} className="mt-4 ml-8 space-y-3 max-w-2xl">
              {docMsg && (
                <div className={`p-2.5 rounded-xl text-xs flex items-center gap-2 border ${
                  docMsg.type === 'success'
                    ? 'bg-emerald-50 dark:bg-emerald-950/30 border-emerald-200 dark:border-emerald-800 text-emerald-700 dark:text-emerald-300'
                    : 'bg-rose-50 dark:bg-rose-950/30 border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300'
                }`}>
                  {docMsg.type === 'success' ? <CheckCircle2 size={14} /> : <AlertCircle size={14} />}
                  <span>{docMsg.text}</span>
                </div>
              )}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">Doctor Name *</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Dr. Rajesh Sharma"
                    value={docForm.name}
                    onChange={(e) => setDocForm({ ...docForm, name: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl text-xs text-slate-800 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">Specialty</label>
                  <input
                    type="text"
                    placeholder="e.g. General Physician, Dentist"
                    value={docForm.specialty}
                    onChange={(e) => setDocForm({ ...docForm, specialty: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl text-xs text-slate-800 dark:text-white"
                  />
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">Working Days *</label>
                  <div className="flex flex-wrap gap-1">
                    {DAYS.map(({ day, short }) => {
                      const active = docForm.days.includes(day);
                      return (
                        <button
                          key={day}
                          type="button"
                          onClick={() => toggleDocDay(day)}
                          className={`px-2 py-1 rounded-lg text-[11px] font-semibold border ${
                            active
                              ? 'bg-blue-600 border-blue-600 text-white'
                              : 'bg-slate-50 dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                          }`}
                        >
                          {short}
                        </button>
                      );
                    })}
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">From</label>
                    <input
                      type="time"
                      value={docForm.start_time}
                      onChange={(e) => setDocForm({ ...docForm, start_time: e.target.value })}
                      className="px-2.5 py-1.5 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl text-xs text-slate-800 dark:text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">To</label>
                    <input
                      type="time"
                      value={docForm.end_time}
                      onChange={(e) => setDocForm({ ...docForm, end_time: e.target.value })}
                      className="px-2.5 py-1.5 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl text-xs text-slate-800 dark:text-white"
                    />
                  </div>
                </div>
              </div>

              <button
                type="submit"
                disabled={savingDoc}
                className="inline-flex items-center gap-1.5 bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold px-4 py-2 rounded-xl disabled:opacity-50"
              >
                {savingDoc && <Loader2 size={13} className="animate-spin" />}
                {savingDoc ? 'Adding Doctor...' : 'Save Doctor & Schedule'}
              </button>
            </form>
          )}
        </div>

        {/* STEP 3: Test AI Receptionist */}
        <div className="p-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-start gap-3">
              {step3Done ? (
                <CheckCircle2 size={20} className="text-emerald-500 shrink-0 mt-0.5" />
              ) : (
                <Circle size={20} className="text-slate-300 dark:text-slate-600 shrink-0 mt-0.5" />
              )}
              <div>
                <div className="flex items-center gap-2">
                  <Bot size={15} className="text-blue-600 dark:text-blue-400" />
                  <h4 className="text-sm font-bold text-slate-800 dark:text-white">
                    Step 3 — Try a 30-Second Hindi/Hinglish AI Receptionist Demo
                  </h4>
                  {step3Done && (
                    <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-emerald-100 dark:bg-emerald-900/40 text-emerald-700 dark:text-emerald-300">
                      Completed
                    </span>
                  )}
                </div>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  Speak or type in Hindi/Hinglish to experience appointment booking right inside your browser. This is a <strong>local browser demo</strong> (not a real phone call) and uses <strong>0 billable call minutes</strong>.
                </p>
              </div>
            </div>

            <Link
              to="/app/ai-receptionist"
              className="inline-flex items-center justify-center gap-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold px-4 py-2.5 rounded-xl shadow-sm shrink-0 transition-colors"
            >
              <span>{step3Done ? 'Open AI Receptionist' : 'Start 30s Browser Demo'}</span>
              <ArrowRight size={14} />
            </Link>
          </div>
        </div>
      </div>

      {allDone && (
        <div className="px-5 py-3 bg-emerald-50 dark:bg-emerald-950/30 border-t border-emerald-200 dark:border-emerald-800 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-emerald-800 dark:text-emerald-200">
          <span>
            <strong>Setup complete!</strong> Your clinic profile, doctor schedule, and local browser AI receptionist demo are all verified.
          </span>
          <button
            type="button"
            onClick={handleDismiss}
            className="font-semibold underline text-emerald-700 dark:text-emerald-300 self-start sm:self-auto"
          >
            Dismiss checklist
          </button>
        </div>
      )}
    </div>
  );
}
