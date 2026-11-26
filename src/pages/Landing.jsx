import { useState, useEffect, useRef, useCallback, memo } from 'react';
import { Link } from 'react-router-dom';
import {
  PhoneCall, CalendarCheck, MessageSquare, ShieldCheck, Clock, Users,
  CheckCircle2, ChevronDown, AlertTriangle, Loader2, Stethoscope, Send,
  Sparkles, Volume2, RotateCcw, ArrowRight, Calendar,
  BarChart3, UserCheck, BellRing, Check, ShieldAlert, Menu, X
} from 'lucide-react';
import { API_URL } from '../api';

/* ==========================================================================
 * MediBot Marketing Landing Page & Lead Capture (Phase 2D).
 * Target: Small & medium-sized clinics, OPDs, dental practices across India.
 * Engineered for high performance, accessibility, responsive UX, and security.
 * ========================================================================== */

const BENEFITS = [
  {
    icon: PhoneCall,
    title: '24/7 Patient Call Answering',
    body: 'Never miss another appointment booking after 8 PM, during peak morning OPD rushes, or on doctor holidays.',
    highlight: 'Zero missed calls'
  },
  {
    icon: Volume2,
    title: 'Natural Hindi & Hinglish Speech',
    body: 'Patients speak naturally in colloquial Hindi & Hinglish ("kal subah 10 baje", "daant mein dard") — no confusing phone menus.',
    highlight: 'Colloquial speech engine'
  },
  {
    icon: CalendarCheck,
    title: 'Automated Doctor Scheduling',
    body: 'Checks doctor availability in real time, respects consultation buffers, and completely eliminates double-bookings.',
    highlight: 'Conflict-free calendar'
  },
  {
    icon: MessageSquare,
    title: 'Instant WhatsApp Notifications',
    body: 'Patients receive immediate booking confirmations, and clinic front-desks get WhatsApp alerts for every new patient.',
    highlight: 'Instant WhatsApp push'
  },
  {
    icon: Users,
    title: 'Front-Desk Burnout Relief',
    body: 'Eliminates up to 80% of repetitive booking calls so your clinic receptionists can focus on patients in the waiting room.',
    highlight: '80% workload reduction*'
  },
  {
    icon: ShieldCheck,
    title: 'Emergency 108 Safety Protocol',
    body: 'Detects acute emergencies mid-call (chest pain, trauma, breathing difficulty) and directs callers to 108 instantly.',
    highlight: 'Clinical safety triage*'
  },
];

const STEPS = [
  {
    n: '01',
    title: 'Patient Calls Your Clinic',
    body: 'Callers dial your existing clinic number (forwarded) or a dedicated MediBot phone line. The AI answers on the first ring.',
    detail: 'No IVR maze ("Press 1 for Hindi") — greets callers immediately in warm Hindi.'
  },
  {
    n: '02',
    title: 'Natural Voice Conversation',
    body: 'MediBot converses warmly in Hindi or Hinglish, capturing patient name, symptoms, preferred doctor, and requested time slot.',
    detail: 'Understands colloquial dates like "parso shaam" or "somwar dopahar".'
  },
  {
    n: '03',
    title: 'Doctor Schedule Verification',
    body: 'The AI checks the doctor’s real-time roster, confirms slot availability, and reads back all appointment details for verbal confirmation.',
    detail: 'Verbal read-back ensures booking accuracy before locking the slot.'
  },
  {
    n: '04',
    title: 'Instant Dashboard & WhatsApp Push',
    body: 'The appointment lands on your clinic dashboard instantly, while automated WhatsApp confirmations reach both patient and staff.',
    detail: 'Front desk sees patient arrival status and symptoms in one central place.'
  },
];

const DETAILED_FEATURES = [
  {
    id: 'voice',
    icon: Volume2,
    badge: 'Voice AI Engine',
    title: 'Hindi & Hinglish Voice Booking',
    desc: 'Trained on authentic conversational speech from tier-1, tier-2, and tier-3 Indian clinics.',
    points: [
      'Understands regional Hindi accents and code-switched Hinglish effortlessly.',
      'Handles background clinic noise, street chatter, and poor cell reception.',
      'Never guesses — asks polite clarifying questions if caller details are unclear.',
      'Customizable clinic greetings with your doctor’s name and practice details.'
    ]
  },
  {
    id: 'calendar',
    icon: CalendarCheck,
    badge: 'Smart Calendar',
    title: 'Intelligent Appointment Management',
    desc: 'A synchronized clinical calendar designed specifically for outpatient clinic workflows.',
    points: [
      'Custom OPD consulting hours, shift rotations, and per-doctor slot caps.',
      'Smart buffer times between procedures to prevent consultation overruns.',
      'Instant holiday, emergency leave, and break-time blackouts.',
      'Atomic database-level locking that prevents double-booking.'
    ]
  },
  {
    id: 'patients',
    icon: UserCheck,
    badge: 'Patient Records',
    title: 'Comprehensive Patient Management',
    desc: 'Keeps your patient history organized, searchable, and accessible in seconds.',
    points: [
      'Auto-generates patient profiles from incoming caller numbers.',
      'Tracks previous consultation dates, recurring complaints, and notes.',
      'One-click WhatsApp reach-out and follow-up appointment scheduling.',
      'Strict tenant isolation ensuring only your clinic can access your patient data.'
    ]
  },
  {
    id: 'analytics',
    icon: BarChart3,
    badge: 'Practice Insights',
    title: 'Clinic Analytics & Call Intelligence',
    desc: 'Actionable data to help you understand patient inflow and maximize clinic revenue.',
    points: [
      'Peak calling hours breakdown to optimize your front-desk staffing.',
      'Call completion rates, abandoned call logs, and voice-to-appointment conversion.',
      'Breakdown of common symptoms and requested medical specialties.',
      'Exportable reporting for clinic accounting and monthly performance reviews.'
    ]
  },
  {
    id: 'notifications',
    icon: BellRing,
    badge: 'Instant Alerts',
    title: 'Automated WhatsApp & SMS Notifications',
    desc: 'Keeps doctors, receptionists, and patients completely in sync without manual phone calls.',
    points: [
      'Instant WhatsApp booking vouchers sent to the patient’s phone number.',
      'Front-desk alerts on clinic WhatsApp group as soon as a new call is completed.',
      'Automated appointment reminder nudges that help reduce patient no-shows.',
      'Doctor emergency reschedule alerts sent directly to affected patients.'
    ]
  },
  {
    id: 'safety',
    icon: ShieldAlert,
    badge: 'Clinical Safety',
    title: 'Emergency Triage & Safety Net',
    desc: 'Engineered with strict clinical safety boundaries to protect patient health.',
    points: [
      'Automated detection of critical keywords (chest pain, stroke symptoms, severe bleeding).',
      'Immediate voice override instructing caller to contact 108 or visit nearest emergency room.',
      'Marks calls as "Emergency" in your dashboard with high-visibility visual badges.',
      'Advisory safety guidance only — does not replace professional emergency medical dispatch.'
    ]
  }
];

const FAQS = [
  {
    q: 'Do patients need to speak in English or pure formal Hindi?',
    a: 'Not at all. MediBot is engineered specifically for how everyday patients actually speak in India — natural Hindi mixed with everyday English words (Hinglish). Phrases like "kal subah 10 baje doctor saab available hain kya?" or "mere daant mein severe dard hai" are understood immediately and accurately.'
  },
  {
    q: 'Do we need to change our existing clinic phone number?',
    a: 'No. You keep your existing clinic phone number. You can simply enable standard call forwarding so unanswered calls (or all after-hours calls) route to MediBot. Alternatively, we can provide a dedicated new local or toll-free number for your clinic.'
  },
  {
    q: 'Can MediBot handle multiple doctors with different timings and consultation fees?',
    a: 'Yes! MediBot supports multi-doctor practices, polyclinics, and diagnostic centres. You can configure individual OPD timings, consultation fees, specializations, and weekly days off for each doctor. When patients call, MediBot asks which doctor or specialty they need and books accordingly.'
  },
  {
    q: 'What happens if a patient calls with a serious medical emergency?',
    a: 'Clinical safety is our highest priority. MediBot continuously monitors for emergency clinical cues (such as severe chest pain, breathlessness, profuse bleeding, or acute trauma). If detected, it immediately suspends booking, advises the caller in urgent Hindi to dial 108 or reach the nearest emergency hospital, and marks the call in your dashboard as Emergency for immediate staff attention. (Note: MediBot is not a substitute for official emergency response services).'
  },
  {
    q: 'Is our clinic’s patient information kept private and secure?',
    a: 'Absolutely. MediBot enforces strict multi-tenant isolation. Your clinic’s appointments, patient contacts, and call logs are encrypted and never shared with or accessible by any other clinic. We do not sell patient data or use it for third-party advertising.'
  },
  {
    q: 'What is included in the ₹1,500/month proposed introductory plan?',
    a: 'The ₹1,500/month introductory plan is a proposed launch tier designed for small-to-medium clinics in India. It includes unlimited incoming voice calls, full Hindi/Hinglish AI booking, multi-doctor calendar management, WhatsApp booking alerts, web dashboard access, and emergency triage. Final commercial pricing will be confirmed at official rollout, and early demo clinics receive locked-in promotional rates.'
  },
  {
    q: 'How fast can our clinic get set up and start taking calls?',
    a: 'Setup takes under 15 minutes. Once you request a demo or register your clinic, you simply enter your clinic name, doctor consulting hours, and forward your phone line. MediBot is ready to start booking appointments immediately with zero software installation or hardware required.'
  }
];

const DEMO_LINES = [
  { side: 'bot', text: 'नमस्ते! शर्मा मल्टीस्पेशलिटी क्लिनिक में आपका स्वागत है। अपॉइंटमेंट बुक करने के लिए कृपया अपना नाम बताइए।' },
  { side: 'caller', text: 'नमस्ते, मेरा नाम सुनीता वर्मा है।' },
  { side: 'bot', text: 'सुनीता जी, आप किस डॉक्टर से मिलना चाहती हैं या किस समस्या के लिए आना है?' },
  { side: 'caller', text: 'दांत में बहुत तेज दर्द है, कल दोपहर का समय मिल सकता है?' },
  { side: 'bot', text: 'डॉ. रमेश शर्मा कल दोपहर 2:30 बजे और 3:15 बजे उपलब्ध हैं। क्या 2:30 बजे का समय आपके लिए ठीक रहेगा?' },
  { side: 'caller', text: 'हाँ, कल दोपहर 2:30 बजे बिल्कुल ठीक है।' },
  { side: 'bot', text: 'बहुत बढ़िया! सुनीता वर्मा जी, कल दोपहर 2:30 बजे डॉ. शर्मा के साथ दांत दर्द के लिए आपका अपॉइंटमेंट पक्का कर दूँ?' },
  { side: 'caller', text: 'हाँ, कृपया बुक कर दीजिए।' },
  { side: 'done', text: '✓ अपॉइंटमेंट बुक हो गया! क्लिनिक डैशबोर्ड पर अपडेट हो गया और आपके WhatsApp पर पुष्टि भेज दी गई है।' },
];

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const cleanDigits = (s) => String(s || '').replace(/[^\d]/g, '');

function Section({ id, children, className = '', ariaLabel }) {
  return (
    <section id={id} aria-label={ariaLabel} className={`px-5 sm:px-8 py-16 sm:py-24 ${className}`}>
      {children}
    </section>
  );
}

const FaqItem = memo(function FaqItem({ q, a, id }) {
  const [open, setOpen] = useState(false);
  const contentId = `faq-content-${id}`;

  return (
    <div className="border-b border-slate-200 dark:border-slate-800 last:border-0">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="w-full flex items-center justify-between gap-4 py-5 text-left group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 rounded-lg"
        aria-expanded={open}
        aria-controls={contentId}
      >
        <span className="font-semibold text-base sm:text-lg text-slate-800 dark:text-slate-100 group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors">
          {q}
        </span>
        <div className={`shrink-0 w-8 h-8 rounded-full flex items-center justify-center bg-slate-100 dark:bg-slate-800 text-slate-500 group-hover:bg-blue-50 group-hover:text-blue-600 dark:group-hover:bg-slate-700 transition-all ${open ? 'rotate-180 bg-blue-50 text-blue-600 dark:bg-slate-700' : ''}`}>
          <ChevronDown size={18} aria-hidden="true" />
        </div>
      </button>
      {open && (
        <div id={contentId} className="pb-5 text-sm sm:text-base text-slate-600 dark:text-slate-300 leading-relaxed animate-[fadeup_.3s_ease]">
          {a}
        </div>
      )}
    </div>
  );
});

function CallTranscriptDemo() {
  const [shown, setShown] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [speakerOn, setSpeakerOn] = useState(false);
  const [hindiVoice, setHindiVoice] = useState(null);
  const scrollRef = useRef(null);
  const timersRef = useRef([]);

  useEffect(() => {
    function pickVoice() {
      const voices = window.speechSynthesis?.getVoices?.() || [];
      const hindi = voices.find((v) => v.lang?.toLowerCase().startsWith('hi'));
      setHindiVoice(hindi || null);
    }
    pickVoice();
    window.speechSynthesis?.addEventListener?.('voiceschanged', pickVoice);
    return () => {
      window.speechSynthesis?.removeEventListener?.('voiceschanged', pickVoice);
      window.speechSynthesis?.cancel?.();
    };
  }, []);

  const clearTimers = () => {
    timersRef.current.forEach(clearTimeout);
    timersRef.current = [];
  };

  const speak = useCallback(
    (text) => {
      if (!speakerOn || !hindiVoice || !window.speechSynthesis) return;
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.voice = hindiVoice;
      utterance.lang = 'hi-IN';
      utterance.rate = 0.95;
      window.speechSynthesis.speak(utterance);
    },
    [speakerOn, hindiVoice]
  );

  const play = useCallback(() => {
    clearTimers();
    window.speechSynthesis?.cancel?.();
    setShown(0);
    setPlaying(true);
    let delay = 250;
    DEMO_LINES.forEach((line, i) => {
      timersRef.current.push(
        setTimeout(() => {
          setShown(i + 1);
          if (line.side === 'bot') speak(line.text);
          const el = scrollRef.current;
          if (el) el.scrollTop = el.scrollHeight;
        }, delay)
      );
      delay += line.side === 'bot' ? 2200 : 1500;
    });
    timersRef.current.push(setTimeout(() => setPlaying(false), delay + 400));
  }, [speak]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      clearTimers();
      window.speechSynthesis?.cancel?.();
    };
  }, []);

  return (
    <div className="rounded-2xl bg-slate-900 border border-slate-700/80 shadow-2xl p-5 text-white backdrop-blur">
      <div className="flex items-center justify-between pb-3 mb-3 border-b border-slate-800">
        <div className="flex items-center gap-2">
          <span className={`w-2.5 h-2.5 rounded-full ${playing ? 'bg-emerald-400 animate-pulse' : 'bg-slate-500'}`} aria-hidden="true" />
          <span className="text-xs font-semibold uppercase tracking-wider text-slate-300">
            {playing ? 'Live Call In Progress' : 'Simulated Patient Call (Hindi)'}
          </span>
        </div>
        <div className="flex items-center gap-2">
          {hindiVoice && (
            <button
              type="button"
              onClick={() => setSpeakerOn((s) => !s)}
              title={speakerOn ? 'Mute voice audio' : 'Hear realistic Hindi voice'}
              aria-label={speakerOn ? 'Mute voice audio' : 'Hear realistic Hindi voice'}
              className={`flex items-center gap-1.5 text-xs px-2.5 py-1.5 rounded-lg border font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 ${
                speakerOn
                  ? 'border-emerald-500/50 bg-emerald-500/20 text-emerald-300'
                  : 'border-slate-700 text-slate-400 hover:border-slate-600 hover:text-slate-200'
              }`}
            >
              <Volume2 size={13} aria-hidden="true" /> {speakerOn ? 'Voice On' : 'Hear Voice'}
            </button>
          )}
          <button
            type="button"
            onClick={playing ? undefined : play}
            disabled={playing}
            aria-label={shown === 0 ? 'Play simulated voice call' : 'Replay simulated voice call'}
            className="flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white transition-colors disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-400"
          >
            {shown === 0 ? <Volume2 size={13} aria-hidden="true" /> : <RotateCcw size={13} aria-hidden="true" />}
            {shown === 0 ? 'Play Voice Call' : 'Replay'}
          </button>
        </div>
      </div>

      <div ref={scrollRef} tabIndex={0} aria-label="Simulated call transcript" className="space-y-3 text-sm h-72 overflow-y-auto pr-2 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-blue-500 rounded">
        {DEMO_LINES.slice(0, shown).map((line, i) =>
          line.side === 'done' ? (
            <div key={i} className="p-3 rounded-xl bg-emerald-950/60 border border-emerald-800/80 text-emerald-300 font-medium text-xs sm:text-sm animate-[fadeup_.5s_ease]">
              {line.text}
            </div>
          ) : line.side === 'bot' ? (
            <div key={i} className="flex gap-2.5 items-start animate-[fadeup_.4s_ease]">
              <div className="w-6 h-6 rounded-full bg-blue-600 text-white flex items-center justify-center text-xs font-bold shrink-0 mt-0.5" aria-hidden="true">
                AI
              </div>
              <div className="p-3 rounded-2xl rounded-tl-sm bg-slate-800 border border-slate-700/60 text-slate-200 leading-relaxed max-w-[85%]">
                <span className="text-xs font-semibold text-blue-400 block mb-0.5">MediBot Receptionist</span>
                {line.text}
              </div>
            </div>
          ) : (
            <div key={i} className="flex gap-2.5 items-start justify-end animate-[fadeup_.4s_ease]">
              <div className="p-3 rounded-2xl rounded-tr-sm bg-blue-900/60 border border-blue-700/50 text-blue-100 leading-relaxed max-w-[85%] text-right">
                <span className="text-xs font-semibold text-blue-300 block mb-0.5">Caller (Patient)</span>
                {line.text}
              </div>
            </div>
          )
        )}
        {shown === 0 && (
          <div className="h-full flex flex-col items-center justify-center text-center p-6 text-slate-400">
            <PhoneCall size={36} className="text-blue-400 mb-3 animate-bounce" aria-hidden="true" />
            <p className="text-sm font-medium text-slate-200">Hear MediBot answer a patient call in natural Hindi</p>
            <p className="text-xs text-slate-500 mt-1">Press &ldquo;Play Voice Call&rdquo; to simulate a live dental appointment booking.</p>
          </div>
        )}
      </div>
    </div>
  );
}

const MOCK_APPOINTMENTS = [
  { name: 'Sunita Verma', phone: '+91 98765 43210', reason: 'Severe Toothache', doc: 'Dr. Ramesh Sharma', time: 'Today • 2:30 PM', status: 'Confirmed', badge: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-300' },
  { name: 'Amit Saxena', phone: '+91 98112 34567', reason: 'Root Canal Follow-up', doc: 'Dr. Ramesh Sharma', time: 'Today • 3:15 PM', status: 'Confirmed', badge: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-300' },
  { name: 'Meena Devi', phone: '+91 98450 99881', reason: 'Childhood Fever & Cold', doc: 'Dr. Neha Gupta (Pediatrician)', time: 'Today • 4:00 PM', status: 'Confirmed', badge: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-300' },
  { name: 'Rajesh Khanna', phone: '+91 99200 11223', reason: 'Acute Chest Pain', doc: 'Immediate Triage', time: 'Transferred 108', status: 'Emergency', badge: 'bg-red-100 text-red-800 dark:bg-red-900/40 dark:text-red-300' },
];

const MOCK_DOCTORS = [
  { name: 'Dr. Ramesh Sharma', spec: 'BDS, MDS • Dental Surgeon', opd: 'Mon – Sat: 10:00 AM – 7:00 PM', slots: '18 Today', status: 'Accepting AI Bookings' },
  { name: 'Dr. Neha Gupta', spec: 'MBBS, MD • Pediatrician', opd: 'Mon – Fri: 2:00 PM – 8:00 PM', slots: '12 Today', status: 'Accepting AI Bookings' },
];

const MOCK_CALLS = [
  { phone: '+91 98765 43210', dur: '1m 42s', time: '14 minutes ago', res: 'Appointment Booked (Hindi Voice)', bot: 'Completed 100%' },
  { phone: '+91 98112 34567', dur: '2m 05s', time: '41 minutes ago', res: 'Follow-up Confirmed (Hinglish Voice)', bot: 'Completed 100%' },
  { phone: '+91 97110 55443', dur: '0m 38s', time: '1 hour ago', res: 'OPD Timings Inquiry Answered', bot: 'Resolved' },
];

function DashboardPreviewWidget() {
  const [activeTab, setActiveTab] = useState('appointments');

  return (
    <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-xl overflow-hidden">
      {/* Mock Header Bar */}
      <div className="px-5 py-3.5 bg-slate-50 dark:bg-slate-800/80 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <div className="w-3 h-3 rounded-full bg-red-400" aria-hidden="true" />
          <div className="w-3 h-3 rounded-full bg-amber-400" aria-hidden="true" />
          <div className="w-3 h-3 rounded-full bg-emerald-400" aria-hidden="true" />
          <span className="ml-2 text-xs font-semibold text-slate-600 dark:text-slate-400 font-mono">
            app.medibot.in / dashboard / live-preview
          </span>
        </div>
        <div className="flex items-center gap-1.5 text-xs font-medium text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/60 px-2.5 py-1 rounded-full border border-emerald-200 dark:border-emerald-800">
          <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" aria-hidden="true" />
          Clinic AI Line Active
        </div>
      </div>

      {/* Mock Navigation Tabs */}
      <div role="tablist" aria-label="Dashboard Preview Tabs" className="flex border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-4 overflow-x-auto">
        {[
          { id: 'appointments', label: 'Today’s Appointments', icon: Calendar },
          { id: 'doctors', label: 'Doctor Schedule', icon: Stethoscope },
          { id: 'calls', label: 'Voice Call Log', icon: PhoneCall },
          { id: 'analytics', label: 'Analytics & Insights', icon: BarChart3 },
        ].map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              role="tab"
              aria-selected={isActive}
              aria-controls={`tabpanel-${tab.id}`}
              id={`tab-${tab.id}`}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`flex items-center gap-2 px-4 py-3 text-xs sm:text-sm font-semibold border-b-2 transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 ${
                isActive
                  ? 'border-blue-600 text-blue-600 dark:text-blue-400 dark:border-blue-400 bg-blue-50/50 dark:bg-blue-950/30'
                  : 'border-transparent text-slate-500 hover:text-slate-800 dark:hover:text-slate-300'
              }`}
            >
              <Icon size={16} aria-hidden="true" />
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* Tab Panes */}
      <div
        id={`tabpanel-${activeTab}`}
        role="tabpanel"
        aria-labelledby={`tab-${activeTab}`}
        className="p-5 sm:p-6 min-h-[280px]"
      >
        {activeTab === 'appointments' && (
          <div className="space-y-3">
            <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 font-medium px-3">
              <span>Patient &amp; Reason</span>
              <span>Doctor &amp; Slot</span>
              <span>Status</span>
            </div>
            {MOCK_APPOINTMENTS.map((row, idx) => (
              <div key={idx} className="flex flex-col sm:flex-row sm:items-center justify-between p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-800 gap-2">
                <div>
                  <div className="font-semibold text-sm text-slate-800 dark:text-slate-100">{row.name}</div>
                  <div className="text-xs text-slate-500 dark:text-slate-400">{row.reason} • {row.phone}</div>
                </div>
                <div className="text-left sm:text-right">
                  <div className="text-xs font-semibold text-slate-700 dark:text-slate-300">{row.doc}</div>
                  <div className="text-xs text-slate-500">{row.time}</div>
                </div>
                <div>
                  <span className={`inline-block px-2.5 py-1 rounded-full text-xs font-semibold ${row.badge}`}>
                    {row.status}
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}

        {activeTab === 'doctors' && (
          <div className="grid sm:grid-cols-2 gap-4">
            {MOCK_DOCTORS.map((doc, idx) => (
              <div key={idx} className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/60">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-semibold text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950 px-2 py-0.5 rounded-full border border-emerald-200 dark:border-emerald-800">
                    {doc.status}
                  </span>
                  <span className="text-xs font-bold text-slate-500">{doc.slots}</span>
                </div>
                <h4 className="font-bold text-base text-slate-800 dark:text-slate-100">{doc.name}</h4>
                <p className="text-xs text-slate-500 mb-3">{doc.spec}</p>
                <div className="text-xs text-slate-600 dark:text-slate-300 flex items-center gap-1.5">
                  <Clock size={13} className="text-blue-500" aria-hidden="true" /> {doc.opd}
                </div>
              </div>
            ))}
          </div>
        )}

        {activeTab === 'calls' && (
          <div className="space-y-3">
            {MOCK_CALLS.map((c, i) => (
              <div key={i} className="flex items-center justify-between p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-800 text-xs sm:text-sm">
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-full bg-blue-100 dark:bg-blue-900/40 text-blue-600 dark:text-blue-300 flex items-center justify-center font-bold">
                    <PhoneCall size={14} aria-hidden="true" />
                  </div>
                  <div>
                    <span className="font-bold text-slate-800 dark:text-slate-100">{c.phone}</span>
                    <span className="text-xs text-slate-500 block">{c.res}</span>
                  </div>
                </div>
                <div className="text-right">
                  <span className="font-semibold text-emerald-600 dark:text-emerald-400 block">{c.bot}</span>
                  <span className="text-xs text-slate-400">{c.dur} • {c.time}</span>
                </div>
              </div>
            ))}
          </div>
        )}

        {activeTab === 'analytics' && (
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-center">
            <div className="p-3.5 rounded-xl bg-blue-50 dark:bg-blue-950/40 border border-blue-200 dark:border-blue-800">
              <div className="text-2xl font-black text-blue-600 dark:text-blue-400">148</div>
              <div className="text-xs text-slate-600 dark:text-slate-400 mt-1 font-medium">Calls This Week</div>
            </div>
            <div className="p-3.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800">
              <div className="text-2xl font-black text-emerald-600 dark:text-emerald-400">93.4%</div>
              <div className="text-xs text-slate-600 dark:text-slate-400 mt-1 font-medium">AI Booking Rate</div>
            </div>
            <div className="p-3.5 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800">
              <div className="text-2xl font-black text-amber-600 dark:text-amber-400">0</div>
              <div className="text-xs text-slate-600 dark:text-slate-400 mt-1 font-medium">Missed Calls</div>
            </div>
            <div className="p-3.5 rounded-xl bg-purple-50 dark:bg-purple-950/40 border border-purple-200 dark:border-purple-800">
              <div className="text-2xl font-black text-purple-600 dark:text-purple-400">₹0</div>
              <div className="text-xs text-slate-600 dark:text-slate-400 mt-1 font-medium">Extra Hardware</div>
            </div>
          </div>
        )}
      </div>
      <div className="px-5 py-2.5 bg-slate-50 dark:bg-slate-800/40 border-t border-slate-200 dark:border-slate-800 text-[11px] text-slate-400 text-center">
        * Illustrative clinic dashboard preview based on active deployment benchmarks.
      </div>
    </div>
  );
}

export default function Landing() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [form, setForm] = useState({
    name: '',
    clinic_name: '',
    phone: '',
    email: '',
    message: '',
    consent: false,
  });
  const [honeypot, setHoneypot] = useState('');
  const [state, setState] = useState('idle'); // idle | sending | success | error
  const [error, setError] = useState('');

  const setField = (k) => (e) => {
    const value = e.target.type === 'checkbox' ? e.target.checked : e.target.value;
    setForm((f) => ({ ...f, [k]: value }));
    if (error) setError('');
  };

  async function onSubmit(e) {
    e.preventDefault();
    if (state === 'sending') return;

    if (!form.name.trim() || form.name.trim().length < 2) {
      setState('error');
      setError('Please enter your full name (at least 2 characters).');
      return;
    }
    if (!form.clinic_name.trim() || form.clinic_name.trim().length < 2) {
      setState('error');
      setError('Please enter your clinic name (at least 2 characters).');
      return;
    }
    if (!form.phone.trim() || cleanDigits(form.phone).length < 7) {
      setState('error');
      setError('Please enter a valid phone number (at least 7 digits).');
      return;
    }
    if (!form.email.trim() || !EMAIL_RE.test(form.email.trim())) {
      setState('error');
      setError('Please enter a valid email address.');
      return;
    }
    if (!form.consent) {
      setState('error');
      setError('Please agree to be contacted for the MediBot demonstration.');
      return;
    }

    setState('sending');
    setError('');

    try {
      const res = await fetch(`${API_URL}/api/leads`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: form.name.trim(),
          clinic_name: form.clinic_name.trim(),
          phone: form.phone.trim(),
          email: form.email.trim().toLowerCase(),
          message: form.message.trim(),
          consent: form.consent,
          company_website: honeypot, // Honeypot field for bot deterrence
          source: 'landing',
        }),
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.error || 'Something went wrong while submitting. Please try again.');
      }

      setState('success');
      setForm({ name: '', clinic_name: '', phone: '', email: '', message: '', consent: false });
    } catch (err) {
      setState('error');
      setError(
        err.message === 'Failed to fetch'
          ? 'Unable to reach the MediBot server. Please check your connection and try again.'
          : err.message || 'Could not send demo request. Please try again.'
      );
    }
  }

  const closeMobileMenu = () => setMobileMenuOpen(false);

  return (
    <div className="min-h-screen bg-white text-slate-900 dark:bg-slate-950 dark:text-slate-100 selection:bg-blue-600 selection:text-white">
      {/* Keyboard Accessibility Skip Link */}
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:px-4 focus:py-2 focus:bg-blue-600 focus:text-white focus:rounded-lg focus:shadow-lg focus:outline-none focus:ring-2 focus:ring-white font-semibold text-xs"
      >
        Skip to main content
      </a>

      {/* ------------------------------------------------------------ Navigation Header */}
      <header role="banner" className="sticky top-0 z-30 backdrop-blur-md bg-white/90 dark:bg-slate-950/90 border-b border-slate-200/80 dark:border-slate-800">
        <div className="max-w-7xl mx-auto px-5 sm:px-8 h-18 flex items-center justify-between">
          <Link to="/" className="flex items-center gap-2.5 group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 rounded-lg">
            <div className="bg-blue-600 group-hover:bg-blue-700 text-white p-2.5 rounded-xl shadow-md shadow-blue-500/20 transition-all">
              <Stethoscope size={22} aria-hidden="true" />
            </div>
            <div>
              <span className="text-xl font-black tracking-tight text-slate-900 dark:text-white flex items-center gap-1.5">
                MediBot
                <span className="text-[10px] font-bold uppercase tracking-wider bg-blue-100 text-blue-700 dark:bg-blue-900/60 dark:text-blue-300 px-2 py-0.5 rounded-full">
                  India
                </span>
              </span>
              <span className="text-[11px] text-slate-500 dark:text-slate-400 font-medium block leading-none">
                AI Clinic Receptionist
              </span>
            </div>
          </Link>

          {/* Desktop Navigation Links */}
          <nav aria-label="Main Navigation" className="hidden lg:flex items-center gap-8 text-sm font-semibold text-slate-600 dark:text-slate-300">
            <a href="#benefits" className="hover:text-blue-600 dark:hover:text-blue-400 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 rounded px-1">Benefits</a>
            <a href="#how" className="hover:text-blue-600 dark:hover:text-blue-400 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 rounded px-1">How It Works</a>
            <a href="#features" className="hover:text-blue-600 dark:hover:text-blue-400 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 rounded px-1">Features</a>
            <a href="#preview" className="hover:text-blue-600 dark:hover:text-blue-400 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 rounded px-1">Dashboard</a>
            <a href="#pricing" className="hover:text-blue-600 dark:hover:text-blue-400 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 rounded px-1">Pricing</a>
            <a href="#faq" className="hover:text-blue-600 dark:hover:text-blue-400 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 rounded px-1">FAQ</a>
          </nav>

          {/* Action CTAs & Mobile Menu Toggle */}
          <div className="flex items-center gap-2.5 sm:gap-3">
            <Link
              to="/login"
              className="text-xs sm:text-sm font-semibold text-slate-700 dark:text-slate-200 hover:text-blue-600 dark:hover:text-blue-400 px-2.5 sm:px-3 py-2 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 rounded-lg"
            >
              Clinic Sign In
            </Link>
            <a
              href="#demo"
              className="hidden sm:inline-flex items-center gap-1.5 text-xs sm:text-sm font-bold bg-blue-600 hover:bg-blue-700 text-white px-4 py-2.5 rounded-xl shadow-md shadow-blue-600/25 transition-all transform hover:-translate-y-0.5 active:translate-y-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-400"
            >
              <Send size={15} aria-hidden="true" /> Request Demo
            </a>

            {/* Mobile Hamburger Toggle Button */}
            <button
              type="button"
              onClick={() => setMobileMenuOpen((o) => !o)}
              aria-expanded={mobileMenuOpen}
              aria-controls="mobile-navigation"
              aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
              className="lg:hidden p-2 rounded-xl text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
            >
              {mobileMenuOpen ? <X size={22} aria-hidden="true" /> : <Menu size={22} aria-hidden="true" />}
            </button>
          </div>
        </div>

        {/* Mobile Navigation Drawer */}
        {mobileMenuOpen && (
          <nav
            id="mobile-navigation"
            aria-label="Mobile Navigation"
            className="lg:hidden border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 px-5 py-4 space-y-3 animate-[fadeup_.2s_ease]"
          >
            <div className="flex flex-col space-y-2.5 text-sm font-semibold text-slate-700 dark:text-slate-200">
              <a href="#benefits" onClick={closeMobileMenu} className="px-3 py-2 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800">Benefits</a>
              <a href="#how" onClick={closeMobileMenu} className="px-3 py-2 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800">How It Works</a>
              <a href="#features" onClick={closeMobileMenu} className="px-3 py-2 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800">Features</a>
              <a href="#preview" onClick={closeMobileMenu} className="px-3 py-2 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800">Dashboard Preview</a>
              <a href="#pricing" onClick={closeMobileMenu} className="px-3 py-2 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800">Pricing Plan</a>
              <a href="#faq" onClick={closeMobileMenu} className="px-3 py-2 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800">FAQ</a>
            </div>
            <div className="pt-3 border-t border-slate-200 dark:border-slate-800 flex flex-col gap-2">
              <a
                href="#demo"
                onClick={closeMobileMenu}
                className="w-full inline-flex items-center justify-center gap-2 bg-blue-600 hover:bg-blue-700 text-white font-bold text-sm px-4 py-3 rounded-xl shadow"
              >
                <Send size={16} aria-hidden="true" /> Request Demo
              </a>
              <Link
                to="/register"
                onClick={closeMobileMenu}
                className="w-full inline-flex items-center justify-center gap-2 bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-white font-bold text-sm px-4 py-3 rounded-xl"
              >
                Register Clinic
              </Link>
            </div>
          </nav>
        )}
      </header>

      {/* Main Content Area */}
      <main id="main-content">
        {/* ------------------------------------------------------------ 1. Hero Section */}
        <Section id="hero" ariaLabel="Hero Section" className="relative overflow-hidden pt-12 pb-20 sm:pt-20 sm:pb-28 bg-gradient-to-b from-blue-50/60 via-white to-white dark:from-slate-900/80 dark:via-slate-950 dark:to-slate-950">
          <div className="max-w-7xl mx-auto">
            <div className="grid lg:grid-cols-12 gap-12 items-center">
              <div className="lg:col-span-7 space-y-6 text-left">
                <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider bg-blue-100/90 text-blue-800 dark:bg-blue-900/40 dark:text-blue-300 px-3.5 py-1.5 rounded-full border border-blue-200 dark:border-blue-800">
                  <Sparkles size={14} className="text-blue-600 dark:text-blue-400" aria-hidden="true" />
                  Designed for Doctors &amp; Clinics in India
                </div>

                <h1 className="text-4xl sm:text-5xl lg:text-6xl font-black text-slate-900 dark:text-white leading-[1.12] tracking-tight">
                  AI receptionist that books doctor appointments <span className="text-blue-600 dark:text-blue-400 underline decoration-blue-300 dark:decoration-blue-700 decoration-wavy decoration-2">24/7</span>.
                </h1>

                <p className="text-lg sm:text-xl text-slate-600 dark:text-slate-300 leading-relaxed max-w-2xl font-normal">
                  MediBot answers every patient call in natural Hindi &amp; Hinglish, verifies doctor availability, books confirmed slots, and immediately alerts your front desk on WhatsApp.
                </p>

                {/* Action Buttons */}
                <div className="pt-2 flex flex-wrap gap-4 items-center">
                  <a
                    href="#demo"
                    className="inline-flex items-center justify-center gap-2.5 bg-blue-600 hover:bg-blue-700 text-white font-bold text-base px-7 py-4 rounded-xl shadow-lg shadow-blue-600/30 transition-all transform hover:-translate-y-0.5 active:translate-y-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-400"
                  >
                    <Send size={18} aria-hidden="true" /> Book a Free Clinic Demo
                  </a>
                  <Link
                    to="/register"
                    className="inline-flex items-center justify-center gap-2 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-900 dark:text-white font-bold text-base px-6 py-4 rounded-xl border border-slate-300 dark:border-slate-700 transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
                  >
                    Register Your Clinic <ArrowRight size={18} aria-hidden="true" />
                  </Link>
                </div>

                {/* Trust Badges */}
                <div className="pt-4 grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs font-semibold text-slate-600 dark:text-slate-400">
                  <div className="flex items-center gap-2">
                    <CheckCircle2 size={16} className="text-blue-600 shrink-0" aria-hidden="true" />
                    <span>Works with existing number</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <CheckCircle2 size={16} className="text-blue-600 shrink-0" aria-hidden="true" />
                    <span>Zero hardware needed</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <CheckCircle2 size={16} className="text-blue-600 shrink-0" aria-hidden="true" />
                    <span>Hindi &amp; Hinglish voice</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <CheckCircle2 size={16} className="text-blue-600 shrink-0" aria-hidden="true" />
                    <span>Instant WhatsApp alerts</span>
                  </div>
                </div>
              </div>

              {/* Interactive Call Player Widget */}
              <div className="lg:col-span-5">
                <div className="relative">
                  <div className="absolute -inset-2 bg-gradient-to-r from-blue-600 to-indigo-600 rounded-3xl blur-xl opacity-20 dark:opacity-30" aria-hidden="true" />
                  <CallTranscriptDemo />
                </div>
              </div>
            </div>
          </div>
        </Section>

        {/* ------------------------------------------------------------ 2. Product Benefits */}
        <Section id="benefits" ariaLabel="Product Benefits" className="bg-slate-50 dark:bg-slate-900/50 border-y border-slate-200/70 dark:border-slate-800">
          <div className="max-w-7xl mx-auto">
            <div className="text-center max-w-3xl mx-auto space-y-3">
              <span className="text-xs font-bold uppercase tracking-wider text-blue-600 dark:text-blue-400">
                Designed for Healthcare Practices Across India
              </span>
              <h2 className="text-3xl sm:text-4xl font-extrabold text-slate-900 dark:text-white tracking-tight">
                Built specifically for outpatient healthcare in India
              </h2>
              <p className="text-base sm:text-lg text-slate-600 dark:text-slate-300">
                Tailored for small and independent practices to eliminate front-desk bottlenecks and answer patient calls in warm, colloquial Hindi.
              </p>

              {/* Specialty Chips */}
              <div className="flex flex-wrap items-center justify-center gap-2 pt-2">
                {[
                  'General Physicians (MBBS / MD)',
                  'Dental Clinics (BDS / MDS)',
                  'Physiotherapists & Rehab',
                  'Diagnostic & Path Labs',
                  'Independent Polyclinics',
                ].map((spec, i) => (
                  <span
                    key={i}
                    className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-blue-50 dark:bg-blue-950/60 border border-blue-200 dark:border-blue-800/80 text-blue-700 dark:text-blue-300 text-xs font-semibold"
                  >
                    <CheckCircle2 size={13} className="text-blue-600 dark:text-blue-400" />
                    {spec}
                  </span>
                ))}
              </div>
            </div>

            <div className="mt-12 grid sm:grid-cols-2 lg:grid-cols-3 gap-6 sm:gap-8">
              {BENEFITS.map((item, idx) => {
                const Icon = item.icon;
                return (
                  <div
                    key={idx}
                    className="rounded-2xl p-7 bg-white dark:bg-slate-800 border border-slate-200/80 dark:border-slate-700/80 shadow-sm hover:shadow-md transition-all hover:border-blue-500/40 group"
                  >
                    <div className="w-12 h-12 rounded-xl bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400 flex items-center justify-center mb-5 group-hover:scale-105 transition-transform" aria-hidden="true">
                      <Icon size={24} />
                    </div>
                    <span className="text-[11px] font-bold uppercase tracking-wider text-blue-600 dark:text-blue-400 block mb-1">
                      {item.highlight}
                    </span>
                    <h3 className="text-xl font-bold text-slate-900 dark:text-white mb-2">
                      {item.title}
                    </h3>
                    <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                      {item.body}
                    </p>
                  </div>
                );
              })}
            </div>
            <p className="text-center text-xs text-slate-400 mt-6 italic">
              * Workload and emergency response metrics represent operational pilot benchmarks and clinical triage guidelines.
            </p>
          </div>
        </Section>

        {/* ------------------------------------------------------------ 3. How It Works */}
        <Section id="how" ariaLabel="How It Works" className="bg-white dark:bg-slate-950">
          <div className="max-w-7xl mx-auto">
            <div className="text-center max-w-3xl mx-auto space-y-3">
              <span className="text-xs font-bold uppercase tracking-wider text-blue-600 dark:text-blue-400">
                Simple 4-Step Process
              </span>
              <h2 className="text-3xl sm:text-4xl font-extrabold text-slate-900 dark:text-white tracking-tight">
                How MediBot books appointments seamlessly
              </h2>
              <p className="text-base sm:text-lg text-slate-600 dark:text-slate-300">
                A frictionless patient journey from incoming phone call to confirmed arrival in your clinic.
              </p>
            </div>

            <div className="mt-14 grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {STEPS.map((s, idx) => (
                <div
                  key={idx}
                  className="relative rounded-2xl p-6 border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/60 flex flex-col justify-between"
                >
                  <div>
                    <div className="text-3xl font-black text-blue-600/40 dark:text-blue-400/30 mb-4 font-mono">
                      {s.n}
                    </div>
                    <h3 className="text-lg font-bold text-slate-900 dark:text-white mb-2">
                      {s.title}
                    </h3>
                    <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed mb-4">
                      {s.body}
                    </p>
                  </div>
                  <div className="pt-3 border-t border-slate-200 dark:border-slate-800 text-xs text-slate-500 dark:text-slate-400 italic">
                    {s.detail}
                  </div>
                </div>
              ))}
            </div>

            <div className="mt-12 text-center">
              <a
                href="#demo"
                className="inline-flex items-center gap-2 font-bold text-sm text-blue-600 dark:text-blue-400 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 rounded p-1"
              >
                Want to test this on your clinic number? Request a live demo call <ArrowRight size={16} aria-hidden="true" />
              </a>
            </div>
          </div>
        </Section>

        {/* ------------------------------------------------------------ 4. Detailed Features */}
        <Section id="features" ariaLabel="Detailed Features" className="bg-slate-50 dark:bg-slate-900/60 border-y border-slate-200/70 dark:border-slate-800">
          <div className="max-w-7xl mx-auto">
            <div className="text-center max-w-3xl mx-auto space-y-3">
              <span className="text-xs font-bold uppercase tracking-wider text-blue-600 dark:text-blue-400">
                Core Capabilities
              </span>
              <h2 className="text-3xl sm:text-4xl font-extrabold text-slate-900 dark:text-white tracking-tight">
                Everything your clinic needs to run on autopilot
              </h2>
              <p className="text-base sm:text-lg text-slate-600 dark:text-slate-300">
                Engineered with voice intelligence, medical scheduling rules, and rock-solid reliability.
              </p>
            </div>

            <div className="mt-14 grid md:grid-cols-2 lg:grid-cols-3 gap-6 sm:gap-8">
              {DETAILED_FEATURES.map((feat) => {
                const Icon = feat.icon;
                return (
                  <div
                    key={feat.id}
                    className="rounded-2xl p-7 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 shadow-sm flex flex-col justify-between"
                  >
                    <div>
                      <div className="flex items-center justify-between mb-4">
                        <div className="w-11 h-11 rounded-xl bg-blue-100 dark:bg-blue-900/40 text-blue-600 dark:text-blue-400 flex items-center justify-center font-bold" aria-hidden="true">
                          <Icon size={22} />
                        </div>
                        <span className="text-[11px] font-bold uppercase tracking-wider bg-slate-100 text-slate-700 dark:bg-slate-700 dark:text-slate-300 px-2.5 py-1 rounded-full">
                          {feat.badge}
                        </span>
                      </div>

                      <h3 className="text-xl font-bold text-slate-900 dark:text-white mb-2">
                        {feat.title}
                      </h3>
                      <p className="text-sm text-slate-600 dark:text-slate-300 mb-5 leading-relaxed">
                        {feat.desc}
                      </p>

                      <ul className="space-y-2.5 text-xs sm:text-sm text-slate-700 dark:text-slate-300">
                        {feat.points.map((pt, pIdx) => (
                          <li key={pIdx} className="flex items-start gap-2">
                            <Check size={16} className="text-blue-600 shrink-0 mt-0.5" aria-hidden="true" />
                            <span>{pt}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </Section>

        {/* ------------------------------------------------------------ 5. Dashboard Preview */}
        <Section id="preview" ariaLabel="Clinic Dashboard Preview" className="bg-white dark:bg-slate-950">
          <div className="max-w-7xl mx-auto">
            <div className="text-center max-w-3xl mx-auto space-y-3 mb-12">
              <span className="text-xs font-bold uppercase tracking-wider text-blue-600 dark:text-blue-400">
                Intuitive Clinic Console
              </span>
              <h2 className="text-3xl sm:text-4xl font-extrabold text-slate-900 dark:text-white tracking-tight">
                Powerful dashboard for doctors &amp; front-desk staff
              </h2>
              <p className="text-base sm:text-lg text-slate-600 dark:text-slate-300">
                Manage calendars, view live incoming voice logs, update doctor timings, and inspect patient records from any device.
              </p>
            </div>

            <div className="max-w-5xl mx-auto">
              <DashboardPreviewWidget />
            </div>
          </div>
        </Section>

        {/* ------------------------------------------------------------ 6. Pricing Section */}
        <Section id="pricing" ariaLabel="Pricing Section" className="bg-slate-50 dark:bg-slate-900/60 border-y border-slate-200/70 dark:border-slate-800">
          <div className="max-w-6xl mx-auto">
            <div className="text-center max-w-3xl mx-auto space-y-3">
              <span className="text-xs font-bold uppercase tracking-wider text-blue-600 dark:text-blue-400">
                Transparent Clinic Plans
              </span>
              <h2 className="text-3xl sm:text-4xl font-extrabold text-slate-900 dark:text-white tracking-tight">
                Simple, predictable plans for your clinic
              </h2>
              <p className="text-base sm:text-lg text-slate-600 dark:text-slate-300">
                Tailored for Indian private clinics. All plans include 14 days free trial with zero setup fees.
              </p>
              <div className="inline-block px-3 py-1 rounded-full bg-amber-50 dark:bg-amber-950/60 border border-amber-200 dark:border-amber-800 text-[11px] font-bold text-amber-700 dark:text-amber-300 uppercase tracking-wide">
                Proposed demonstration pricing — commercial launch pricing confirmed at rollout
              </div>
            </div>

            {/* Pricing Cards Grid */}
            <div className="mt-12 grid md:grid-cols-2 gap-8 max-w-4xl mx-auto">
              {/* Starter Plan */}
              <div className="rounded-3xl bg-white dark:bg-slate-800 border-2 border-slate-200 dark:border-slate-700 p-8 flex flex-col justify-between shadow-sm hover:border-slate-300 transition-all">
                <div>
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                      Solo Practitioners &amp; Small Clinics
                    </span>
                    <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300">
                      Standard
                    </span>
                  </div>

                  <h3 className="text-2xl font-bold text-slate-900 dark:text-white mt-2">Clinic Starter</h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                    Everything needed for independent physicians and dentists.
                  </p>

                  <div className="mt-6 pb-6 border-b border-slate-100 dark:border-slate-700">
                    <div className="flex items-baseline gap-1.5">
                      <span className="text-4xl font-extrabold text-slate-900 dark:text-white">₹1,499</span>
                      <span className="text-xs font-semibold text-slate-500">/ month</span>
                    </div>
                    <span className="text-[11px] text-slate-400 mt-1 block">Billed monthly in INR</span>
                  </div>

                  <div className="pt-6 space-y-3 text-xs text-slate-700 dark:text-slate-300">
                    <div className="flex items-center gap-2.5">
                      <CheckCircle2 size={16} className="text-emerald-500 shrink-0" />
                      <span><strong>150</strong> monthly appointment bookings</span>
                    </div>
                    <div className="flex items-center gap-2.5">
                      <CheckCircle2 size={16} className="text-emerald-500 shrink-0" />
                      <span><strong>350</strong> voice call minutes included</span>
                    </div>
                    <div className="flex items-center gap-2.5">
                      <CheckCircle2 size={16} className="text-emerald-500 shrink-0" />
                      <span>Up to <strong>2 doctor profiles</strong> with custom OPD hours</span>
                    </div>
                    <div className="flex items-center gap-2.5">
                      <CheckCircle2 size={16} className="text-emerald-500 shrink-0" />
                      <span>Natural Hindi &amp; Hinglish speech recognition</span>
                    </div>
                    <div className="flex items-center gap-2.5">
                      <CheckCircle2 size={16} className="text-emerald-500 shrink-0" />
                      <span>WhatsApp patient booking alert notifications</span>
                    </div>
                    <div className="flex items-center gap-2.5">
                      <CheckCircle2 size={16} className="text-emerald-500 shrink-0" />
                      <span>Full web appointments dashboard &amp; calendar view</span>
                    </div>
                    <div className="flex items-center gap-2.5">
                      <CheckCircle2 size={16} className="text-emerald-500 shrink-0" />
                      <span>Emergency 108 advisory triage protocol</span>
                    </div>
                    <div className="flex items-center gap-2.5">
                      <CheckCircle2 size={16} className="text-emerald-500 shrink-0" />
                      <span>Local browser AI receptionist demo (₹0 cost)</span>
                    </div>
                  </div>
                </div>

                <div className="mt-8 pt-6 border-t border-slate-100 dark:border-slate-700">
                  <a
                    href="#demo"
                    className="w-full inline-flex items-center justify-center gap-2 py-3 px-4 rounded-xl border border-slate-300 dark:border-slate-600 text-slate-700 dark:text-slate-200 text-xs font-bold hover:bg-slate-50 dark:hover:bg-slate-700/50 transition-colors"
                  >
                    Request Starter Demo
                  </a>
                </div>
              </div>

              {/* Growth Plan */}
              <div className="rounded-3xl bg-white dark:bg-slate-800 border-2 border-blue-600 p-8 flex flex-col justify-between shadow-xl relative overflow-hidden">
                <div className="absolute top-0 right-0 bg-blue-600 text-white px-4 py-1 text-[10px] font-bold uppercase tracking-wider rounded-bl-xl">
                  Most Popular
                </div>

                <div>
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold uppercase tracking-wider text-blue-600 dark:text-blue-400">
                      Multi-Doctor Clinics &amp; OPDs
                    </span>
                  </div>

                  <h3 className="text-2xl font-bold text-slate-900 dark:text-white mt-2">Clinic Growth</h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                    For busy clinics with higher call volume and multiple specialists.
                  </p>

                  <div className="mt-6 pb-6 border-b border-slate-100 dark:border-slate-700">
                    <div className="flex items-baseline gap-1.5">
                      <span className="text-4xl font-extrabold text-slate-900 dark:text-white">₹2,499</span>
                      <span className="text-xs font-semibold text-slate-500">/ month</span>
                    </div>
                    <span className="text-[11px] text-slate-400 mt-1 block">Billed monthly in INR</span>
                  </div>

                  <div className="pt-6 space-y-3 text-xs text-slate-700 dark:text-slate-300">
                    <div className="flex items-center gap-2.5">
                      <CheckCircle2 size={16} className="text-emerald-500 shrink-0" />
                      <span><strong>350</strong> monthly appointment bookings</span>
                    </div>
                    <div className="flex items-center gap-2.5">
                      <CheckCircle2 size={16} className="text-emerald-500 shrink-0" />
                      <span><strong>750</strong> voice call minutes included</span>
                    </div>
                    <div className="flex items-center gap-2.5">
                      <CheckCircle2 size={16} className="text-emerald-500 shrink-0" />
                      <span>Up to <strong>5 doctor profiles</strong> with individual schedules</span>
                    </div>
                    <div className="flex items-center gap-2.5">
                      <CheckCircle2 size={16} className="text-emerald-500 shrink-0" />
                      <span>Custom clinic voice greeting with your doctor's name</span>
                    </div>
                    <div className="flex items-center gap-2.5">
                      <CheckCircle2 size={16} className="text-emerald-500 shrink-0" />
                      <span>Dedicated priority WhatsApp &amp; phone customer support</span>
                    </div>
                    <div className="flex items-center gap-2.5">
                      <CheckCircle2 size={16} className="text-emerald-500 shrink-0" />
                      <span>WhatsApp patient booking alert notifications</span>
                    </div>
                    <div className="flex items-center gap-2.5">
                      <CheckCircle2 size={16} className="text-emerald-500 shrink-0" />
                      <span>Full web appointments dashboard, analytics &amp; calendar</span>
                    </div>
                    <div className="flex items-center gap-2.5">
                      <CheckCircle2 size={16} className="text-emerald-500 shrink-0" />
                      <span>Local browser AI receptionist demo (₹0 cost)</span>
                    </div>
                  </div>
                </div>

                <div className="mt-8 pt-6 border-t border-slate-100 dark:border-slate-700">
                  <a
                    href="#demo"
                    className="w-full inline-flex items-center justify-center gap-2 py-3 px-4 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold shadow-md shadow-blue-500/20 transition-all"
                  >
                    <Send size={14} /> Request Growth Demo
                  </a>
                </div>
              </div>
            </div>

            <div className="mt-8 text-center text-xs text-slate-500 dark:text-slate-400">
              <span>* Local development &amp; browser AI receptionist operate at ₹0. No telephone minutes or payment info charged during demonstration.</span>
            </div>
          </div>
        </Section>

        {/* ------------------------------------------------------------ 7. FAQ Section */}
        <Section id="faq" ariaLabel="Frequently Asked Questions" className="bg-white dark:bg-slate-950">
          <div className="max-w-4xl mx-auto">
            <div className="text-center max-w-3xl mx-auto space-y-3 mb-12">
              <span className="text-xs font-bold uppercase tracking-wider text-blue-600 dark:text-blue-400">
                Got Questions?
              </span>
              <h2 className="text-3xl sm:text-4xl font-extrabold text-slate-900 dark:text-white tracking-tight">
                Frequently Asked Questions
              </h2>
              <p className="text-base sm:text-lg text-slate-600 dark:text-slate-300">
                Everything you need to know about setting up MediBot in your clinic.
              </p>
            </div>

            <div className="divide-y divide-slate-200 dark:divide-slate-800 border-t border-slate-200 dark:border-slate-800">
              {FAQS.map((item, idx) => (
                <FaqItem key={idx} id={idx} q={item.q} a={item.a} />
              ))}
            </div>
          </div>
        </Section>

        {/* ------------------------------------------------------------ 8. Contact & Demo Request Form */}
        <Section id="demo" ariaLabel="Request a Demo" className="bg-slate-50 dark:bg-slate-900 border-t border-slate-200 dark:border-slate-800">
          <div className="max-w-6xl mx-auto">
            <div className="grid lg:grid-cols-12 gap-12 items-start">
              {/* Left Info Column */}
              <div className="lg:col-span-5 space-y-6">
                <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider bg-blue-100 text-blue-800 dark:bg-blue-900/40 dark:text-blue-300 px-3.5 py-1.5 rounded-full">
                  <PhoneCall size={14} aria-hidden="true" /> Schedule a Live Call
                </div>

                <h2 className="text-3xl sm:text-4xl font-extrabold text-slate-900 dark:text-white tracking-tight">
                  See MediBot book appointments on your own phone
                </h2>

                <p className="text-base text-slate-600 dark:text-slate-300 leading-relaxed">
                  Tell us about your practice, and we’ll call you to demonstrate how MediBot interacts with callers, checks doctor schedules, and confirms appointments in real time.
                </p>

                <div className="space-y-4 pt-2">
                  <div className="flex items-start gap-3.5">
                    <div className="w-9 h-9 rounded-xl bg-blue-100 dark:bg-blue-900/40 text-blue-600 flex items-center justify-center shrink-0 font-bold" aria-hidden="true">
                      1
                    </div>
                    <div>
                      <h4 className="font-bold text-slate-900 dark:text-white text-sm">10-Minute Guided Demo</h4>
                      <p className="text-xs text-slate-500">We simulate patient booking scenarios tailored to your clinic specialty.</p>
                    </div>
                  </div>

                  <div className="flex items-start gap-3.5">
                    <div className="w-9 h-9 rounded-xl bg-blue-100 dark:bg-blue-900/40 text-blue-600 flex items-center justify-center shrink-0 font-bold" aria-hidden="true">
                      2
                    </div>
                    <div>
                      <h4 className="font-bold text-slate-900 dark:text-white text-sm">Doctor Calendar Setup</h4>
                      <p className="text-xs text-slate-500">We help configure your OPD slots and consultation buffer times.</p>
                    </div>
                  </div>

                  <div className="flex items-start gap-3.5">
                    <div className="w-9 h-9 rounded-xl bg-blue-100 dark:bg-blue-900/40 text-blue-600 flex items-center justify-center shrink-0 font-bold" aria-hidden="true">
                      3
                    </div>
                    <div>
                      <h4 className="font-bold text-slate-900 dark:text-white text-sm">Zero Obligation</h4>
                      <p className="text-xs text-slate-500">No payment info requested. Test the full platform completely free.</p>
                    </div>
                  </div>
                </div>

                {/* Direct Reach-Out */}
                <div className="p-5 rounded-2xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs sm:text-sm space-y-2">
                  <div className="font-bold text-slate-800 dark:text-slate-100">Direct Contact &amp; Support:</div>
                  <div className="text-slate-600 dark:text-slate-300">
                    Email:{' '}
                    <a href="mailto:hello@medibot.in" className="text-blue-600 dark:text-blue-400 font-semibold hover:underline focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-blue-500 rounded">
                      hello@medibot.in
                    </a>
                  </div>
                  <div className="text-slate-600 dark:text-slate-300">
                    Phone / WhatsApp:{' '}
                    <span className="font-semibold text-slate-800 dark:text-slate-200">+91 97608 49372</span>
                  </div>
                  <div className="text-slate-500 text-xs pt-1">
                    New Delhi, India • Serving clinics across all Indian states.
                  </div>
                </div>
              </div>

              {/* Right Form Column */}
              <div className="lg:col-span-7">
                <div className="rounded-3xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 p-7 sm:p-10 shadow-xl">
                  {state === 'success' ? (
                    <div className="text-center py-12 space-y-4" role="status">
                      <div className="mx-auto w-16 h-16 rounded-full bg-emerald-100 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
                        <CheckCircle2 size={36} aria-hidden="true" />
                      </div>
                      <h3 className="text-2xl font-black text-slate-900 dark:text-white">
                        Demo Request Received!
                      </h3>
                      <p className="text-sm text-slate-600 dark:text-slate-300 max-w-md mx-auto leading-relaxed">
                        Thank you for your interest in MediBot. Our medical team will reach out to you within 24 hours to schedule your personalized live demo call.
                      </p>
                      <div className="pt-4">
                        <button
                          type="button"
                          onClick={() => setState('idle')}
                          className="inline-flex items-center gap-2 text-sm font-bold text-blue-600 dark:text-blue-400 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 rounded"
                        >
                          Submit another inquiry <ArrowRight size={16} aria-hidden="true" />
                        </button>
                      </div>
                    </div>
                  ) : (
                    <form onSubmit={onSubmit} noValidate aria-label="Demo Request Form" className="space-y-5">
                      <div>
                        <h3 className="text-2xl font-black text-slate-900 dark:text-white">
                          Request a Free Clinic Demo
                        </h3>
                        <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1">
                          Fill in your clinic details below and our team will get in touch.
                        </p>
                      </div>

                      {state === 'error' && error && (
                        <div
                          id="lead-form-error"
                          role="alert"
                          className="flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 p-3.5 text-xs sm:text-sm text-red-700 dark:border-red-900 dark:bg-red-950/40 dark:text-red-300"
                        >
                          <AlertTriangle size={18} className="shrink-0 mt-0.5 text-red-600" aria-hidden="true" />
                          <span>{error}</span>
                        </div>
                      )}

                      <div className="grid sm:grid-cols-2 gap-4">
                        <div>
                          <label htmlFor="lead-name" className="block text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300 mb-1.5">
                            Doctor / Owner Name <span className="text-red-500">*</span>
                          </label>
                          <input
                            id="lead-name"
                            type="text"
                            required
                            aria-required="true"
                            aria-invalid={Boolean(state === 'error' && error)}
                            aria-describedby={state === 'error' && error ? 'lead-form-error' : undefined}
                            value={form.name}
                            onChange={setField('name')}
                            placeholder="Dr. Ramesh Sharma"
                            autoComplete="name"
                            className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-slate-300 dark:border-slate-600 dark:bg-slate-700/60 dark:text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:border-transparent transition-all"
                          />
                        </div>

                        <div>
                          <label htmlFor="lead-clinic" className="block text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300 mb-1.5">
                            Clinic Name <span className="text-red-500">*</span>
                          </label>
                          <input
                            id="lead-clinic"
                            type="text"
                            required
                            aria-required="true"
                            aria-invalid={Boolean(state === 'error' && error)}
                            aria-describedby={state === 'error' && error ? 'lead-form-error' : undefined}
                            value={form.clinic_name}
                            onChange={setField('clinic_name')}
                            placeholder="Sharma Multispecialty Dental"
                            autoComplete="organization"
                            className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-slate-300 dark:border-slate-600 dark:bg-slate-700/60 dark:text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:border-transparent transition-all"
                          />
                        </div>
                      </div>

                      <div className="grid sm:grid-cols-2 gap-4">
                        <div>
                          <label htmlFor="lead-phone" className="block text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300 mb-1.5">
                            Phone / WhatsApp Number <span className="text-red-500">*</span>
                          </label>
                          <input
                            id="lead-phone"
                            type="tel"
                            required
                            aria-required="true"
                            aria-invalid={Boolean(state === 'error' && error)}
                            aria-describedby={state === 'error' && error ? 'lead-form-error' : undefined}
                            value={form.phone}
                            onChange={setField('phone')}
                            placeholder="+91 98765 43210"
                            autoComplete="tel"
                            inputMode="tel"
                            className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-slate-300 dark:border-slate-600 dark:bg-slate-700/60 dark:text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:border-transparent transition-all"
                          />
                        </div>

                        <div>
                          <label htmlFor="lead-email" className="block text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300 mb-1.5">
                            Email Address <span className="text-red-500">*</span>
                          </label>
                          <input
                            id="lead-email"
                            type="email"
                            required
                            aria-required="true"
                            aria-invalid={Boolean(state === 'error' && error)}
                            aria-describedby={state === 'error' && error ? 'lead-form-error' : undefined}
                            value={form.email}
                            onChange={setField('email')}
                            placeholder="dr.sharma@clinic.in"
                            autoComplete="email"
                            className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-slate-300 dark:border-slate-600 dark:bg-slate-700/60 dark:text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:border-transparent transition-all"
                          />
                        </div>
                      </div>

                      <div>
                        <label htmlFor="lead-message" className="block text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300 mb-1.5">
                          Clinic Specialty &amp; Estimated Daily Calls (Optional)
                        </label>
                        <textarea
                          id="lead-message"
                          rows={3}
                          value={form.message}
                          onChange={setField('message')}
                          placeholder="E.g., Dental clinic with 2 doctors, receiving around 25 booking calls per day."
                          className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-slate-300 dark:border-slate-600 dark:bg-slate-700/60 dark:text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:border-transparent transition-all"
                        />
                      </div>

                      {/* Honeypot field (hidden from humans, trapped by spam bots) */}
                      <div aria-hidden="true" className="absolute -left-[9999px] top-auto w-px h-px overflow-hidden">
                        <label htmlFor="lead-website">Company Website</label>
                        <input
                          id="lead-website"
                          tabIndex={-1}
                          autoComplete="off"
                          value={honeypot}
                          onChange={(e) => setHoneypot(e.target.value)}
                        />
                      </div>

                      <div className="pt-2">
                        <label className="flex items-start gap-3 cursor-pointer select-none">
                          <input
                            type="checkbox"
                            required
                            aria-required="true"
                            checked={form.consent}
                            onChange={setField('consent')}
                            className="mt-1 h-4 w-4 rounded border-slate-300 text-blue-600 focus-visible:ring-2 focus-visible:ring-blue-500 shrink-0"
                          />
                          <span className="text-xs text-slate-600 dark:text-slate-300 leading-normal">
                            I agree to be contacted by MediBot via phone, WhatsApp, or email for the live product demo and accept the{' '}
                            <a href="#privacy" className="text-blue-600 dark:text-blue-400 font-semibold hover:underline focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-blue-500 rounded">
                              privacy terms
                            </a>
                            . <span className="text-red-500">*</span>
                          </span>
                        </label>
                      </div>

                      <button
                        type="submit"
                        disabled={state === 'sending'}
                        className="w-full inline-flex items-center justify-center gap-2 bg-blue-600 hover:bg-blue-700 text-white font-bold text-base px-6 py-4 rounded-xl shadow-lg shadow-blue-600/30 transition-all disabled:opacity-60 cursor-pointer transform hover:-translate-y-0.5 active:translate-y-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-400"
                      >
                        {state === 'sending' ? (
                          <>
                            <Loader2 size={18} className="animate-spin" aria-hidden="true" />
                            Submitting Demo Request...
                          </>
                        ) : (
                          <>
                            <Send size={18} aria-hidden="true" />
                            Request Your Free Clinic Demo
                          </>
                        )}
                      </button>

                      <p className="text-center text-[11px] text-slate-400">
                        🔒 Your information is safe with us. We never sell or share clinical contact details.
                      </p>
                    </form>
                  )}
                </div>
              </div>
            </div>
          </div>
        </Section>

        {/* ------------------------------------------------------------ Privacy & Disclaimer */}
        <Section id="privacy" ariaLabel="Privacy and Compliance Notice" className="py-12 bg-white dark:bg-slate-950 border-t border-slate-200 dark:border-slate-800 text-xs text-slate-500 dark:text-slate-400">
          <div className="max-w-4xl mx-auto space-y-3">
            <h4 className="font-bold text-slate-700 dark:text-slate-300 text-sm">Privacy Notice &amp; Compliance</h4>
            <p className="leading-relaxed">
              MediBot is committed to safeguarding patient and clinic privacy. Contact information collected via this demonstration form is solely utilized for scheduling your guided demonstration and setting up your clinic account. In accordance with clinical data ethics, patient information captured during call simulations is encrypted and never repurposed for advertising.
            </p>
          </div>
        </Section>
      </main>

      {/* ------------------------------------------------------------ Footer */}
      <footer role="contentinfo" className="px-5 sm:px-8 py-10 bg-slate-900 text-slate-300 border-t border-slate-800">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row items-center justify-between gap-6 text-xs sm:text-sm">
          <div className="flex items-center gap-2.5">
            <div className="bg-blue-600 p-2 rounded-xl text-white">
              <Stethoscope size={20} aria-hidden="true" />
            </div>
            <div>
              <span className="text-base font-black text-white">MediBot</span>
              <span className="text-xs text-slate-400 block">AI Receptionist for Indian Clinics</span>
            </div>
          </div>

          <nav aria-label="Footer Navigation" className="flex flex-wrap items-center justify-center gap-6 text-slate-400 font-medium">
            <a href="#hero" className="hover:text-white transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-blue-400 rounded">Home</a>
            <a href="#benefits" className="hover:text-white transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-blue-400 rounded">Benefits</a>
            <a href="#features" className="hover:text-white transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-blue-400 rounded">Features</a>
            <a href="#pricing" className="hover:text-white transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-blue-400 rounded">Pricing</a>
            <a href="#faq" className="hover:text-white transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-blue-400 rounded">FAQ</a>
            <Link to="/register" className="text-blue-400 hover:text-blue-300 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-blue-400 rounded">Clinic Onboarding</Link>
            <Link to="/login" className="text-blue-400 hover:text-blue-300 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-blue-400 rounded">Clinic Sign In</Link>
          </nav>

          <p className="text-slate-500 text-center md:text-right">
            © {new Date().getFullYear()} MediBot Healthcare AI. All rights reserved. Made in India.
          </p>
        </div>
      </footer>
    </div>
  );
}
