import { useState } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import {
  ShieldAlert,
  Building2,
  Inbox,
  LogOut,
  Sun,
  Moon,
  Menu,
  X,
} from 'lucide-react';
import { useAuth } from '../../AuthContext';

const PLATFORM_NAV = [
  { to: '/admin/clinics', label: 'Registered Clinics', icon: Building2 },
  { to: '/admin/leads', label: 'Marketing Leads', icon: Inbox },
];

export default function PlatformLayout({ children, darkMode, setDarkMode, title, actions }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);

  function handleLogout() {
    logout();
    navigate('/login');
  }

  const renderNavLinks = () => (
    <nav className="flex-1 space-y-1.5 py-4">
      <div className="px-3 pb-2 text-[10px] font-bold uppercase tracking-wider text-slate-400">
        Platform Management
      </div>
      {PLATFORM_NAV.map(({ to, label, icon: Icon }) => (
        <NavLink
          key={to}
          to={to}
          onClick={() => setMobileOpen(false)}
          className={({ isActive }) =>
            `flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all ${
              isActive
                ? 'bg-amber-600 text-white shadow-md shadow-amber-600/20'
                : 'text-slate-300 hover:bg-slate-800 hover:text-white'
            }`
          }
        >
          <Icon size={18} />
          <span>{label}</span>
        </NavLink>
      ))}
    </nav>
  );

  const renderFooter = () => (
    <div className="border-t border-slate-700/60 pt-4 mt-auto">
      <div className="flex items-center gap-3 px-2 mb-3">
        <div className="w-8 h-8 rounded-full bg-amber-500/20 text-amber-400 flex items-center justify-center font-bold text-xs uppercase border border-amber-500/30">
          {(user?.email || 'P')[0]}
        </div>
        <div className="min-w-0 flex-1">
          <div className="text-xs font-semibold text-white truncate flex items-center gap-1.5">
            <span>{user?.name || 'Platform Admin'}</span>
            <span className="text-[10px] bg-amber-500/20 text-amber-300 px-1.5 py-0.5 rounded font-mono">
              ROOT
            </span>
          </div>
          <div className="text-[11px] text-slate-400 truncate">{user?.email}</div>
        </div>
      </div>
      <button
        onClick={handleLogout}
        className="w-full flex items-center justify-center gap-2 text-xs font-medium bg-slate-800/80 hover:bg-rose-900/30 hover:text-rose-400 text-slate-300 py-2.5 rounded-xl border border-slate-700/50 transition-colors"
      >
        <LogOut size={14} /> Log Out
      </button>
    </div>
  );

  return (
    <div className="flex h-screen bg-slate-50 text-slate-800 dark:bg-slate-900 dark:text-slate-100 overflow-hidden font-sans">
      {/* Desktop Sidebar */}
      <aside className="hidden md:flex w-64 flex-col bg-slate-950 text-white p-5 border-r border-slate-800 shadow-xl z-20">
        <div className="flex items-center gap-3 pb-4 border-b border-slate-800">
          <div className="bg-gradient-to-tr from-amber-600 to-orange-500 p-2.5 rounded-xl text-white shadow-lg shadow-amber-500/30">
            <ShieldAlert size={22} />
          </div>
          <div>
            <h1 className="text-lg font-bold tracking-tight text-white leading-tight">MediBot</h1>
            <p className="text-[11px] text-amber-400 font-medium tracking-wide">Platform Console</p>
          </div>
        </div>
        {renderNavLinks()}
        {renderFooter()}
      </aside>

      {/* Main Area */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        <header className="bg-white/90 dark:bg-slate-800/90 backdrop-blur-md border-b border-slate-200 dark:border-slate-700/60 px-4 md:px-8 py-3.5 flex items-center justify-between z-10">
          <div className="flex items-center gap-3 min-w-0">
            <button
              onClick={() => setMobileOpen(true)}
              className="md:hidden p-2 rounded-xl text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors"
              aria-label="Open menu"
            >
              <Menu size={20} />
            </button>
            <div className="min-w-0">
              <span className="text-[11px] font-semibold text-amber-600 dark:text-amber-400 uppercase tracking-wider block">
                Platform Admin
              </span>
              <h2 className="text-lg md:text-xl font-bold tracking-tight text-slate-800 dark:text-white truncate">
                {title}
              </h2>
            </div>
          </div>

          <div className="flex items-center gap-3">
            {actions}
            <button
              onClick={() => setDarkMode(!darkMode)}
              className="p-2 rounded-xl text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700 transition-colors"
              title="Toggle Theme"
            >
              {darkMode ? <Sun size={18} className="text-amber-400" /> : <Moon size={18} className="text-indigo-600" />}
            </button>
          </div>
        </header>

        <main className="flex-1 overflow-y-auto p-4 md:p-8 bg-slate-50 dark:bg-slate-900">
          {children}
        </main>
      </div>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="md:hidden fixed inset-0 z-50 flex">
          <div
            className="fixed inset-0 bg-slate-950/70 backdrop-blur-sm transition-opacity"
            onClick={() => setMobileOpen(false)}
          />
          <div className="relative flex-1 max-w-xs w-full bg-slate-950 text-white p-5 flex flex-col z-10 shadow-2xl">
            <div className="flex items-center justify-between pb-4 border-b border-slate-800">
              <div className="flex items-center gap-3">
                <div className="bg-amber-600 p-2 rounded-xl text-white">
                  <ShieldAlert size={20} />
                </div>
                <div>
                  <span className="font-bold text-lg leading-tight block">MediBot</span>
                  <span className="text-[10px] text-amber-400 font-medium">Platform Console</span>
                </div>
              </div>
              <button
                onClick={() => setMobileOpen(false)}
                className="p-1.5 text-slate-400 hover:text-white rounded-lg"
              >
                <X size={20} />
              </button>
            </div>
            {renderNavLinks()}
            {renderFooter()}
          </div>
        </div>
      )}
    </div>
  );
}
