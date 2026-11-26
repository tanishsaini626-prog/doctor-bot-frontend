import { useState, useEffect, useRef, useCallback } from 'react';
import { Link } from 'react-router-dom';
import {
  Mic,
  MicOff,
  Phone,
  PhoneOff,
  Send,
  Volume2,
  VolumeX,
  CheckCircle2,
  AlertCircle,
  Loader2,
  Bot,
  User,
  Calendar,
  Clock,
  Stethoscope,
  Sparkles,
  RefreshCw,
} from 'lucide-react';
import api from '../api';

const LANGUAGES = [
  { code: 'hi', label: 'हिंदी (Hindi)' },
  { code: 'hinglish', label: 'Hinglish' },
  { code: 'en', label: 'English' },
];

const QUICK_PHRASES = {
  hi: ['मेरा नाम राहुल वर्मा है', '9876543210', 'बुखार और सिरदर्द है', 'कल सुबह 10 बजे', 'हाँ, कन्फर्म कर दो', 'नहीं, समय बदल दो'],
  hinglish: ['Mera naam Rahul Verma hai', '9876543210', 'Bukhar aur sirdard hai', 'Kal subah 10 baje', 'Haan, confirm kar do', 'Nahi, time badal do'],
  en: ['My name is Rahul Verma', '9876543210', 'Fever and headache', 'Tomorrow at 10 AM', 'Yes, confirm booking', 'No, change the time'],
};

function blobToBase64(blob) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      const result = String(reader.result || '');
      const commaIdx = result.indexOf(',');
      resolve(commaIdx >= 0 ? result.slice(commaIdx + 1) : result);
    };
    reader.onerror = reject;
    reader.readAsDataURL(blob);
  });
}

function formatTimer(seconds) {
  const m = String(Math.floor(seconds / 60)).padStart(2, '0');
  const s = String(seconds % 60).padStart(2, '0');
  return `${m}:${s}`;
}

export default function AiReceptionist() {
  const [capabilities, setCapabilities] = useState(null);
  const [language, setLanguage] = useState('hi');
  const [selectedDoctorId, setSelectedDoctorId] = useState('');
  const [micPermission, setMicPermission] = useState('prompt'); // prompt | granted | denied | unsupported
  const [audioMuted, setAudioMuted] = useState(false);

  const [sessionId, setSessionId] = useState(null);
  const [callStatus, setCallStatus] = useState('idle'); // idle | active | awaiting_confirm | confirmed | ended | emergency
  const [callSeconds, setCallSeconds] = useState(0);
  const [busy, setBusy] = useState(false);
  const [recording, setRecording] = useState(false);
  const [speaking, setSpeaking] = useState(false);

  const [messages, setMessages] = useState([]);
  const [slots, setSlots] = useState({
    name: null,
    phone: null,
    reason: null,
    date: null,
    time_slot: null,
    time_slot_display: null,
  });
  const [doctorName, setDoctorName] = useState('');
  const [alternatives, setAlternatives] = useState([]);
  const [appointment, setAppointment] = useState(null);
  const [textInput, setTextInput] = useState('');
  const [error, setError] = useState('');

  const mediaRecorderRef = useRef(null);
  const audioChunksRef = useRef([]);
  const streamRef = useRef(null);
  const audioPlayerRef = useRef(null);
  const transcriptEndRef = useRef(null);

  // Load local voice capabilities & clinic doctors on mount, and warm up local worker safely
  useEffect(() => {
    let mounted = true;
    api.get('/api/receptionist/capabilities')
      .then((res) => {
        if (!mounted) return;
        setCapabilities(res.data);
        if (res.data?.doctors?.length > 0) {
          setSelectedDoctorId(res.data.doctors[0]._id || '');
        }
        if (res.data?.voice?.available) {
          api.post('/api/receptionist/warmup').catch(() => {});
        }
      })
      .catch((err) => {
        if (!mounted) return;
        setError(err.userMessage || err.response?.data?.error || 'Could not load AI Receptionist capabilities.');
      });
    return () => { mounted = false; };
  }, []);

  // Check browser microphone permission state
  useEffect(() => {
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      setMicPermission('unsupported');
      return;
    }
    if (navigator.permissions && navigator.permissions.query) {
      navigator.permissions.query({ name: 'microphone' })
        .then((perm) => {
          setMicPermission(perm.state);
          perm.onchange = () => setMicPermission(perm.state);
        })
        .catch(() => setMicPermission('prompt'));
    }
  }, []);

  // Live call duration timer
  useEffect(() => {
    if (!sessionId || callStatus === 'ended' || callStatus === 'confirmed' || callStatus === 'emergency') {
      return undefined;
    }
    const interval = setInterval(() => setCallSeconds((s) => s + 1), 1000);
    return () => clearInterval(interval);
  }, [sessionId, callStatus]);

  // Auto-scroll transcript
  useEffect(() => {
    transcriptEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  // Cleanup audio & media stream on unmount
  useEffect(() => {
    return () => {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((t) => t.stop());
      }
      if (audioPlayerRef.current) {
        audioPlayerRef.current.pause();
      }
      if (window.speechSynthesis) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  const playReplyAudio = useCallback((audioObj, fallbackText, langCode) => {
    if (audioMuted) return;
    if (audioPlayerRef.current) {
      audioPlayerRef.current.pause();
    }
    if (window.speechSynthesis) {
      window.speechSynthesis.cancel();
    }

    if (audioObj && audioObj.audio_base64) {
      try {
        const src = `data:${audioObj.mime_type || 'audio/wav'};base64,${audioObj.audio_base64}`;
        const player = new Audio(src);
        audioPlayerRef.current = player;
        setSpeaking(true);
        player.onended = () => setSpeaking(false);
        player.onerror = () => setSpeaking(false);
        player.play().catch(() => setSpeaking(false));
        return;
      } catch {
        setSpeaking(false);
      }
    }

    // Browser Web Speech Synthesis fallback when local Kokoro audio is unavailable
    if (fallbackText && window.speechSynthesis) {
      try {
        const utter = new SpeechSynthesisUtterance(fallbackText);
        utter.lang = langCode === 'en' ? 'en-IN' : 'hi-IN';
        setSpeaking(true);
        utter.onend = () => setSpeaking(false);
        utter.onerror = () => setSpeaking(false);
        window.speechSynthesis.speak(utter);
      } catch {
        setSpeaking(false);
      }
    }
  }, [audioMuted]);

  const handleStartCall = async () => {
    setError('');
    setBusy(true);
    setAppointment(null);
    setAlternatives([]);
    setMessages([]);
    setCallSeconds(0);
    setSlots({ name: null, phone: null, reason: null, date: null, time_slot: null, time_slot_display: null });

    try {
      const res = await api.post('/api/receptionist/sessions', {
        language,
        doctorId: selectedDoctorId || null,
        speak: !audioMuted && !!capabilities?.voice?.tts?.available,
      });
      const data = res.data;
      setSessionId(data.session_id);
      setCallStatus(data.status || 'active');
      setDoctorName(data.doctor_name || '');
      setSlots(data.slots || {});
      setMessages([
        {
          id: `msg_${Date.now()}`,
          role: 'assistant',
          text: data.reply,
          at: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          audio: data.audio || null,
        },
      ]);
      playReplyAudio(data.audio, data.reply, data.language || language);
    } catch (err) {
      const msg = err.response?.data?.error || 'Could not start test call. Check your subscription or connection.';
      setError(msg);
      setCallStatus('idle');
    } finally {
      setBusy(false);
    }
  };

  const handleEndCall = async () => {
    if (recording && mediaRecorderRef.current) {
      mediaRecorderRef.current.stop();
      setRecording(false);
    }
    if (audioPlayerRef.current) audioPlayerRef.current.pause();
    if (window.speechSynthesis) window.speechSynthesis.cancel();
    setSpeaking(false);

    if (!sessionId) {
      setCallStatus('idle');
      return;
    }

    setBusy(true);
    try {
      const res = await api.post(`/api/receptionist/sessions/${sessionId}/end`);
      const data = res.data;
      setCallStatus(data.status || 'ended');
      setMessages((prev) => [
        ...prev,
        {
          id: `msg_end_${Date.now()}`,
          role: 'assistant',
          text: data.reply || 'Test call ended.',
          at: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        },
      ]);
    } catch {
      setCallStatus('ended');
    } finally {
      setBusy(false);
    }
  };

  const sendTextTurn = async (inputText) => {
    const clean = String(inputText || '').trim();
    if (!clean || !sessionId || busy) return;
    setError('');
    setBusy(true);
    setTextInput('');

    setMessages((prev) => [
      ...prev,
      {
        id: `usr_${Date.now()}`,
        role: 'user',
        text: clean,
        at: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      },
    ]);

    try {
      const res = await api.post(`/api/receptionist/sessions/${sessionId}/turn`, {
        text: clean,
        speak: !audioMuted && !!capabilities?.voice?.tts?.available,
      });
      const data = res.data;
      setCallStatus(data.status || 'active');
      if (data.slots) setSlots(data.slots);
      setAlternatives(Array.isArray(data.alternatives) ? data.alternatives : []);
      if (data.appointment) setAppointment(data.appointment);

      setMessages((prev) => [
        ...prev,
        {
          id: `ai_${Date.now()}`,
          role: 'assistant',
          text: data.reply,
          at: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          audio: data.audio || null,
        },
      ]);
      playReplyAudio(data.audio, data.reply, language);
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to process message. Please try again.');
    } finally {
      setBusy(false);
    }
  };

  const handleToggleRecording = async () => {
    if (!sessionId || busy) return;
    setError('');

    if (recording && mediaRecorderRef.current) {
      mediaRecorderRef.current.stop();
      setRecording(false);
      return;
    }

    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      setMicPermission('unsupported');
      setError('Microphone recording is not supported in this browser. Please use the text input below.');
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;
      setMicPermission('granted');

      const mimeType = MediaRecorder.isTypeSupported('audio/webm;codecs=opus')
        ? 'audio/webm;codecs=opus'
        : (MediaRecorder.isTypeSupported('audio/webm') ? 'audio/webm' : '');

      const recorder = mimeType ? new MediaRecorder(stream, { mimeType }) : new MediaRecorder(stream);
      mediaRecorderRef.current = recorder;
      audioChunksRef.current = [];

      recorder.ondataavailable = (ev) => {
        if (ev.data && ev.data.size > 0) audioChunksRef.current.push(ev.data);
      };

      recorder.onstop = async () => {
        stream.getTracks().forEach((t) => t.stop());
        const blob = new Blob(audioChunksRef.current, { type: mimeType || 'audio/webm' });
        if (blob.size < 200) {
          setError('Recording was too short or silent. Please hold/speak clearly or use text input.');
          return;
        }
        setBusy(true);
        try {
          const audioBase64 = await blobToBase64(blob);
          const res = await api.post(`/api/receptionist/sessions/${sessionId}/audio`, {
            audio_base64: audioBase64,
            mime_type: blob.type || 'audio/webm',
            speak: !audioMuted && !!capabilities?.voice?.tts?.available,
          });
          const data = res.data;
          if (data.transcript) {
            setMessages((prev) => [
              ...prev,
              {
                id: `usr_mic_${Date.now()}`,
                role: 'user',
                text: data.transcript,
                viaVoice: true,
                at: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
              },
            ]);
          } else {
            setError('Could not detect speech in the recording. Please speak clearly or type below.');
          }
          setCallStatus(data.status || 'active');
          if (data.slots) setSlots(data.slots);
          setAlternatives(Array.isArray(data.alternatives) ? data.alternatives : []);
          if (data.appointment) setAppointment(data.appointment);

          setMessages((prev) => [
            ...prev,
            {
              id: `ai_mic_${Date.now()}`,
              role: 'assistant',
              text: data.reply,
              at: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
              audio: data.audio || null,
            },
          ]);
          playReplyAudio(data.audio, data.reply, language);
        } catch (err) {
          const msg = err.response?.data?.error
            || 'Local speech recognition failed. Please continue using the text input fallback below.';
          setError(msg);
        } finally {
          setBusy(false);
        }
      };

      recorder.start();
      setRecording(true);
    } catch (err) {
      if (err.name === 'NotAllowedError' || err.name === 'PermissionDeniedError') {
        setMicPermission('denied');
        setError('Microphone permission was denied. Allow microphone access in your browser settings, or use the text input fallback below.');
      } else {
        setError('Could not access microphone: ' + (err.message || 'Unknown error'));
      }
    }
  };

  const isCallLive = !!sessionId && !['ended', 'confirmed', 'emergency'].includes(callStatus);

  const micBadgeColor = {
    granted: 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border-emerald-500/30',
    denied: 'bg-rose-500/15 text-rose-600 dark:text-rose-400 border-rose-500/30',
    prompt: 'bg-amber-500/15 text-amber-600 dark:text-amber-400 border-amber-500/30',
    unsupported: 'bg-slate-500/15 text-slate-500 border-slate-500/30',
  }[micPermission];

  return (
    <div className="max-w-7xl mx-auto space-y-6">
      {/* Top Control & Status Bar */}
      <div className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700/70 p-5 shadow-sm">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex items-start gap-3.5">
            <div className="p-3 rounded-xl bg-gradient-to-tr from-blue-600 to-indigo-500 text-white shadow-md shadow-blue-500/20">
              <Bot size={24} />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h3 className="text-base font-bold text-slate-900 dark:text-white">
                  Browser AI Receptionist Simulator
                </h3>
                <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-blue-500/10 text-blue-600 dark:text-blue-400 border border-blue-500/20">
                  ₹0 Local Demo Mode
                </span>
                <span className={`text-[11px] font-semibold px-2.5 py-0.5 rounded-full border ${micBadgeColor}`}>
                  Mic: {micPermission}
                </span>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                Test live Hindi, Hinglish, and English voice booking directly in your browser. Simulated calls do not consume billable call minutes.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <select
              value={language}
              onChange={(e) => setLanguage(e.target.value)}
              disabled={isCallLive}
              aria-label="Conversation Language"
              className="text-xs font-medium bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 text-slate-700 dark:text-slate-200 disabled:opacity-50"
            >
              {LANGUAGES.map((l) => (
                <option key={l.code} value={l.code}>{l.label}</option>
              ))}
            </select>

            {capabilities?.doctors?.length > 0 && (
              <select
                value={selectedDoctorId}
                onChange={(e) => setSelectedDoctorId(e.target.value)}
                disabled={isCallLive}
                aria-label="Select Doctor"
                className="text-xs font-medium bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 text-slate-700 dark:text-slate-200 disabled:opacity-50"
              >
                {capabilities.doctors.map((d) => (
                  <option key={d._id} value={d._id}>{d.name} ({d.specialty})</option>
                ))}
              </select>
            )}

            <button
              type="button"
              onClick={() => setAudioMuted((m) => !m)}
              className="p-2 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors"
              title={audioMuted ? 'Unmute AI Voice' : 'Mute AI Voice'}
            >
              {audioMuted ? <VolumeX size={18} /> : <Volume2 size={18} />}
            </button>

            {!isCallLive ? (
              <button
                type="button"
                onClick={handleStartCall}
                disabled={busy}
                className="flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold bg-emerald-600 hover:bg-emerald-700 text-white shadow-sm transition-colors disabled:opacity-50"
              >
                {busy ? <Loader2 size={15} className="animate-spin" /> : <Phone size={15} />}
                Start Test Call
              </button>
            ) : (
              <button
                type="button"
                onClick={handleEndCall}
                disabled={busy}
                className="flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold bg-rose-600 hover:bg-rose-700 text-white shadow-sm transition-colors disabled:opacity-50"
              >
                <PhoneOff size={15} />
                End Test Call ({formatTimer(callSeconds)})
              </button>
            )}
          </div>
        </div>

        {/* Local Voice Model Indicators */}
        {capabilities?.voice && (
          <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-700/60 flex flex-wrap items-center gap-3 text-[11px] text-slate-500 dark:text-slate-400">
            <span className="inline-flex items-center gap-1.5">
              <Sparkles size={13} className="text-blue-500" />
              STT: <strong className="text-slate-700 dark:text-slate-200">{capabilities.voice.stt?.available ? capabilities.voice.stt.model : 'Text Fallback Only'}</strong>
            </span>
            <span>•</span>
            <span className="inline-flex items-center gap-1.5">
              <Volume2 size={13} className="text-indigo-500" />
              TTS: <strong className="text-slate-700 dark:text-slate-200">{capabilities.voice.tts?.available ? capabilities.voice.tts.model : 'Browser Speech Fallback'}</strong>
            </span>
            {speaking && (
              <span className="ml-auto inline-flex items-center gap-1.5 text-blue-600 dark:text-blue-400 font-semibold">
                <Volume2 size={13} className="animate-pulse" /> AI Speaking...
              </span>
            )}
          </div>
        )}

        {/* Demo Mode Notice */}
        <div className="mt-3 p-3 rounded-xl bg-amber-50/80 dark:bg-amber-950/30 border border-amber-200/70 dark:border-amber-900/40 text-[11px] text-amber-900 dark:text-amber-200 flex items-start gap-2">
          <Sparkles size={14} className="text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
          <div>
            <strong>Local Demonstration Mode:</strong> This is an interactive browser simulation to test your Hindi/Hinglish receptionist before routing real telephone calls. No telephony call minutes or WhatsApp charges are incurred (₹0 cost). Demonstration bookings are tagged as <strong>Browser Demo</strong> on your dashboard.
          </div>
        </div>
      </div>

      {/* Error Alert Banner */}
      {error && (
        <div className="flex items-start gap-3 p-4 rounded-xl bg-rose-50 dark:bg-rose-900/20 border border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300 text-sm">
          <AlertCircle size={18} className="shrink-0 mt-0.5" />
          <div className="flex-1">{error}</div>
          <button onClick={() => setError('')} className="text-xs font-semibold underline">Dismiss</button>
        </div>
      )}

      {/* Main 2-Column Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left 2 Columns: Live Conversation Transcript & Controls */}
        <div className="lg:col-span-2 bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700/70 shadow-sm flex flex-col h-[560px]">
          <div className="px-5 py-3.5 border-b border-slate-100 dark:border-slate-700/60 flex items-center justify-between">
            <span className="text-sm font-bold text-slate-800 dark:text-white">Live Conversation Transcript</span>
            <span className="text-[11px] font-semibold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300">
              State: {callStatus.replace('_', ' ')}
            </span>
          </div>

          {/* Messages */}
          <div className="flex-1 overflow-y-auto p-5 space-y-4">
            {messages.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center text-center text-slate-400 dark:text-slate-500 px-6">
                <Phone size={36} className="mb-3 opacity-40" />
                <p className="text-sm font-semibold text-slate-600 dark:text-slate-300">Ready for Browser Demo</p>
                <p className="text-xs mt-1 max-w-md">
                  Click <strong>Start Test Call</strong> to greet the AI receptionist. Speak using your microphone (offline Faster-Whisper + Kokoro TTS) or type responses in Hindi, Hinglish, or English.
                </p>
              </div>
            ) : (
              messages.map((m) => (
                <div key={m.id} className={`flex gap-3 ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                  {m.role === 'assistant' && (
                    <div className="w-8 h-8 rounded-full bg-blue-600 text-white flex items-center justify-center shrink-0 mt-0.5">
                      <Bot size={16} />
                    </div>
                  )}
                  <div
                    className={`max-w-[80%] rounded-2xl px-4 py-3 text-sm shadow-xs ${
                      m.role === 'user'
                        ? 'bg-blue-600 text-white rounded-br-md'
                        : 'bg-slate-100 dark:bg-slate-700/80 text-slate-800 dark:text-slate-100 rounded-bl-md'
                    }`}
                  >
                    <p className="leading-relaxed whitespace-pre-wrap">{m.text}</p>
                    <div className={`flex items-center gap-2 mt-1.5 text-[10px] ${m.role === 'user' ? 'text-blue-100 justify-end' : 'text-slate-400'}`}>
                      <span>{m.at}</span>
                      {m.viaVoice && <span>• Mic</span>}
                      {m.role === 'assistant' && (
                        <button
                          type="button"
                          onClick={() => playReplyAudio(m.audio, m.text, language)}
                          className="inline-flex items-center gap-1 text-blue-600 dark:text-blue-300 hover:underline font-medium"
                        >
                          <Volume2 size={11} /> Play
                        </button>
                      )}
                    </div>
                  </div>
                  {m.role === 'user' && (
                    <div className="w-8 h-8 rounded-full bg-slate-700 text-white flex items-center justify-center shrink-0 mt-0.5">
                      <User size={16} />
                    </div>
                  )}
                </div>
              ))
            )}
            {busy && (
              <div className="flex items-center gap-2 text-xs text-slate-400">
                <Loader2 size={14} className="animate-spin" /> Processing...
              </div>
            )}
            <div ref={transcriptEndRef} />
          </div>

          {/* Alternative Slot Suggestions (when unavailable) */}
          {alternatives.length > 0 && isCallLive && (
            <div className="px-5 py-2 bg-amber-50 dark:bg-amber-900/20 border-t border-amber-200 dark:border-amber-800/50 flex items-center gap-2 flex-wrap">
              <span className="text-[11px] font-semibold text-amber-700 dark:text-amber-300">Available Alternatives:</span>
              {alternatives.map((alt) => (
                <button
                  key={alt}
                  type="button"
                  onClick={() => sendTextTurn(alt)}
                  className="text-[11px] font-medium px-2.5 py-1 rounded-lg bg-white dark:bg-slate-800 border border-amber-300 dark:border-amber-700 text-amber-800 dark:text-amber-200 hover:bg-amber-100 transition-colors"
                >
                  {alt}
                </button>
              ))}
            </div>
          )}

          {/* Quick Demo Chips + Voice & Text Input Fallback */}
          <div className="p-4 border-t border-slate-100 dark:border-slate-700/60 space-y-2.5">
            {isCallLive && (
              <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
                {(QUICK_PHRASES[language] || QUICK_PHRASES.hi).map((phrase) => (
                  <button
                    key={phrase}
                    type="button"
                    onClick={() => sendTextTurn(phrase)}
                    disabled={busy}
                    className="shrink-0 text-[11px] px-2.5 py-1 rounded-full bg-slate-100 dark:bg-slate-700/70 hover:bg-blue-50 dark:hover:bg-blue-900/30 text-slate-600 dark:text-slate-300 hover:text-blue-600 dark:hover:text-blue-300 transition-colors"
                  >
                    {phrase}
                  </button>
                ))}
              </div>
            )}

            <form
              onSubmit={(e) => {
                e.preventDefault();
                sendTextTurn(textInput);
              }}
              className="flex items-center gap-2"
            >
              <button
                type="button"
                onClick={handleToggleRecording}
                disabled={!isCallLive || busy}
                className={`p-3 rounded-xl font-semibold text-xs flex items-center gap-1.5 transition-all disabled:opacity-40 ${
                  recording
                    ? 'bg-rose-600 text-white animate-pulse shadow-md shadow-rose-500/30'
                    : 'bg-slate-100 dark:bg-slate-700 text-slate-700 dark:text-slate-200 hover:bg-blue-600 hover:text-white'
                }`}
                title={recording ? 'Stop Recording & Send' : 'Record Voice (Offline Whisper)'}
              >
                {recording ? <MicOff size={18} /> : <Mic size={18} />}
                <span className="hidden sm:inline">{recording ? 'Stop & Send' : 'Speak'}</span>
              </button>

              <input
                type="text"
                value={textInput}
                onChange={(e) => setTextInput(e.target.value)}
                disabled={!isCallLive || busy || recording}
                placeholder={isCallLive ? 'Type your response (Hindi / Hinglish / English fallback)...' : 'Start a test call to begin...'}
                className="flex-1 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl px-4 py-2.5 text-sm text-slate-800 dark:text-slate-100 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/40 disabled:opacity-50"
              />

              <button
                type="submit"
                disabled={!isCallLive || busy || !textInput.trim()}
                className="p-3 rounded-xl bg-blue-600 hover:bg-blue-700 text-white transition-colors disabled:opacity-40"
                aria-label="Send message"
              >
                <Send size={18} />
              </button>
            </form>
          </div>
        </div>

        {/* Right Column: Live Extracted State + Confirmed Booking Summary */}
        <div className="space-y-6">
          {/* Conversation State Card */}
          <div className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700/70 p-5 shadow-sm">
            <h4 className="text-sm font-bold text-slate-800 dark:text-white mb-4 flex items-center gap-2">
              <Stethoscope size={16} className="text-blue-600" />
              Captured Appointment State
            </h4>
            <dl className="space-y-3 text-xs">
              {[
                { label: 'Patient Name', value: slots.name },
                { label: 'Phone Number', value: slots.phone },
                { label: 'Visit Reason', value: slots.reason },
                { label: 'Preferred Date', value: slots.date },
                { label: 'Time Slot', value: slots.time_slot_display || slots.time_slot },
                { label: 'Assigned Doctor', value: doctorName || 'Clinic Default' },
              ].map((row) => (
                <div key={row.label} className="flex items-center justify-between py-1.5 border-b border-slate-100 dark:border-slate-700/50 last:border-0">
                  <dt className="text-slate-500 dark:text-slate-400">{row.label}</dt>
                  <dd className={`font-semibold ${row.value ? 'text-slate-900 dark:text-white' : 'text-slate-400 italic'}`}>
                    {row.value || 'Waiting...'}
                  </dd>
                </div>
              ))}
            </dl>
          </div>

          {/* Appointment Confirmation Summary (ONLY after backend persistence) */}
          {appointment && appointment._id ? (
            <div className="bg-emerald-50 dark:bg-emerald-900/20 rounded-2xl border border-emerald-200 dark:border-emerald-800 p-5 shadow-sm space-y-3">
              <div className="flex items-center gap-2 text-emerald-700 dark:text-emerald-400">
                <CheckCircle2 size={20} />
                <h4 className="text-sm font-bold">Appointment Confirmed</h4>
              </div>
              <div className="text-xs space-y-1.5 text-emerald-900 dark:text-emerald-100">
                <p><strong>Booking ID:</strong> <code className="text-[11px]">{appointment._id}</code></p>
                <p><strong>Patient:</strong> {appointment.name}</p>
                <p><strong>Phone:</strong> {appointment.phone}</p>
                <p className="flex items-center gap-1.5"><Calendar size={12} /> {appointment.date}</p>
                <p className="flex items-center gap-1.5"><Clock size={12} /> {appointment.time_slot_display || appointment.time_slot}</p>
                <p><strong>Reason:</strong> {appointment.reason}</p>
              </div>
              <div className="pt-2 flex items-center gap-2">
                <Link
                  to="/app"
                  className="flex-1 text-center text-xs font-semibold py-2 px-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white transition-colors"
                >
                  View in Appointments
                </Link>
                <button
                  type="button"
                  onClick={handleStartCall}
                  className="inline-flex items-center gap-1 text-xs font-semibold py-2 px-3 rounded-xl border border-emerald-300 dark:border-emerald-700 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-100 dark:hover:bg-emerald-900/40"
                >
                  <RefreshCw size={13} /> New Call
                </button>
              </div>
            </div>
          ) : (
            <div className="bg-slate-50 dark:bg-slate-800/60 rounded-2xl border border-dashed border-slate-300 dark:border-slate-700 p-5 text-xs text-slate-500 dark:text-slate-400">
              <p className="font-semibold text-slate-700 dark:text-slate-300 mb-1">Explicit Confirmation Required</p>
              <p>
                Appointments are only created in the database after the receptionist reads back all details and the caller explicitly confirms (&ldquo;Haan&rdquo; / &ldquo;Yes&rdquo;).
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
