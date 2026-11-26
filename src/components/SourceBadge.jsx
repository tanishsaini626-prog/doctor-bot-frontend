import { Phone, LayoutDashboard, Bot, HelpCircle } from 'lucide-react';

export function formatSourceLabel(source) {
  if (!source) return 'Unknown';
  const s = String(source).toLowerCase().trim();
  if (s === 'browser-simulator' || s === 'browser_simulator' || s === 'browser demo' || s === 'browser-demo') {
    return 'Browser Demo';
  }
  if (s === 'dashboard' || s === 'manual') {
    return 'Dashboard';
  }
  if (s === 'voice-bot' || s === 'voice-gateway' || s === 'voice' || s === 'phone' || s === 'twilio') {
    return 'Voice';
  }
  return source;
}

export default function SourceBadge({ source }) {
  const label = formatSourceLabel(source);

  if (label === 'Voice') {
    return (
      <span
        title="Created via automated telephone call"
        className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-blue-50 dark:bg-blue-950/40 border border-blue-200 dark:border-blue-800 text-blue-700 dark:text-blue-300"
      >
        <Phone size={11} className="shrink-0" />
        <span>Voice</span>
      </span>
    );
  }

  if (label === 'Dashboard') {
    return (
      <span
        title="Created manually from clinic dashboard"
        className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-indigo-50 dark:bg-indigo-950/40 border border-indigo-200 dark:border-indigo-800 text-indigo-700 dark:text-indigo-300"
      >
        <LayoutDashboard size={11} className="shrink-0" />
        <span>Dashboard</span>
      </span>
    );
  }

  if (label === 'Browser Demo') {
    return (
      <span
        title="Created via browser AI receptionist test simulation (non-billable)"
        className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-cyan-50 dark:bg-cyan-950/40 border border-cyan-200 dark:border-cyan-800 text-cyan-700 dark:text-cyan-300"
      >
        <Bot size={11} className="shrink-0" />
        <span>Browser Demo</span>
      </span>
    );
  }

  return (
    <span
      title={`Source: ${label}`}
      className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-medium bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-500 dark:text-slate-400"
    >
      <HelpCircle size={10} className="shrink-0" />
      <span>{label}</span>
    </span>
  );
}
