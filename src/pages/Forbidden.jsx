import { useNavigate } from 'react-router-dom';
import { ShieldAlert, ArrowLeft, LogOut } from 'lucide-react';
import { useAuth } from '../AuthContext';

export default function Forbidden() {
  const { user, logout, isPlatformAdmin } = useAuth();
  const navigate = useNavigate();

  function handleBack() {
    if (isPlatformAdmin) {
      navigate('/admin/clinics');
    } else {
      navigate('/app');
    }
  }

  function handleLogout() {
    logout();
    navigate('/login');
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-900 p-4 text-white">
      <div className="max-w-md w-full bg-slate-800 rounded-3xl p-8 border border-slate-700 shadow-2xl text-center">
        <div className="w-16 h-16 bg-rose-500/20 text-rose-400 rounded-2xl flex items-center justify-center mx-auto mb-4 border border-rose-500/30">
          <ShieldAlert size={32} />
        </div>

        <h1 className="text-2xl font-bold tracking-tight">Access Restricted (403)</h1>
        <p className="text-slate-400 text-sm mt-2 leading-relaxed">
          Your account role (<span className="text-amber-400 font-mono">{user?.role || 'user'}</span>) does not have authorization to view this resource.
        </p>

        <div className="mt-6 flex flex-col gap-3">
          <button
            onClick={handleBack}
            className="w-full flex items-center justify-center gap-2 bg-blue-600 hover:bg-blue-700 text-white font-medium py-2.5 rounded-xl transition-colors shadow-lg shadow-blue-500/25 text-sm"
          >
            <ArrowLeft size={16} />
            <span>Return to Your Dashboard</span>
          </button>

          <button
            onClick={handleLogout}
            className="w-full flex items-center justify-center gap-2 bg-slate-700 hover:bg-slate-600 text-slate-200 font-medium py-2.5 rounded-xl transition-colors text-sm"
          >
            <LogOut size={16} />
            <span>Sign In with Another Account</span>
          </button>
        </div>
      </div>
    </div>
  );
}
