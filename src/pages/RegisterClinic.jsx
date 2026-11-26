import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { Activity, Building2, User, Mail, Phone, Lock, Key, AlertTriangle, CheckCircle, ArrowRight, Loader2 } from 'lucide-react';
import { useAuth } from '../AuthContext';

export default function RegisterClinic() {
  const { registerClinic } = useAuth();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    clinic_name: '',
    admin_name: '',
    phone: '',
    email: '',
    password: '',
    confirm_password: '',
    invite_code: '',
  });

  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [success, setSuccess] = useState(false);

  function handleChange(field, value) {
    setForm(prev => ({ ...prev, [field]: value }));
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');

    // Validation
    if (form.clinic_name.trim().length < 2) {
      return setError('Clinic name must be at least 2 characters.');
    }
    if (form.admin_name.trim().length < 2) {
      return setError('Admin name must be at least 2 characters.');
    }
    const cleanPhone = form.phone.replace(/\D/g, '');
    if (cleanPhone.length < 10) {
      return setError('Please enter a valid 10-digit phone number.');
    }
    if (!/^\S+@\S+\.\S+$/.test(form.email.trim())) {
      return setError('Please enter a valid email address.');
    }
    if (form.password.length < 8) {
      return setError('Password must be at least 8 characters long.');
    }
    if (form.password !== form.confirm_password) {
      return setError('Passwords do not match.');
    }

    setBusy(true);
    try {
      await registerClinic({
        clinic_name: form.clinic_name.trim(),
        admin_name: form.admin_name.trim(),
        phone: form.phone.trim(),
        email: form.email.trim().toLowerCase(),
        password: form.password,
        invite_code: form.invite_code.trim() || undefined,
      });

      setSuccess(true);
      setTimeout(() => {
        navigate('/app?welcome=1', { replace: true });
      }, 1000);
    } catch (err) {
      const msg = err.userMessage || err.response?.data?.error || `Registration failed: ${err.message}`;
      setError(msg);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-slate-900 via-slate-800 to-blue-900 p-4 py-12">
      <div className="w-full max-w-xl">
        <div className="flex items-center justify-center gap-3 mb-6">
          <div className="bg-blue-500 p-2.5 rounded-xl">
            <Activity size={26} className="text-white" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-white tracking-wide">MediBot</h1>
            <p className="text-slate-400 text-sm">Clinic Onboarding &amp; Setup</p>
          </div>
        </div>

        <div className="bg-white dark:bg-slate-800 rounded-3xl shadow-2xl p-6 sm:p-8 border border-slate-200 dark:border-slate-700/60">
          <div className="mb-6">
            <h2 className="text-xl sm:text-2xl font-bold text-slate-800 dark:text-white">
              Register Your Clinic
            </h2>
            <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1">
              Set up your AI Hindi voice receptionist and appointment management dashboard.
            </p>
            <div className="mt-3 rounded-xl border border-blue-200 dark:border-blue-800/60 bg-blue-50/70 dark:bg-blue-950/30 px-3.5 py-2.5 text-xs text-blue-800 dark:text-blue-200">
              <strong>14-day free trial included</strong> — No credit card required. Try the local browser AI receptionist demo right after signup. Real phone calls require connecting a clinic phone number later.
            </div>
          </div>

          {error && (
            <div className="mb-5 flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 p-3.5 text-sm text-red-700 dark:border-red-900 dark:bg-red-900/30 dark:text-red-300">
              <AlertTriangle size={18} className="mt-0.5 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {success && (
            <div className="mb-5 flex items-start gap-2.5 rounded-xl border border-emerald-200 bg-emerald-50 p-3.5 text-sm text-emerald-700 dark:border-emerald-900 dark:bg-emerald-900/30 dark:text-emerald-300">
              <CheckCircle size={18} className="mt-0.5 shrink-0" />
              <span>Clinic created successfully! Redirecting to your dashboard...</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                  Clinic Name *
                </label>
                <div className="relative">
                  <Building2 size={16} className="absolute left-3 top-3 text-slate-400" />
                  <input
                    type="text"
                    required
                    value={form.clinic_name}
                    onChange={e => handleChange('clinic_name', e.target.value)}
                    placeholder="e.g. Sharma Dental Clinic"
                    className="w-full pl-9 pr-3 py-2.5 border border-slate-200 dark:border-slate-700 rounded-xl text-sm bg-slate-50 dark:bg-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500 dark:text-white"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                  Doctor / Owner Name *
                </label>
                <div className="relative">
                  <User size={16} className="absolute left-3 top-3 text-slate-400" />
                  <input
                    type="text"
                    required
                    value={form.admin_name}
                    onChange={e => handleChange('admin_name', e.target.value)}
                    placeholder="Dr. Rajesh Sharma"
                    className="w-full pl-9 pr-3 py-2.5 border border-slate-200 dark:border-slate-700 rounded-xl text-sm bg-slate-50 dark:bg-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500 dark:text-white"
                  />
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                  Clinic Phone Number *
                </label>
                <div className="relative">
                  <Phone size={16} className="absolute left-3 top-3 text-slate-400" />
                  <input
                    type="tel"
                    required
                    value={form.phone}
                    onChange={e => handleChange('phone', e.target.value)}
                    placeholder="9876543210"
                    className="w-full pl-9 pr-3 py-2.5 border border-slate-200 dark:border-slate-700 rounded-xl text-sm bg-slate-50 dark:bg-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500 dark:text-white"
                  />
                </div>
                <p className="text-[11px] text-slate-400 mt-1">10-digit Indian phone number</p>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                  Admin Email *
                </label>
                <div className="relative">
                  <Mail size={16} className="absolute left-3 top-3 text-slate-400" />
                  <input
                    type="email"
                    required
                    value={form.email}
                    onChange={e => handleChange('email', e.target.value)}
                    placeholder="doctor@sharmaclinic.in"
                    className="w-full pl-9 pr-3 py-2.5 border border-slate-200 dark:border-slate-700 rounded-xl text-sm bg-slate-50 dark:bg-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500 dark:text-white"
                  />
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                  Password *
                </label>
                <div className="relative">
                  <Lock size={16} className="absolute left-3 top-3 text-slate-400" />
                  <input
                    type="password"
                    required
                    value={form.password}
                    onChange={e => handleChange('password', e.target.value)}
                    placeholder="Minimum 8 characters"
                    className="w-full pl-9 pr-3 py-2.5 border border-slate-200 dark:border-slate-700 rounded-xl text-sm bg-slate-50 dark:bg-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500 dark:text-white"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                  Confirm Password *
                </label>
                <div className="relative">
                  <Lock size={16} className="absolute left-3 top-3 text-slate-400" />
                  <input
                    type="password"
                    required
                    value={form.confirm_password}
                    onChange={e => handleChange('confirm_password', e.target.value)}
                    placeholder="Re-enter password"
                    className="w-full pl-9 pr-3 py-2.5 border border-slate-200 dark:border-slate-700 rounded-xl text-sm bg-slate-50 dark:bg-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500 dark:text-white"
                  />
                </div>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                Invite Code <span className="text-slate-400 font-normal">(Optional / Required in production)</span>
              </label>
              <div className="relative">
                <Key size={16} className="absolute left-3 top-3 text-slate-400" />
                <input
                  type="text"
                  value={form.invite_code}
                  onChange={e => handleChange('invite_code', e.target.value)}
                  placeholder="Enter invite code if provided"
                  className="w-full pl-9 pr-3 py-2.5 border border-slate-200 dark:border-slate-700 rounded-xl text-sm bg-slate-50 dark:bg-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500 dark:text-white"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={busy || success}
              className="w-full mt-4 flex items-center justify-center gap-2 bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white font-medium py-3 rounded-xl transition-all shadow-lg shadow-blue-500/25"
            >
              {busy ? (
                <>
                  <Loader2 size={18} className="animate-spin" />
                  <span>Setting up your clinic...</span>
                </>
              ) : (
                <>
                  <span>Create Clinic Account</span>
                  <ArrowRight size={18} />
                </>
              )}
            </button>
          </form>

          <div className="mt-6 pt-5 border-t border-slate-200 dark:border-slate-700/60 text-center">
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Already registered your clinic?{' '}
              <Link to="/login" className="font-semibold text-blue-600 dark:text-blue-400 hover:underline">
                Sign in to your dashboard
              </Link>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

