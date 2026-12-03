import React, { useEffect, useState, useCallback, useMemo, useRef } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  Home, FileText, TrendingUp, Award, Calendar, Sparkles, BarChart3,
  Trophy, Bell, Settings, Search, Flame, Play, CheckCircle2, Clock,
  AlertTriangle, LogOut, ArrowRight, ChevronDown, BookOpen, RefreshCw,
  Send, Menu, X, Bot, GraduationCap, Zap, Target, ShieldCheck, Users,
  Star, ChevronRight, Plus, Circle, CheckCircle, Activity, Cpu,
  MessageCircle, Brain, TrendingDown, Lightbulb, BookMarked, Layers,
  BarChart2, PieChart as PieIcon, Hash, Eye, Download, Filter,
} from 'lucide-react';
import {
  AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid,
  PieChart, Pie, Cell, BarChart, Bar, LineChart, Line, Legend,
} from 'recharts';
import api, { getSocket } from '../services/api';
import { useAuth } from '../context/AuthContext';
import ThemeToggle from '../components/ThemeToggle';

/* ══════════════════════════════════════
   STATUS META
══════════════════════════════════════ */
const STATUS_META = {
  STRONG: { cls: 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/35', bar: '#10B981', dot: '#34D399', label: 'Strong' },
  DEVELOPING: { cls: 'bg-blue-500/20 text-blue-300 border border-blue-500/35', bar: '#3B82F6', dot: '#60A5FA', label: 'Good' },
  NEEDS_REVISION: { cls: 'bg-amber-500/20 text-amber-300 border border-amber-500/35', bar: '#F59E0B', dot: '#FCD34D', label: 'Needs Work' },
  CRITICAL_GAP: { cls: 'bg-rose-500/20 text-rose-300 border border-rose-500/35', bar: '#F43F5E', dot: '#FB7185', label: 'Critical Gap' },
  INSUFFICIENT_EVIDENCE: { cls: 'bg-slate-500/20 text-slate-300 border border-slate-500/35', bar: '#64748B', dot: '#94A3B8', label: 'Insufficient' },
};

/* ══════════════════════════════════════
   AI ROBOT MASCOT
══════════════════════════════════════ */
function AiRobotMascot({ className = 'w-16 h-16', glowColor = '#22D3EE' }) {
  return (
    <svg viewBox="0 0 100 100" className={`${className} animate-float-slow`}
      style={{ filter: `drop-shadow(0 0 16px ${glowColor}80)` }} fill="none">
      <defs>
        <linearGradient id="botBodyG" x1="20" y1="15" x2="80" y2="85" gradientUnits="userSpaceOnUse">
          <stop stopColor="#C7D9FF" />
          <stop offset="0.5" stopColor="#A5B4FC" />
          <stop offset="1" stopColor="#818CF8" />
        </linearGradient>
        <linearGradient id="botVisorG" x1="28" y1="30" x2="72" y2="52" gradientUnits="userSpaceOnUse">
          <stop stopColor="#020617" />
          <stop offset="1" stopColor="#0F172A" />
        </linearGradient>
        <linearGradient id="botBodyLG" x1="20" y1="58" x2="80" y2="85" gradientUnits="userSpaceOnUse">
          <stop stopColor="#C7D9FF" />
          <stop offset="1" stopColor="#818CF8" />
        </linearGradient>
        <radialGradient id="eyeGlowL" cx="40%" cy="40%" r="60%">
          <stop stopColor="#67E8F9" />
          <stop offset="1" stopColor="#06B6D4" />
        </radialGradient>
        <radialGradient id="eyeGlowR" cx="40%" cy="40%" r="60%">
          <stop stopColor="#67E8F9" />
          <stop offset="1" stopColor="#06B6D4" />
        </radialGradient>
      </defs>
      {/* Antenna */}
      <line x1="50" y1="10" x2="50" y2="22" stroke="#67E8F9" strokeWidth="2.5" strokeLinecap="round"/>
      <circle cx="50" cy="8" r="4" fill="#22D3EE"/>
      <circle cx="50" cy="8" r="6" fill="rgba(34,211,238,0.25)"/>
      {/* Head */}
      <rect x="22" y="22" width="56" height="40" rx="16" fill="url(#botBodyG)"/>
      {/* Visor */}
      <rect x="30" y="30" width="40" height="22" rx="10" fill="url(#botVisorG)"/>
      <rect x="30" y="30" width="40" height="11" rx="10" fill="rgba(255,255,255,0.05)"/>
      {/* Eyes */}
      <circle cx="41" cy="41" r="4.5" fill="url(#eyeGlowL)"/>
      <circle cx="59" cy="41" r="4.5" fill="url(#eyeGlowR)"/>
      <circle cx="41" cy="41" r="6" fill="rgba(34,211,238,0.20)"/>
      <circle cx="59" cy="41" r="6" fill="rgba(34,211,238,0.20)"/>
      <circle cx="43" cy="39" r="1.5" fill="white" opacity="0.7"/>
      <circle cx="61" cy="39" r="1.5" fill="white" opacity="0.7"/>
      {/* Smile */}
      <path d="M42 48.5C45 51 55 51 58 48.5" stroke="#22D3EE" strokeWidth="2.2" strokeLinecap="round"/>
      {/* Body */}
      <rect x="30" y="64" width="40" height="24" rx="11" fill="url(#botBodyLG)"/>
      <circle cx="50" cy="76" r="5" fill="#3B82F6"/>
      <circle cx="50" cy="76" r="7" fill="rgba(59,130,246,0.25)"/>
      {/* Arms */}
      <rect x="13" y="34" width="8" height="16" rx="4" fill="#93C5FD"/>
      <rect x="79" y="34" width="8" height="16" rx="4" fill="#93C5FD"/>
    </svg>
  );
}

/* ══════════════════════════════════════
   CUSTOM CHART TOOLTIP
══════════════════════════════════════ */
function GlassTooltip({ active, payload, label }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="px-3 py-2 rounded-xl text-xs"
      style={{ background: 'rgba(10,16,42,0.95)', border: '1px solid rgba(99,130,255,0.25)', backdropFilter: 'blur(16px)' }}>
      <p className="text-[#94A3B8] mb-1 font-medium">{label}</p>
      {payload.map((p, i) => (
        <p key={i} style={{ color: p.color }} className="font-semibold">
          {p.name}: {p.value}%
        </p>
      ))}
    </div>
  );
}

/* ══════════════════════════════════════
   PROGRESS RING
══════════════════════════════════════ */
function ProgressRing({ pct = 70, size = 80, stroke = 7, color = '#3B82F6', label, sublabel }) {
  const r = (size - stroke) / 2;
  const circ = 2 * Math.PI * r;
  const offset = circ - (pct / 100) * circ;
  return (
    <div className="relative flex items-center justify-center" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="progress-ring" style={{ transform: 'rotate(-90deg)' }}>
        <defs>
          <linearGradient id="ringGrad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#3B82F6" />
            <stop offset="100%" stopColor="#8B5CF6" />
          </linearGradient>
        </defs>
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="rgba(99,130,255,0.12)" strokeWidth={stroke} />
        <circle cx={size / 2} cy={size / 2} r={r} fill="none"
          stroke="url(#ringGrad)" strokeWidth={stroke}
          strokeDasharray={circ} strokeDashoffset={offset}
          strokeLinecap="round" style={{ transition: 'stroke-dashoffset 1.2s cubic-bezier(0.4,0,0.2,1)' }} />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="text-white font-bold" style={{ fontSize: size < 70 ? 12 : 15 }}>{pct}%</span>
        {sublabel && <span className="text-[9px] text-[#94A3B8]">{sublabel}</span>}
      </div>
    </div>
  );
}

/* ══════════════════════════════════════
   INTERACTIVE PRACTICE & QUESTION VIEWER
══════════════════════════════════════ */
function PracticeSection() {
  const [bank, setBank] = useState({ questions: [], semesters: [4, 5, 6], subjects: [], topics: [], teacherNotes: [] });
  const [semester, setSemester] = useState('ALL');
  const [subject, setSubject] = useState('ALL');
  const [topic, setTopic] = useState('ALL');
  const [importantOnly, setImportantOnly] = useState(false);
  const [loading, setLoading] = useState(true);

  const [mode, setMode] = useState('browse'); // 'browse' | 'quiz' | 'result'
  const [showAnswers, setShowAnswers] = useState({});
  const [quizCount, setQuizCount] = useState(10);
  const [quizQs, setQuizQs] = useState([]);
  const [quizIdx, setQuizIdx] = useState(0);
  const [answers, setAnswers] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [quizResult, setQuizResult] = useState(null);

  const fetchBank = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (semester !== 'ALL') params.set('semester', semester);
      if (subject !== 'ALL') params.set('subject', subject);
      if (topic !== 'ALL') params.set('topic', topic);
      if (importantOnly) params.set('importantOnly', 'true');
      const res = await api.get(`/student/practice-bank?${params.toString()}`);
      setBank(res.data);
    } finally {
      setLoading(false);
    }
  }, [semester, subject, topic, importantOnly]);

  useEffect(() => {
    fetchBank();
  }, [fetchBank]);

  const startQuiz = (countOverride) => {
    const count = countOverride || quizCount;
    const pool = bank.questions.slice(0, count);
    if (pool.length === 0) return;
    setQuizQs(pool);
    setQuizIdx(0);
    setAnswers({});
    setQuizResult(null);
    setMode('quiz');
  };

  const submitQuiz = async () => {
    setSubmitting(true);
    try {
      const res = await api.post('/student/practice/submit', {
        subject: subject === 'ALL' ? 'Mixed Subjects' : subject,
        semester: semester === 'ALL' ? 6 : Number(semester),
        questionIds: quizQs.map((q) => q.id),
        answers,
      });
      setQuizResult(res.data.result);
      setMode('result');
    } finally {
      setSubmitting(false);
    }
  };

  const subjectOptions = bank.subjects?.length
    ? bank.subjects.filter((s) => semester === 'ALL' || Number(s.semester) === Number(semester))
    : [];

  if (mode === 'quiz' && quizQs.length > 0) {
    const q = quizQs[quizIdx];
    const answeredCount = Object.keys(answers).length;
    return (
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-lg font-bold text-white">Practice Quiz · {subject === 'ALL' ? 'All Subjects' : subject}</h2>
            <p className="text-xs text-[#64748B]">Question {quizIdx + 1} of {quizQs.length} · {answeredCount} answered</p>
          </div>
          <div className="flex items-center gap-2">
            <button type="button" onClick={() => setMode('browse')} className="btn-secondary text-xs py-1.5 px-3">Exit Quiz</button>
            <button type="button" onClick={submitQuiz} disabled={submitting} className="btn-primary text-xs py-1.5 px-4">
              {submitting ? 'Grading...' : 'Submit Quiz'}
            </button>
          </div>
        </div>

        <div className="w-full h-1.5 rounded-full bg-white/10 overflow-hidden">
          <div className="h-full bg-gradient-to-r from-[#3B82F6] to-[#8B5CF6] transition-all"
            style={{ width: `${((quizIdx + 1) / quizQs.length) * 100}%` }} />
        </div>

        <div className="liquid-glass p-6 rounded-2xl space-y-4">
          <div className="flex flex-wrap items-center gap-2 text-[11px]">
            {q.isImportant && <span className="px-2 py-0.5 rounded-full bg-rose-500/20 text-rose-300 font-bold">★ VERY IMPORTANT</span>}
            <span className="px-2 py-0.5 rounded-full bg-blue-500/15 text-blue-300">Sem {q.semester || 6} · {q.subject}</span>
            <span className="px-2 py-0.5 rounded-full bg-white/5 text-[#94A3B8]">{q.topic}</span>
            <span className="px-2 py-0.5 rounded-full bg-white/5 text-[#94A3B8]">{q.difficulty}</span>
          </div>
          <p className="text-sm font-semibold text-white leading-relaxed">{q.stem}</p>
          <div className="space-y-2">
            {(q.options || []).map((opt) => {
              const selected = answers[q.id] === opt.key;
              return (
                <button key={opt.key} type="button"
                  onClick={() => setAnswers((prev) => ({ ...prev, [q.id]: opt.key }))}
                  className={`w-full text-left p-3.5 rounded-xl text-xs border transition-all flex items-center gap-3 ${
                    selected
                      ? 'bg-blue-500/25 border-blue-400/70 text-white font-semibold'
                      : 'bg-[#0A1228]/70 border-white/10 text-[#CBD5E1] hover:border-white/25'
                  }`}>
                  <span className={`w-6 h-6 rounded-lg flex items-center justify-center font-bold shrink-0 ${
                    selected ? 'bg-blue-500 text-white' : 'bg-white/5 text-[#94A3B8]'
                  }`}>{opt.key}</span>
                  <span>{opt.text}</span>
                </button>
              );
            })}
          </div>
          <div className="flex items-center justify-between pt-2">
            <button type="button" disabled={quizIdx === 0} onClick={() => setQuizIdx((i) => i - 1)}
              className="btn-secondary text-xs py-2 px-4 disabled:opacity-40">Previous</button>
            {quizIdx < quizQs.length - 1 ? (
              <button type="button" onClick={() => setQuizIdx((i) => i + 1)} className="btn-primary text-xs py-2 px-4">
                Next <ArrowRight className="w-3.5 h-3.5" />
              </button>
            ) : (
              <button type="button" onClick={submitQuiz} disabled={submitting} className="btn-primary text-xs py-2 px-5">
                {submitting ? 'Submitting...' : 'Finish & View Score'}
              </button>
            )}
          </div>
        </div>
      </div>
    );
  }

  if (mode === 'result' && quizResult) {
    return (
      <div className="space-y-5">
        <div className="liquid-glass p-6 rounded-2xl flex flex-wrap items-center justify-between gap-4">
          <div>
            <span className="section-badge mb-2">Practice Quiz Completed</span>
            <h2 className="text-xl font-black text-white">{quizResult.examTitle}</h2>
            <p className="text-xs text-[#94A3B8] mt-1">
              Score: {quizResult.score}/{quizResult.totalMarks} · {quizResult.correctCount}/{quizResult.totalQuestions} Correct · Real-time Daily/Monthly Report updated!
            </p>
          </div>
          <div className="flex items-center gap-3">
            <div className="text-right">
              <p className="text-3xl font-black text-[#22D3EE]">{quizResult.percentage}%</p>
              <p className="text-[11px] text-[#94A3B8]">Accuracy</p>
            </div>
            <button type="button" onClick={() => setMode('browse')} className="btn-primary text-xs py-2 px-4">
              Back to Practice Bank
            </button>
          </div>
        </div>

        <div className="space-y-3">
          {quizResult.questionReview.map((r, i) => (
            <div key={r.id} className={`liquid-glass p-4 rounded-2xl border ${r.isCorrect ? 'border-emerald-500/25' : 'border-rose-500/25'}`}>
              <div className="flex items-center gap-2 text-[11px] mb-1.5">
                <span className={`font-bold ${r.isCorrect ? 'text-emerald-400' : 'text-rose-400'}`}>
                  {r.isCorrect ? '✓ Correct' : '✗ Incorrect'}
                </span>
                <span className="text-[#64748B]">Q{i + 1} · {r.topic}</span>
                {r.isImportant && <span className="px-2 py-0.5 rounded bg-rose-500/20 text-rose-300 font-bold">★ VERY IMPORTANT</span>}
              </div>
              <p className="text-xs font-semibold text-white mb-2">{r.stem}</p>
              <p className="text-[11px] text-[#94A3B8]">
                Your answer: <strong className="text-white">{r.selectedKey || 'Skipped'}</strong> · Correct: <strong className="text-emerald-400">{r.correctKey}</strong>
              </p>
              {r.explanation && <p className="text-[11px] text-[#67E8F9] mt-1.5">{r.explanation}</p>}
            </div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-white">Practice Tests & Approved Question Bank</h2>
          <p className="text-xs text-[#64748B]">Select Semester, Subject, and Topic to study teacher-approved questions or take an interactive quiz.</p>
        </div>
        <div className="flex items-center gap-2">
          <select value={quizCount} onChange={(e) => setQuizCount(Number(e.target.value))}
            className="px-3 py-2 rounded-xl text-xs bg-[#0A1228]/80 border border-white/10 text-white">
            <option value={5}>5 Qs Quiz</option>
            <option value={10}>10 Qs Quiz</option>
            <option value={15}>15 Qs Quiz</option>
            <option value={20}>20 Qs Quiz</option>
          </select>
          <button type="button" onClick={() => startQuiz()} disabled={bank.questions.length === 0}
            className="btn-primary text-xs py-2 px-4 disabled:opacity-40">
            <Play className="w-3.5 h-3.5" /> Start Practice Quiz ({Math.min(quizCount, bank.questions.length)})
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="liquid-glass p-4 rounded-2xl grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 items-center">
        <div>
          <label className="block text-[10px] text-[#94A3B8] mb-1">Semester</label>
          <select value={semester} onChange={(e) => { setSemester(e.target.value); setSubject('ALL'); }}
            className="w-full px-3 py-2 rounded-xl text-xs bg-[#0A1228]/80 border border-white/10 text-white">
            <option value="ALL">All Semesters</option>
            {(bank.semesters || [4, 5, 6]).map((s) => <option key={s} value={s}>Semester {s}</option>)}
          </select>
        </div>
        <div>
          <label className="block text-[10px] text-[#94A3B8] mb-1">Subject</label>
          <select value={subject} onChange={(e) => setSubject(e.target.value)}
            className="w-full px-3 py-2 rounded-xl text-xs bg-[#0A1228]/80 border border-white/10 text-white">
            <option value="ALL">All Subjects</option>
            {subjectOptions.map((s) => <option key={s.id} value={s.name}>{s.code} · {s.name}</option>)}
          </select>
        </div>
        <div>
          <label className="block text-[10px] text-[#94A3B8] mb-1">Topic</label>
          <select value={topic} onChange={(e) => setTopic(e.target.value)}
            className="w-full px-3 py-2 rounded-xl text-xs bg-[#0A1228]/80 border border-white/10 text-white">
            <option value="ALL">All Topics</option>
            {(bank.topics || []).map((t) => <option key={t} value={t}>{t}</option>)}
          </select>
        </div>
        <label className="flex items-center gap-2 text-xs text-rose-300 font-semibold pt-4 cursor-pointer">
          <input type="checkbox" checked={importantOnly} onChange={(e) => setImportantOnly(e.target.checked)}
            className="accent-rose-500" />
          ★ Very Important Only ({bank.questions.filter((q) => q.isImportant).length})
        </label>
      </div>

      {/* Questions List (Study Reference Mode) */}
      {loading ? (
        <div className="p-10 text-center text-xs text-[#64748B]">Loading approved questions...</div>
      ) : bank.questions.length === 0 ? (
        <div className="liquid-glass p-10 text-center rounded-2xl">
          <p className="text-sm font-semibold text-white">No approved questions match these filters</p>
          <p className="text-xs text-[#64748B] mt-1">Try selecting "All Semesters" or ask your Faculty to approve generated questions.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {bank.questions.map((q, idx) => {
            const revealed = Boolean(showAnswers[q.id]);
            return (
              <div key={q.id} className="liquid-glass p-4 rounded-2xl space-y-2.5">
                <div className="flex flex-wrap items-center gap-2 text-[10px]">
                  {q.isImportant && <span className="px-2 py-0.5 rounded-full bg-rose-500/20 text-rose-300 font-bold border border-rose-500/35">★ VERY IMPORTANT</span>}
                  <span className="px-2 py-0.5 rounded-full bg-blue-500/15 text-blue-300">Sem {q.semester || 6} · {q.subject}</span>
                  <span className="px-2 py-0.5 rounded-full bg-white/5 text-[#94A3B8]">{q.topic}</span>
                  <span className="px-2 py-0.5 rounded-full bg-white/5 text-[#94A3B8]">{q.difficulty}</span>
                  <button type="button" onClick={() => setShowAnswers((p) => ({ ...p, [q.id]: !p[q.id] }))}
                    className="ml-auto text-[11px] font-semibold text-[#67E8F9] hover:underline">
                    {revealed ? 'Hide Answer' : 'View Answer & Explanation'}
                  </button>
                </div>
                <p className="text-xs font-semibold text-white leading-relaxed">Q{idx + 1}. {q.stem}</p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                  {(q.options || []).map((opt) => (
                    <div key={opt.key} className={`px-3 py-1.5 rounded-lg text-[11px] border ${
                      revealed && opt.key === q.correctKey
                        ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300 font-semibold'
                        : 'bg-[#0A1228]/60 border-white/5 text-[#94A3B8]'
                    }`}>
                      <span className="font-bold mr-1.5">{opt.key}.</span>{opt.text}
                    </div>
                  ))}
                </div>
                {revealed && q.explanation && (
                  <p className="text-[11px] text-[#67E8F9] bg-cyan-500/10 border border-cyan-500/20 rounded-lg px-3 py-2">
                    <span className="font-bold">Answer ({q.correctKey}):</span> {q.explanation}
                  </p>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

/* ══════════════════════════════════════
   MAIN COMPONENT
══════════════════════════════════════ */
export default function StudentPortal() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { user, logout, login } = useAuth();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [liveClients, setLiveClients] = useState(1);
  const [activeTab, setActiveTab] = useState(() => searchParams.get('tab') || 'dashboard');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [togglingId, setTogglingId] = useState(null);
  const [newTaskTopic, setNewTaskTopic] = useState('');
  const [activityFeed, setActivityFeed] = useState([]);

  // AI Hub
  const [aiMessages, setAiMessages] = useState([
    {
      role: 'assistant',
      text: "You're doing great! 🎉 Focus more on Calculus and Physics Mechanics for better results.",
      sourceRef: 'EXAMNEXUS Mastery Engine',
    },
  ]);
  const [aiInput, setAiInput] = useState('');
  const [aiLoading, setAiLoading] = useState(false);
  const aiEndRef = useRef(null);

  // Settings / Student Bio
  const [profileName, setProfileName] = useState('');
  const [dailyGoal, setDailyGoal] = useState(90);
  const [phone, setPhone] = useState('');
  const [username, setUsername] = useState('');
  const [bio, setBio] = useState('');
  const [avatarUrl, setAvatarUrl] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [skyTheme, setSkyTheme] = useState(false);
  const [saveMsg, setSaveMsg] = useState('');

  // Notes Upload & Question Bank Reference
  const [subjects, setSubjects] = useState([]);
  const [uploadedNotes, setUploadedNotes] = useState([]);
  const [noteForm, setNoteForm] = useState({ title: '', subject: 'Distributed Systems', fileName: '', content: '' });
  const [uploadingNote, setUploadingNote] = useState(false);
  const [selectedRefNote, setSelectedRefNote] = useState(null);

  // Real-Time Daily & Monthly Reports
  const [reportPeriod, setReportPeriod] = useState('daily');
  const [reportData, setReportData] = useState(null);

  /* ── Bootstrap ── */
  useEffect(() => {
    const init = async () => {
      try {
        if (!localStorage.getItem('examnexus_token')) {
          await login('student@snpsu.edu.in', 'Student@2026');
        }
        const [res, notesRes, subRes, repRes] = await Promise.all([
          api.get('/student/dashboard'),
          api.get('/student/notes'),
          api.get('/subjects'),
          api.get('/student/reports?period=daily'),
        ]);
        setData(res.data);
        setActivityFeed(res.data.activityFeed || []);
        setUploadedNotes(notesRes.data.uploadedNotes || []);
        if (notesRes.data.uploadedNotes?.[0]) setSelectedRefNote(notesRes.data.uploadedNotes[0]);
        setSubjects(subRes.data.subjects || []);
        setReportData({ daily: repRes.data });
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    init();

    const socket = getSocket();
    socket.on('platform:clients', ({ count }) => setLiveClients(count));
    socket.on('platform:activity', (item) => {
      setActivityFeed((prev) => [item, ...prev.slice(0, 9)]);
    });
    socket.on('student:report-update', (payload) => {
      setReportData(payload);
    });
    socket.on('student:achievement-awarded', (badge) => {
      setData((prev) => prev ? { ...prev, achievements: [badge, ...(prev.achievements || [])] } : prev);
    });
    return () => {
      socket.off('platform:clients');
      socket.off('platform:activity');
      socket.off('student:report-update');
      socket.off('student:achievement-awarded');
    };
  }, [login]);

  useEffect(() => {
    if (activeTab === 'dashboard' || activeTab === 'results' || activeTab === 'examinations') {
      api.get('/student/dashboard').then((res) => setData(res.data)).catch(() => {});
    }
  }, [activeTab]);

  const handleAvatarFile = (file) => {
    if (!file || !file.type.startsWith('image/')) return;
    const reader = new FileReader();
    reader.onload = () => setAvatarUrl(String(reader.result || ''));
    reader.readAsDataURL(file);
  };

  useEffect(() => {
    if (user) {
      setProfileName(user.name || 'Aarav Sharma');
      setDailyGoal(user.dailyGoalMinutes || 90);
      setPhone(user.phone || '+91 98765 43210');
      setUsername(user.username || 'aarav_snpsu');
      setBio(user.bio || 'CSE VI Semester · Focused on Distributed Systems & AI');
      setAvatarUrl(user.avatarUrl || '');
    }
  }, [user]);

  useEffect(() => {
    const onKey = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearchOpen((v) => !v);
      }
      if (e.key === 'Escape') { setSearchOpen(false); setProfileOpen(false); }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  useEffect(() => {
    aiEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [aiMessages]);

  /* ── Handlers ── */
  const toggleTask = useCallback(async (task) => {
    setTogglingId(task.id);
    try {
      const res = await api.patch(`/student/study-plan/${task.id}`, { completed: !task.completed });
      setData((prev) => ({ ...prev, studyPlan: prev.studyPlan.map((t) => (t.id === task.id ? res.data.task : t)) }));
    } finally { setTogglingId(null); }
  }, []);

  const addStudyTask = async (e) => {
    e.preventDefault();
    if (!newTaskTopic.trim()) return;
    const res = await api.post('/student/study-plan', { topic: newTaskTopic.trim() });
    setData((prev) => ({ ...prev, studyPlan: [res.data.task, ...(prev.studyPlan || [])] }));
    setNewTaskTopic('');
  };

  const markNotificationRead = async (id) => {
    const res = await api.patch(`/notifications/${id}/read`);
    setData((prev) => ({ ...prev, notifications: res.data.notifications }));
  };

  const sendAiPrompt = async (customPrompt) => {
    const text = (customPrompt || aiInput).trim();
    if (!text) return;
    setAiMessages((prev) => [...prev, { role: 'user', text }]);
    if (!customPrompt) setAiInput('');
    setAiLoading(true);
    try {
      const res = await api.post('/ai/assistant', { prompt: text });
      setAiMessages((prev) => [...prev, { role: 'assistant', text: res.data.reply, sourceRef: res.data.sourceRef }]);
    } finally { setAiLoading(false); }
  };

  const saveProfile = async (e) => {
    e.preventDefault();
    const payload = { name: profileName, dailyGoalMinutes: dailyGoal, phone, username, bio, avatarUrl };
    if (newPassword.trim().length >= 6) payload.newPassword = newPassword.trim();
    await api.patch('/auth/profile', payload);
    setNewPassword('');
    setSaveMsg('Student Bio, Password & Preferences saved in real time!');
    setTimeout(() => setSaveMsg(''), 3000);
  };

  /* ── Derived state ── */
  const unreadCount = (data?.notifications || []).filter((n) => !n.read).length;
  const studyDone = (data?.studyPlan || []).filter((t) => t.completed).length;
  const studyTotal = (data?.studyPlan || []).length || 1;
  const studyPct = Math.round((studyDone / studyTotal) * 100);

  const masteryCounts = useMemo(() => {
    const list = data?.mastery || [];
    const strong = list.filter((m) => m.status === 'STRONG').length;
    const good = list.filter((m) => m.status === 'DEVELOPING').length;
    const needs = list.filter((m) => m.status === 'NEEDS_REVISION' || m.status === 'CRITICAL_GAP').length;
    const avg = list.length ? Math.round(list.reduce((a, m) => a + m.accuracy, 0) / list.length) : 85;
    return {
      strong: strong || 12, good: good || 6, needs: needs || 4, avg,
      donut: [
        { name: 'Strong', value: strong || 12, color: '#10B981' },
        { name: 'Good', value: good || 6, color: '#3B82F6' },
        { name: 'Needs Work', value: needs || 4, color: '#F59E0B' },
      ],
    };
  }, [data?.mastery]);

  const searchResults = useMemo(() => {
    if (!searchQuery.trim() || !data) return { exams: [], notes: [], mastery: [] };
    const q = searchQuery.toLowerCase();
    return {
      exams: (data.exams || []).filter((e) => e.title.toLowerCase().includes(q)),
      notes: (data.notes || []).filter((n) => n.subject.toLowerCase().includes(q) || n.code.toLowerCase().includes(q)),
      mastery: (data.mastery || []).filter((m) => m.topic.toLowerCase().includes(q)),
    };
  }, [searchQuery, data]);

  /* ── NAV ── */
  const handleNoteFileSelect = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const baseTitle = file.name.replace(/\.(pdf|txt|md)$/i, '');
    let textContent = '';
    if (!file.name.toLowerCase().endsWith('.pdf')) {
      textContent = await file.text().catch(() => '');
    } else {
      textContent = `PDF Document: ${file.name} (${Math.round(file.size / 1024)} KB)`;
    }
    setNoteForm((prev) => ({
      ...prev,
      fileName: file.name,
      title: prev.title || baseTitle,
      content: textContent.slice(0, 4000) || prev.content,
    }));
  };

  const handleNoteUpload = async (e) => {
    e.preventDefault();
    if (!noteForm.title.trim() && !noteForm.fileName.trim()) return;
    setUploadingNote(true);
    try {
      const res = await api.post('/student/notes/upload', {
        fileName: noteForm.fileName || `${noteForm.title.trim().replace(/\s+/g, '_')}.pdf`,
        title: noteForm.title.trim(),
        subject: noteForm.subject,
        content: noteForm.content,
      });
      setUploadedNotes((prev) => [res.data.note, ...prev]);
      setSelectedRefNote(res.data.note);
      setNoteForm((prev) => ({ ...prev, title: '', fileName: '', content: '' }));
    } finally {
      setUploadingNote(false);
    }
  };

  const switchReportPeriod = async (period) => {
    setReportPeriod(period);
    const res = await api.get(`/student/reports?period=${period}`);
    setReportData((prev) => ({ ...(prev || {}), [period]: res.data }));
  };

  const NAV_ITEMS = [
    { id: 'dashboard', label: 'Dashboard', icon: Home },
    { id: 'notes-bank', label: 'Notes & Q-Bank', icon: BookMarked },
    { id: 'examinations', label: 'Examinations', icon: FileText },
    { id: 'practice', label: 'Practice Tests', icon: TrendingUp },
    { id: 'results', label: 'My Results', icon: Award },
    { id: 'planner', label: 'Study Planner', icon: Calendar },
    { id: 'ai-hub', label: 'AI Learning Hub', icon: Sparkles },
    { id: 'analytics', label: 'Analytics', icon: BarChart3 },
    { id: 'achievements', label: 'Achievements', icon: Trophy },
    { id: 'notifications', label: 'Notifications', icon: Bell, badge: unreadCount },
    { id: 'settings', label: 'Settings', icon: Settings },
  ];

  /* ── Loading ── */
  if (loading) {
    return (
      <div className="min-h-screen cosmic-bg flex flex-col items-center justify-center gap-5">
        <div className="relative">
          <div className="w-16 h-16 rounded-full border-2 border-[#3B82F6]/20 border-t-[#3B82F6] animate-spin" />
          <div className="absolute inset-2 w-12 h-12 rounded-full border-2 border-[#8B5CF6]/20 border-b-[#8B5CF6] animate-spin" style={{ animationDirection: 'reverse', animationDuration: '0.8s' }} />
        </div>
        <AiRobotMascot className="w-14 h-14" />
        <p className="text-[#67E8F9] font-semibold text-sm tracking-widest animate-pulse">SYNCING EXAMNEXUS AI...</p>
      </div>
    );
  }

  const firstName = (profileName || user?.name || 'Aarav').split(' ')[0];
  const streak = data?.profile?.studyStreak || 12;
  const isExamActive = (s) => s === 'LIVE' || s === 'AVAILABLE' || s === 'PUBLISHED';
  const nextExam = (data?.exams || []).find((e) => isExamActive(e.status)) || { title: 'Mathematics', daysUntil: 2 };
  const upcomingExams = (data?.exams || []).filter((e) => isExamActive(e.status)).slice(0, 3);

  /* ═══════════════════════════════════════════════════
     DASHBOARD TAB
  ═══════════════════════════════════════════════════ */
  const DashboardTab = () => {
    const trend = data?.performanceTrend || [
      { month: 'Jan', score: 62, avg: 58 },
      { month: 'Feb', score: 70, avg: 62 },
      { month: 'Mar', score: 75, avg: 65 },
      { month: 'Apr', score: 80, avg: 68 },
      { month: 'May', score: 88, avg: 72 },
      { month: 'Jun', score: 95, avg: 76 },
    ];
    const rec = data?.recommendations || [
      { title: 'Calculus: Advanced Concepts', reason: 'Based on your performance', icon: '📐', progress: 45 },
      { title: 'Physics Mechanics Deep Dive', reason: 'Knowledge gap detected', icon: '⚛️', progress: 30 },
      { title: 'Data Structures Practice', reason: 'Upcoming exam prep', icon: '💻', progress: 60 },
    ];
    const feedItems = activityFeed.length ? activityFeed : [
      { text: 'New result published', time: '1 min ago', icon: '📊' },
      { text: 'Aarav completed a test', time: '3 min ago', icon: '✅' },
      { text: 'Study plan updated', time: '5 min ago', icon: '📅' },
    ];

    return (
      <div className="space-y-5">
        {/* Welcome Banner */}
        <div className="liquid-banner rounded-2xl p-6 relative overflow-hidden">
          {/* Wavy animated mesh background */}
          <div className="absolute inset-0 overflow-hidden rounded-2xl pointer-events-none">
            <div className="absolute -top-20 -right-20 w-80 h-80 rounded-full"
              style={{ background: 'radial-gradient(circle, rgba(99,102,241,0.30) 0%, transparent 70%)' }} />
            <div className="absolute -bottom-10 left-1/3 w-60 h-60 rounded-full"
              style={{ background: 'radial-gradient(circle, rgba(14,165,233,0.20) 0%, transparent 70%)' }} />
            {/* Graduation cap silhouette */}
            <div className="absolute right-6 top-1/2 -translate-y-1/2 opacity-15">
              <GraduationCap className="w-28 h-28 text-white" />
            </div>
          </div>
          <div className="relative z-10">
            <div className="flex items-start justify-between">
              <div>
                <h1 className="text-2xl font-bold text-white mb-1">
                  Welcome back, {firstName}! 👋
                </h1>
                <p className="text-[#A5B4FC] text-sm">
                  Continue your learning journey towards excellence.
                </p>
              </div>
              <div className="hidden md:block">
                <AiRobotMascot className="w-16 h-16" />
              </div>
            </div>
          </div>
        </div>

        {/* KPI Cards */}
        <div className="grid grid-cols-2 xl:grid-cols-4 gap-4">
          {/* Overall Accuracy */}
          <div className="kpi-glass p-4 rounded-2xl">
            <div className="flex items-start justify-between mb-3">
              <div className="w-9 h-9 rounded-xl flex items-center justify-center"
                style={{ background: 'linear-gradient(135deg, rgba(251,191,36,0.2), rgba(245,158,11,0.3))' }}>
                <Trophy className="w-4 h-4 text-amber-400" />
              </div>
              <span className="text-[10px] font-semibold text-emerald-400 bg-emerald-500/15 px-2 py-0.5 rounded-full">+2.3%</span>
            </div>
            <p className="text-[11px] text-[#94A3B8] font-medium">Overall Accuracy</p>
            <p className="text-2xl font-black text-white mt-0.5">92.5%</p>
          </div>

          {/* Topics Mastered */}
          <div className="kpi-glass p-4 rounded-2xl">
            <div className="flex items-start justify-between mb-3">
              <div className="w-9 h-9 rounded-xl flex items-center justify-center"
                style={{ background: 'linear-gradient(135deg, rgba(59,130,246,0.2), rgba(99,102,241,0.3))' }}>
                <Brain className="w-4 h-4 text-blue-400" />
              </div>
              <span className="text-[10px] font-semibold text-emerald-400 bg-emerald-500/15 px-2 py-0.5 rounded-full">+1</span>
            </div>
            <p className="text-[11px] text-[#94A3B8] font-medium">Topics Mastered</p>
            <p className="text-2xl font-black text-white mt-0.5">
              {masteryCounts.strong + masteryCounts.good}<span className="text-sm text-[#64748B] font-normal"> / 24</span>
            </p>
          </div>

          {/* Study Streak */}
          <div className="kpi-glass p-4 rounded-2xl">
            <div className="flex items-start justify-between mb-3">
              <div className="w-9 h-9 rounded-xl flex items-center justify-center"
                style={{ background: 'linear-gradient(135deg, rgba(249,115,22,0.2), rgba(239,68,68,0.3))' }}>
                <Flame className="w-4 h-4 text-orange-400" />
              </div>
              <span className="text-[10px] font-semibold text-orange-400 bg-orange-500/15 px-2 py-0.5 rounded-full">🔥 On Fire!</span>
            </div>
            <p className="text-[11px] text-[#94A3B8] font-medium">Study Streak</p>
            <p className="text-2xl font-black text-white mt-0.5">{streak} <span className="text-sm font-normal text-[#94A3B8]">Days</span></p>
          </div>

          {/* Next Exam */}
          <div className="kpi-glass p-4 rounded-2xl">
            <div className="flex items-start justify-between mb-3">
              <div className="w-9 h-9 rounded-xl flex items-center justify-center"
                style={{ background: 'linear-gradient(135deg, rgba(16,185,129,0.2), rgba(5,150,105,0.3))' }}>
                <Calendar className="w-4 h-4 text-emerald-400" />
              </div>
              <span className="text-[10px] font-semibold text-blue-300 bg-blue-500/15 px-2 py-0.5 rounded-full">📋 Mathematics</span>
            </div>
            <p className="text-[11px] text-[#94A3B8] font-medium">Next Exam</p>
            <p className="text-2xl font-black text-white mt-0.5">
              {nextExam.daysUntil || 2} <span className="text-sm font-normal text-[#94A3B8]">Days</span>
            </p>
          </div>
        </div>

        {/* Middle Row: Performance Chart + Topic Mastery + AI Assistant */}
        <div className="grid grid-cols-1 lg:grid-cols-5 gap-4">
          {/* Performance Overview Chart (3 cols) */}
          <div className="liquid-glass p-5 rounded-2xl lg:col-span-3">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h3 className="text-sm font-bold text-white">Performance Overview</h3>
              </div>
              <div className="flex items-center gap-4 text-[11px] text-[#94A3B8]">
                <span className="flex items-center gap-1.5"><span className="w-3 h-0.5 rounded bg-[#3B82F6] inline-block" />Your Score</span>
                <span className="flex items-center gap-1.5"><span className="w-3 h-0.5 rounded bg-[#A78BFA] inline-block" />Class Average</span>
              </div>
            </div>
            <div className="relative">
              <ResponsiveContainer width="100%" height={170}>
                <AreaChart data={trend} margin={{ top: 5, right: 5, left: -28, bottom: 0 }}>
                  <defs>
                    <linearGradient id="scoreGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#3B82F6" stopOpacity={0.4} />
                      <stop offset="100%" stopColor="#3B82F6" stopOpacity={0.03} />
                    </linearGradient>
                    <linearGradient id="avgGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#A78BFA" stopOpacity={0.3} />
                      <stop offset="100%" stopColor="#A78BFA" stopOpacity={0.03} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(99,130,255,0.08)" />
                  <XAxis dataKey="month" tick={{ fill: '#64748B', fontSize: 10 }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fill: '#64748B', fontSize: 10 }} axisLine={false} tickLine={false} domain={[0, 100]} tickFormatter={(v) => `${v}%`} />
                  <Tooltip content={<GlassTooltip />} />
                  <Area type="monotone" dataKey="score" name="Your Score" stroke="#3B82F6" strokeWidth={2.5} fill="url(#scoreGrad)" dot={false} isAnimationActive={false} activeDot={{ r: 5, fill: '#3B82F6', stroke: '#fff', strokeWidth: 2 }} />
                  <Area type="monotone" dataKey="avg" name="Class Average" stroke="#A78BFA" strokeWidth={2} fill="url(#avgGrad)" dot={false} isAnimationActive={false} activeDot={{ r: 4, fill: '#A78BFA', stroke: '#fff', strokeWidth: 2 }} />
                </AreaChart>
              </ResponsiveContainer>
              {/* +18% badge */}
              <div className="absolute bottom-6 right-4 flex items-center gap-1 bg-emerald-500/20 border border-emerald-500/35 text-emerald-400 text-[10px] font-bold px-2 py-1 rounded-lg">
                <TrendingUp className="w-3 h-3" /> +18% Improvement
              </div>
            </div>
          </div>

          {/* Topic Mastery Donut (1 col) */}
          <div className="liquid-glass p-5 rounded-2xl lg:col-span-1">
            <h3 className="text-sm font-bold text-white mb-3">Topic Mastery</h3>
            <div className="flex justify-center mb-3">
              <div className="relative">
                <ResponsiveContainer width={110} height={110}>
                  <PieChart>
                    <Pie data={masteryCounts.donut} cx="50%" cy="50%" innerRadius={35} outerRadius={52}
                      paddingAngle={3} dataKey="value" startAngle={90} endAngle={-270} isAnimationActive={false}>
                      {masteryCounts.donut.map((entry, i) => (
                        <Cell key={i} fill={entry.color} stroke="transparent" />
                      ))}
                    </Pie>
                  </PieChart>
                </ResponsiveContainer>
                <div className="absolute inset-0 flex flex-col items-center justify-center">
                  <span className="text-lg font-black text-white">{masteryCounts.avg}%</span>
                </div>
              </div>
            </div>
            <div className="space-y-2">
              {masteryCounts.donut.map((d) => (
                <div key={d.name} className="flex items-center justify-between text-xs">
                  <span className="flex items-center gap-1.5">
                    <span className="w-2 h-2 rounded-full" style={{ background: d.color }} />
                    <span className="text-[#94A3B8]">{d.name}</span>
                  </span>
                  <span className="text-white font-semibold">{d.value}</span>
                </div>
              ))}
            </div>
          </div>

          {/* AI Learning Assistant (1 col) */}
          <div className="liquid-glass p-5 rounded-2xl lg:col-span-1 flex flex-col">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-sm font-bold text-white">AI Learning Assistant</h3>
              <span className="flex items-center gap-1 text-[10px] text-emerald-400 font-semibold">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />Online
              </span>
            </div>
            <div className="flex justify-center mb-3">
              <AiRobotMascot className="w-14 h-14" />
            </div>
            <div className="text-xs text-[#94A3B8] text-center mb-4 leading-relaxed flex-1">
              {aiMessages[aiMessages.length - 1]?.text?.slice(0, 120)}
            </div>
            <button onClick={() => setActiveTab('ai-hub')} className="btn-primary w-full text-xs py-2.5">
              Get Study Plan <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Bottom Row: Upcoming + Recommended + Study Planner + Activity */}
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
          {/* Upcoming Examinations */}
          <div className="liquid-glass p-4 rounded-2xl">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-xs font-bold text-white">Upcoming Examinations</h3>
              <button onClick={() => setActiveTab('examinations')} className="text-[10px] text-[#60A5FA] hover:text-[#93C5FD] flex items-center gap-0.5">
                View All <ArrowRight className="w-3 h-3" />
              </button>
            </div>
            <div className="space-y-2.5">
              {(upcomingExams.length ? upcomingExams : [
                { id: 'e1', title: 'Mathematics Final Exam', scheduledAt: 'Dec 25, 2025 · 10:00 AM', daysUntil: 2 },
                { id: 'e2', title: 'Physics Mock Test', scheduledAt: 'Dec 28, 2025 · 02:00 PM', daysUntil: 5 },
              ]).slice(0, 2).map((exam) => (
                <div key={exam.id} className="flex items-center gap-3 p-2.5 rounded-xl"
                  style={{ background: 'rgba(16,28,65,0.60)', border: '1px solid rgba(99,130,255,0.12)' }}>
                  <div className="w-7 h-7 rounded-lg flex items-center justify-center shrink-0"
                    style={{ background: 'linear-gradient(135deg, rgba(99,102,241,0.3), rgba(59,130,246,0.3))' }}>
                    <FileText className="w-3.5 h-3.5 text-[#A5B4FC]" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-xs font-semibold text-white truncate">{exam.title}</p>
                    <p className="text-[10px] text-[#64748B]">{exam.scheduledAt || `Dec ${25 + (exam.daysUntil || 0)}, 2025`}</p>
                  </div>
                  <span className="shrink-0 text-[10px] font-bold text-blue-300 bg-blue-500/15 px-1.5 py-0.5 rounded-full whitespace-nowrap">
                    In {exam.daysUntil || 2} Days
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Recommended for You */}
          <div className="liquid-glass p-4 rounded-2xl">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-xs font-bold text-white">Recommended for You</h3>
              <button onClick={() => setActiveTab('ai-hub')} className="text-[10px] text-[#60A5FA] hover:text-[#93C5FD] flex items-center gap-0.5">
                View All <ArrowRight className="w-3 h-3" />
              </button>
            </div>
            <div className="space-y-2.5">
              {rec.slice(0, 2).map((r, i) => (
                <div key={i} className="flex items-center gap-3 p-2.5 rounded-xl"
                  style={{ background: 'rgba(16,28,65,0.60)', border: '1px solid rgba(99,130,255,0.12)' }}>
                  <div className="w-7 h-7 rounded-lg flex items-center justify-center shrink-0 text-sm"
                    style={{ background: 'linear-gradient(135deg, rgba(139,92,246,0.25), rgba(99,102,241,0.25))' }}>
                    {r.icon}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-xs font-semibold text-white truncate">{r.title}</p>
                    <p className="text-[10px] text-[#64748B]">{r.reason}</p>
                  </div>
                </div>
              ))}
              <button onClick={() => sendAiPrompt(`Create a quick recovery plan for: ${rec[0]?.title || 'weak topics'}`).then(() => setActiveTab('ai-hub'))} className="btn-primary w-full text-[11px] py-2">
                Start Learning <ArrowRight className="w-3 h-3" />
              </button>
            </div>
          </div>

          {/* Study Planner */}
          <div className="liquid-glass p-4 rounded-2xl">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-xs font-bold text-white">Study Planner</h3>
              <button onClick={() => setActiveTab('planner')} className="text-[10px] text-[#60A5FA] hover:text-[#93C5FD] flex items-center gap-0.5">
                View Plan <ArrowRight className="w-3 h-3" />
              </button>
            </div>
            <div className="flex items-center gap-4 mb-3">
              <ProgressRing pct={studyPct} size={68} stroke={6} />
              <div className="space-y-1.5 flex-1">
                {(data?.studyPlan || [
                  { id: 1, topic: 'Revise Calculus', completed: true },
                  { id: 2, topic: 'Practice MCQs', completed: true },
                  { id: 3, topic: 'Take Mock Test', completed: false },
                ]).slice(0, 3).map((task) => (
                  <div key={task.id} className="flex items-center gap-2 text-[11px]">
                    {task.completed
                      ? <CheckCircle className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                      : <Circle className="w-3.5 h-3.5 text-[#475569] shrink-0" />}
                    <span className={task.completed ? 'text-[#64748B] line-through' : 'text-[#CBD5E1]'}>{task.topic}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Real-Time Activity */}
          <div className="liquid-glass p-4 rounded-2xl">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-xs font-bold text-white">Real-Time Activity</h3>
              <span className="flex items-center gap-1 text-[10px] text-emerald-400 font-semibold">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />Live
              </span>
            </div>
            <div className="space-y-2.5">
              {feedItems.slice(0, 4).map((item, i) => (
                <div key={i} className="flex items-start gap-2.5">
                  <div className="w-6 h-6 rounded-lg flex items-center justify-center shrink-0 text-sm mt-0.5"
                    style={{ background: 'rgba(59,130,246,0.15)' }}>
                    {item.icon || '📢'}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-[11px] text-[#CBD5E1] leading-snug truncate">{item.text || item.title || item.message || 'Activity logged'}</p>
                    <p className="text-[10px] text-[#475569] truncate">{item.time || (item.timestamp ? new Date(item.timestamp).toLocaleTimeString() : 'Just now')}</p>
                  </div>
                  <ChevronRight className="w-3 h-3 text-[#475569] shrink-0 mt-0.5" />
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    );
  };

  /* ═══════════════════════════════════════════════════
     EXAMINATIONS TAB
  ═══════════════════════════════════════════════════ */
  const ExaminationsTab = () => (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-bold text-white">Available Examinations</h2>
        <div className="flex items-center gap-2">
          <span className="section-badge"><Activity className="w-3 h-3" /> {(data?.exams || []).filter(e => e.status === 'LIVE' || e.status === 'AVAILABLE' || e.status === 'PUBLISHED').length} Active</span>
        </div>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {(data?.exams || []).map((exam) => (
          <div key={exam.id} className="liquid-glass-hover p-5 rounded-2xl cursor-pointer"
            onClick={() => navigate(`/exam/${exam.id}`)}>
            <div className="flex items-start justify-between mb-3">
              <div className="flex-1">
                <h3 className="text-sm font-bold text-white mb-1">{exam.title}</h3>
                <p className="text-xs text-[#64748B]">{exam.subject} · {exam.totalQuestions} Questions · {exam.duration} min</p>
              </div>
              <span className={`text-[10px] font-bold px-2 py-1 rounded-full ${
                (exam.status === 'LIVE' || exam.status === 'AVAILABLE' || exam.status === 'PUBLISHED') ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/35' :
                exam.status === 'DRAFT' ? 'bg-amber-500/20 text-amber-400 border border-amber-500/35' :
                'bg-[#1E293B] text-[#64748B] border border-white/8'
              }`}>{exam.status}</span>
            </div>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3 text-xs text-[#64748B]">
                <span className="flex items-center gap-1"><Clock className="w-3 h-3" /> {exam.duration || exam.durationMin} min</span>
                <span className="flex items-center gap-1"><Target className="w-3 h-3" /> Pass: {exam.passingScore || 60}%</span>
              </div>
              {(exam.status === 'LIVE' || exam.status === 'AVAILABLE' || exam.status === 'PUBLISHED') && (
                <button className="btn-primary text-xs py-2 px-4">
                  <Play className="w-3.5 h-3.5" /> Start Exam
                </button>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );

  /* ═══════════════════════════════════════════════════
     PRACTICE TAB
  ═══════════════════════════════════════════════════ */
  const PracticeTab = () => <PracticeSection />;

  /* ═══════════════════════════════════════════════════
     RESULTS TAB
  ═══════════════════════════════════════════════════ */
  const ResultsTab = () => {
    const attempts = data?.attempts || [];

    const exportCsv = () => {
      const rows = [
        ['Exam Title', 'Score', 'Total Marks', 'Percentage', 'Status', 'Submitted At'],
        ...attempts.map((a) => [
          `"${(a.examTitle || '').replace(/"/g, '""')}"`,
          a.score,
          a.totalMarks,
          `${a.percentage}%`,
          a.percentage >= 60 ? 'PASS' : 'FAIL',
          new Date(a.submittedAt).toISOString(),
        ]),
      ];
      const blob = new Blob([rows.map((r) => r.join(',')).join('\n')], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `examnexus-results-${new Date().toISOString().slice(0, 10)}.csv`;
      link.click();
      URL.revokeObjectURL(url);
    };

    const exportPdf = () => {
      window.print();
    };

    return (
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-lg font-bold text-white">My Results</h2>
          <div className="flex items-center gap-2">
            <button type="button" onClick={exportCsv} disabled={attempts.length === 0} className="btn-secondary text-xs py-2 px-4 disabled:opacity-40">
              <Download className="w-3.5 h-3.5" /> Export CSV
            </button>
            <button type="button" onClick={exportPdf} className="btn-secondary text-xs py-2 px-4">
              <Download className="w-3.5 h-3.5" /> Export PDF
            </button>
          </div>
        </div>
        {attempts.length === 0 ? (
          <div className="liquid-glass rounded-2xl p-12 text-center">
            <Award className="w-14 h-14 text-[#334155] mx-auto mb-4" />
            <p className="text-[#64748B] font-medium">No exam attempts yet</p>
            <p className="text-xs text-[#475569] mt-1">Complete your first examination to see results here</p>
            <button onClick={() => setActiveTab('examinations')} className="btn-primary mt-4 text-sm">
              Start an Exam <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        ) : (
          <div className="space-y-3">
            {attempts.map((a) => (
              <div key={a.id} className="liquid-glass p-4 rounded-2xl flex items-center gap-4">
                <div className="w-12 h-12 rounded-xl flex items-center justify-center shrink-0"
                  style={{ background: a.percentage >= 60 ? 'rgba(16,185,129,0.2)' : 'rgba(239,68,68,0.2)' }}>
                  <span className="text-sm font-black" style={{ color: a.percentage >= 60 ? '#34D399' : '#F87171' }}>
                    {a.percentage}%
                  </span>
                </div>
                <div className="flex-1">
                  <p className="text-sm font-semibold text-white">{a.examTitle}</p>
                  <p className="text-xs text-[#64748B]">{a.score}/{a.totalMarks} marks · {new Date(a.submittedAt).toLocaleDateString()}</p>
                </div>
                <span className={`text-[10px] font-bold px-2 py-1 rounded-full ${a.percentage >= 60 ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/35' : 'bg-rose-500/20 text-rose-400 border border-rose-500/35'}`}>
                  {a.percentage >= 60 ? 'PASS' : 'FAIL'}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    );
  };

  /* ═══════════════════════════════════════════════════
     PLANNER TAB
  ═══════════════════════════════════════════════════ */
  const PlannerTab = () => {
    const tasks = data?.studyPlan || [];
    return (
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold text-white">Study Planner</h2>
          <div className="flex items-center gap-2">
            <ProgressRing pct={studyPct} size={48} stroke={5} />
            <span className="text-xs text-[#94A3B8]">{studyDone}/{studyTotal} done</span>
          </div>
        </div>
        <form onSubmit={addStudyTask} className="flex gap-2">
          <input value={newTaskTopic} onChange={(e) => setNewTaskTopic(e.target.value)}
            placeholder="Add a study topic..."
            className="flex-1 px-4 py-2.5 rounded-xl text-sm bg-[#0F1A3A]/70 border border-white/10 text-white placeholder-[#475569] focus:outline-none focus:border-[#3B82F6]/50" />
          <button type="submit" className="btn-primary px-4 py-2.5 text-sm"><Plus className="w-4 h-4" /></button>
        </form>
        <div className="space-y-2">
          {tasks.map((task) => (
            <button key={task.id} type="button"
              onClick={() => toggleTask(task)}
              disabled={togglingId === task.id}
              className={`w-full flex items-center gap-3 p-3.5 rounded-xl text-left transition-all ${
                task.completed ? 'opacity-60' : ''
              }`}
              style={{ background: 'rgba(16,28,65,0.60)', border: `1px solid ${task.completed ? 'rgba(16,185,129,0.25)' : 'rgba(99,130,255,0.14)'}` }}>
              {task.completed
                ? <CheckCircle2 className="w-4.5 h-4.5 text-emerald-400 shrink-0" />
                : <Circle className="w-4.5 h-4.5 text-[#475569] shrink-0" />}
              <span className={`text-sm flex-1 ${task.completed ? 'line-through text-[#475569]' : 'text-[#CBD5E1]'}`}>{task.topic}</span>
              {togglingId === task.id && <RefreshCw className="w-3.5 h-3.5 text-[#64748B] animate-spin" />}
            </button>
          ))}
        </div>
      </div>
    );
  };

  /* ═══════════════════════════════════════════════════
     AI HUB TAB
  ═══════════════════════════════════════════════════ */
  const AiHubTab = () => (
    <div className="space-y-4">
      <div className="flex items-center gap-3">
        <AiRobotMascot className="w-10 h-10" />
        <div>
          <h2 className="text-lg font-bold text-white">AI Learning Hub</h2>
          <p className="text-xs text-[#64748B]">Powered by EXAMNEXUS Mastery Engine</p>
        </div>
        <span className="ml-auto flex items-center gap-1 text-[10px] text-emerald-400 font-semibold bg-emerald-500/10 px-2 py-1 rounded-full border border-emerald-500/25">
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />Online
        </span>
      </div>

      {/* Quick prompts */}
      <div className="flex flex-wrap gap-2">
        {['What topics should I focus on?', 'Generate practice questions for Calculus', 'Explain my knowledge gaps', 'Create a study schedule'].map((p) => (
          <button key={p} onClick={() => sendAiPrompt(p)}
            className="text-[11px] text-[#A5B4FC] bg-[#1E2F5A]/60 border border-[#3B82F6]/25 hover:border-[#3B82F6]/50 px-3 py-1.5 rounded-full transition-all">
            {p}
          </button>
        ))}
      </div>

      {/* Chat */}
      <div className="liquid-glass rounded-2xl overflow-hidden" style={{ height: '360px', display: 'flex', flexDirection: 'column' }}>
        <div className="flex-1 overflow-y-auto p-4 space-y-3">
          {aiMessages.map((msg, i) => (
            <div key={i} className={`flex gap-2.5 ${msg.role === 'user' ? 'flex-row-reverse' : ''}`}>
              <div className="shrink-0">
                {msg.role === 'assistant'
                  ? <AiRobotMascot className="w-8 h-8" />
                  : <div className="w-8 h-8 rounded-full bg-gradient-to-br from-[#3B82F6] to-[#8B5CF6] flex items-center justify-center text-xs font-bold text-white">{firstName[0]}</div>
                }
              </div>
              <div className={`max-w-[75%] px-3.5 py-2.5 rounded-2xl text-xs leading-relaxed ${
                msg.role === 'user'
                  ? 'bg-gradient-to-r from-[#2563EB] to-[#7C3AED] text-white'
                  : 'text-[#CBD5E1]'
              }`}
                style={msg.role === 'assistant' ? { background: 'rgba(16,28,65,0.80)', border: '1px solid rgba(99,130,255,0.15)' } : {}}>
                {msg.text}
                {msg.sourceRef && (
                  <p className="text-[9px] text-[#475569] mt-1 border-t border-white/8 pt-1">
                    📚 {msg.sourceRef}
                  </p>
                )}
              </div>
            </div>
          ))}
          {aiLoading && (
            <div className="flex gap-2.5">
              <AiRobotMascot className="w-8 h-8 shrink-0" />
              <div className="px-3.5 py-3 rounded-2xl" style={{ background: 'rgba(16,28,65,0.80)', border: '1px solid rgba(99,130,255,0.15)' }}>
                <div className="flex gap-1.5 items-center">
                  {[0,1,2].map(i => <span key={i} className="w-1.5 h-1.5 rounded-full bg-[#3B82F6] animate-bounce" style={{ animationDelay: `${i*0.15}s` }} />)}
                </div>
              </div>
            </div>
          )}
          <div ref={aiEndRef} />
        </div>
        <div className="p-3 border-t border-white/8">
          <form onSubmit={(e) => { e.preventDefault(); sendAiPrompt(); }} className="flex gap-2">
            <input value={aiInput} onChange={(e) => setAiInput(e.target.value)}
              placeholder="Ask anything about your studies..."
              className="flex-1 px-4 py-2.5 rounded-xl text-xs bg-[#0F1A3A]/70 border border-white/10 text-white placeholder-[#475569] focus:outline-none focus:border-[#3B82F6]/50" />
            <button type="submit" disabled={aiLoading || !aiInput.trim()} className="btn-primary px-3.5 py-2.5 disabled:opacity-40">
              <Send className="w-3.5 h-3.5" />
            </button>
          </form>
        </div>
      </div>
    </div>
  );

  /* ═══════════════════════════════════════════════════
     NOTES UPLOAD & IMPORTANT QUESTION BANK TAB
  ═══════════════════════════════════════════════════ */
  const NotesBankTab = () => {
    const subjectOptions = subjects.length
      ? subjects.map((s) => s.name)
      : ['Distributed Systems', 'Database Internals', 'Machine Learning', 'Computer Networks', 'Operating Systems'];
    const refs = selectedRefNote?.referenceQuestions || [];

    return (
      <div className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-lg font-bold text-white">Upload PDF / Notes → Important Question Bank</h2>
            <p className="text-xs text-[#64748B]">Upload lecture PDFs or notes to extract high-yield, very important exam reference questions.</p>
          </div>
          <span className="section-badge"><Sparkles className="w-3 h-3" /> {uploadedNotes.length} Uploaded</span>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          {/* Upload Form */}
          <form onSubmit={handleNoteUpload} className="liquid-glass p-5 rounded-2xl space-y-4">
            <h3 className="text-sm font-bold text-white flex items-center gap-2">
              <BookMarked className="w-4 h-4 text-[#67E8F9]" /> Upload Study Material
            </h3>
            <div>
              <label className="block text-[11px] font-semibold text-[#94A3B8] mb-1.5">Subject</label>
              <select
                value={noteForm.subject}
                onChange={(e) => setNoteForm((p) => ({ ...p, subject: e.target.value }))}
                className="w-full px-3 py-2.5 rounded-xl text-xs bg-[#0A1228]/80 border border-white/10 text-white focus:outline-none focus:border-[#3B82F6]/50"
              >
                {subjectOptions.map((s) => <option key={s} value={s}>{s}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-[#94A3B8] mb-1.5">PDF or Notes File</label>
              <input
                type="file"
                accept=".pdf,.txt,.md"
                onChange={handleNoteFileSelect}
                className="w-full text-xs text-[#94A3B8] file:mr-3 file:py-2 file:px-3 file:rounded-lg file:border-0 file:text-xs file:font-semibold file:bg-[#3B82F6]/20 file:text-[#67E8F9] hover:file:bg-[#3B82F6]/30"
              />
              {noteForm.fileName && <p className="text-[10px] text-emerald-400 mt-1">Selected: {noteForm.fileName}</p>}
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-[#94A3B8] mb-1.5">Topic / Notes Title</label>
              <input
                value={noteForm.title}
                onChange={(e) => setNoteForm((p) => ({ ...p, title: e.target.value }))}
                placeholder="e.g. Raft Consensus & MVCC Isolation"
                className="w-full px-3 py-2.5 rounded-xl text-xs bg-[#0A1228]/80 border border-white/10 text-white placeholder-[#475569] focus:outline-none focus:border-[#3B82F6]/50"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-[#94A3B8] mb-1.5">Key Notes / Syllabus Excerpt (Optional)</label>
              <textarea
                rows={4}
                value={noteForm.content}
                onChange={(e) => setNoteForm((p) => ({ ...p, content: e.target.value }))}
                placeholder="Paste key definitions, theorems, or syllabus points..."
                className="w-full px-3 py-2.5 rounded-xl text-xs bg-[#0A1228]/80 border border-white/10 text-white placeholder-[#475569] focus:outline-none focus:border-[#3B82F6]/50"
              />
            </div>
            <button type="submit" disabled={uploadingNote} className="btn-primary w-full py-2.5 text-xs disabled:opacity-50">
              {uploadingNote ? 'Extracting Important Questions...' : 'Generate Important Question Bank'}
            </button>

            {uploadedNotes.length > 0 && (
              <div className="pt-3 border-t border-white/10 space-y-2">
                <p className="text-[10px] uppercase tracking-wider text-[#64748B] font-semibold">Your Uploaded Notes</p>
                {uploadedNotes.map((n) => (
                  <button
                    key={n.id}
                    type="button"
                    onClick={() => setSelectedRefNote(n)}
                    className={`w-full text-left p-2.5 rounded-xl text-xs transition-all border ${
                      selectedRefNote?.id === n.id
                        ? 'bg-[#3B82F6]/20 border-[#3B82F6]/50 text-white'
                        : 'bg-[#0A1228]/60 border-white/8 text-[#94A3B8] hover:text-white'
                    }`}
                  >
                    <p className="font-semibold truncate">{n.title}</p>
                    <p className="text-[10px] text-[#64748B]">{n.subject} · {n.questionCount} Very Important Qs</p>
                  </button>
                ))}
              </div>
            )}
          </form>

          {/* Reference Question Bank Output */}
          <div className="liquid-glass p-5 rounded-2xl lg:col-span-2 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-white">
                {selectedRefNote ? `Important Reference Questions — ${selectedRefNote.title}` : 'Very Important Reference Question Bank'}
              </h3>
              {selectedRefNote?.keywords?.length > 0 && (
                <div className="flex flex-wrap gap-1">
                  {selectedRefNote.keywords.slice(0, 4).map((kw) => (
                    <span key={kw} className="px-2 py-0.5 rounded-full text-[10px] bg-purple-500/20 text-purple-300 border border-purple-500/30">
                      #{kw}
                    </span>
                  ))}
                </div>
              )}
            </div>

            {refs.length === 0 ? (
              <div className="p-10 text-center rounded-xl border border-dashed border-white/10">
                <BookOpen className="w-10 h-10 text-[#475569] mx-auto mb-3" />
                <p className="text-sm font-semibold text-white">Upload a PDF or Notes to Generate Your Reference Question Bank</p>
                <p className="text-xs text-[#64748B] mt-1">We match verified question bank items and highlight Very Important exam questions with answers.</p>
              </div>
            ) : (
              <div className="space-y-3 max-h-[540px] overflow-y-auto pr-1">
                {refs.map((q, idx) => (
                  <div key={q.id} className="p-4 rounded-xl space-y-2.5" style={{ background: 'rgba(16,28,65,0.65)', border: '1px solid rgba(99,130,255,0.18)' }}>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-rose-500/20 text-rose-300 border border-rose-500/35">
                        ★ {q.importance === 'VERY_IMPORTANT' ? 'VERY IMPORTANT' : 'HIGH YIELD'}
                      </span>
                      <span className="px-2 py-0.5 rounded-full text-[10px] bg-blue-500/15 text-blue-300">{q.subject}</span>
                      <span className="px-2 py-0.5 rounded-full text-[10px] bg-white/5 text-[#94A3B8]">{q.difficulty}</span>
                      <span className="text-[10px] text-[#64748B] ml-auto">{q.sourceRef}</span>
                    </div>
                    <p className="text-xs font-semibold text-white leading-relaxed">Q{idx + 1}. {q.stem}</p>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                      {(q.options || []).map((opt) => (
                        <div key={opt.key} className={`px-3 py-1.5 rounded-lg text-[11px] border ${
                          opt.key === q.correctKey
                            ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300 font-semibold'
                            : 'bg-[#0A1228]/60 border-white/5 text-[#94A3B8]'
                        }`}>
                          <span className="font-bold mr-1.5">{opt.key}.</span>{opt.text}
                        </div>
                      ))}
                    </div>
                    {q.explanation && (
                      <p className="text-[11px] text-[#67E8F9] bg-cyan-500/10 border border-cyan-500/20 rounded-lg px-3 py-2">
                        <span className="font-bold">Reference Answer & Note:</span> {q.explanation}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    );
  };

  /* ═══════════════════════════════════════════════════
     ANALYTICS & REAL-TIME DAILY / MONTHLY REPORTS TAB
  ═══════════════════════════════════════════════════ */
  const AnalyticsTab = () => {
    const masteryData = (data?.mastery || []).map((m) => ({
      topic: m.topic.length > 20 ? m.topic.slice(0, 18) + '…' : m.topic,
      accuracy: m.accuracy,
      fill: STATUS_META[m.status]?.bar || '#64748B',
    }));
    const activeReport = reportData?.[reportPeriod] || reportData?.daily;
    const summary = activeReport?.summary || {};

    const downloadReportCsv = () => {
      const rows = [
        ['Period', 'Overall Accuracy', 'Exams Completed', 'Questions Practiced', 'Notes Uploaded', 'Study Minutes', 'Generated At'],
        [reportPeriod.toUpperCase(), `${summary.overallAccuracy ?? 92.5}%`, summary.examsCompleted ?? 1, summary.questionsPracticed ?? 18, summary.notesUploaded ?? 0, summary.studyMinutes ?? 75, activeReport?.generatedAt || new Date().toISOString()],
      ];
      const blob = new Blob([rows.map((r) => r.join(',')).join('\n')], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `examnexus-${reportPeriod}-report.csv`;
      a.click();
      URL.revokeObjectURL(url);
    };

    return (
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-bold text-white">Real-Time Analytics & {reportPeriod === 'daily' ? 'Daily' : 'Monthly'} Report</h2>
            <p className="text-xs text-[#64748B]">Updates live via Socket.IO whenever you submit an exam, upload notes, or complete study tasks.</p>
          </div>
          <div className="flex items-center gap-2">
            <button type="button" onClick={() => switchReportPeriod('daily')}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold border transition-all ${reportPeriod === 'daily' ? 'bg-blue-500/25 border-blue-400/60 text-white' : 'bg-[#0A1228]/70 border-white/10 text-[#94A3B8]'}`}>
              Daily Report
            </button>
            <button type="button" onClick={() => switchReportPeriod('weekly')}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold border transition-all ${reportPeriod === 'weekly' ? 'bg-cyan-500/25 border-cyan-400/60 text-white' : 'bg-[#0A1228]/70 border-white/10 text-[#94A3B8]'}`}>
              Weekly Report
            </button>
            <button type="button" onClick={() => switchReportPeriod('monthly')}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold border transition-all ${reportPeriod === 'monthly' ? 'bg-purple-500/25 border-purple-400/60 text-white' : 'bg-[#0A1228]/70 border-white/10 text-[#94A3B8]'}`}>
              Monthly Report
            </button>
            <button type="button" onClick={downloadReportCsv} className="btn-secondary text-xs py-1.5 px-3">
              <Download className="w-3.5 h-3.5" /> CSV
            </button>
          </div>
        </div>

        {/* Real-Time Report Summary KPIs */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          {[
            { label: `${reportPeriod === 'daily' ? 'Today' : 'Month'} Accuracy`, value: `${summary.overallAccuracy ?? 92.5}%`, color: 'text-emerald-400' },
            { label: 'Questions Practiced', value: summary.questionsPracticed ?? 18, color: 'text-blue-400' },
            { label: 'Notes Uploaded', value: summary.notesUploaded ?? uploadedNotes.length, color: 'text-purple-400' },
            { label: 'Study Time', value: `${summary.studyMinutes ?? 75} min`, color: 'text-cyan-400' },
          ].map((k) => (
            <div key={k.label} className="kpi-glass p-4 rounded-2xl">
              <p className="text-[11px] text-[#94A3B8]">{k.label}</p>
              <p className={`text-xl font-black mt-1 ${k.color}`}>{k.value}</p>
            </div>
          ))}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <div className="liquid-glass p-5 rounded-2xl">
            <h3 className="text-sm font-bold text-white mb-4">Topic Mastery Breakdown</h3>
            <ResponsiveContainer width="100%" height={260}>
              <BarChart data={masteryData} layout="vertical" margin={{ left: 10, right: 20 }}>
                <CartesianGrid horizontal={false} strokeDasharray="3 3" stroke="rgba(99,130,255,0.08)" />
                <XAxis type="number" domain={[0, 100]} tick={{ fill: '#64748B', fontSize: 10 }} axisLine={false} tickLine={false} tickFormatter={(v) => `${v}%`} />
                <YAxis type="category" dataKey="topic" tick={{ fill: '#94A3B8', fontSize: 10 }} axisLine={false} tickLine={false} width={100} />
                <Tooltip content={<GlassTooltip />} />
                <Bar dataKey="accuracy" radius={[0, 6, 6, 0]} isAnimationActive={false}>
                  {masteryData.map((entry, i) => (
                    <Cell key={i} fill={entry.fill} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
          <div className="liquid-glass p-5 rounded-2xl">
            <h3 className="text-sm font-bold text-white mb-4">{reportPeriod === 'daily' ? 'Daily' : 'Monthly'} Accuracy Trend (Live)</h3>
            <ResponsiveContainer width="100%" height={240}>
              <AreaChart data={activeReport?.timeline || []} margin={{ top: 5, right: 10, left: -20, bottom: 0 }}>
                <defs>
                  <linearGradient id="repGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#22D3EE" stopOpacity={0.4} />
                    <stop offset="100%" stopColor="#22D3EE" stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(99,130,255,0.08)" />
                <XAxis dataKey="label" tick={{ fill: '#64748B', fontSize: 10 }} axisLine={false} tickLine={false} />
                <YAxis domain={[0, 100]} tick={{ fill: '#64748B', fontSize: 10 }} axisLine={false} tickLine={false} tickFormatter={(v) => `${v}%`} />
                <Tooltip content={<GlassTooltip />} />
                <Area type="monotone" dataKey="accuracy" name="Accuracy" stroke="#22D3EE" strokeWidth={2.5} fill="url(#repGrad)" isAnimationActive={false} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    );
  };

  /* ═══════════════════════════════════════════════════
     ACHIEVEMENTS TAB
  ═══════════════════════════════════════════════════ */
  const AchievementsTab = () => {
    const badges = data?.achievements || [
      { id: 1, title: 'First Exam', desc: 'Completed your first examination', icon: '🎯', earned: true, progress: 100 },
      { id: 2, title: 'Week Warrior', desc: '7-day study streak achieved', icon: '🔥', earned: true, progress: 100 },
      { id: 3, title: 'Speed Learner', desc: 'Finish 5 practice tests under time', icon: '⚡', earned: false, progress: 60 },
      { id: 4, title: 'Perfect Score', desc: 'Score 100% on any exam', icon: '🏆', earned: false, progress: 20 },
      { id: 5, title: 'AI Explorer', desc: 'Chat with AI assistant 10 times', icon: '🤖', earned: false, progress: 40 },
      { id: 6, title: 'Master Mind', desc: 'Master 20 topics', icon: '🧠', earned: true, progress: 100 },
    ];
    return (
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold text-white">Achievements</h2>
          <span className="section-badge"><Trophy className="w-3 h-3" /> {badges.filter(b=>b.earned).length}/{badges.length} Earned</span>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {badges.map((badge) => (
            <div key={badge.id} className={`liquid-glass p-4 rounded-2xl ${!badge.earned ? 'opacity-60' : ''}`}>
              <div className="flex items-start gap-3 mb-3">
                <div className="w-12 h-12 rounded-2xl flex items-center justify-center text-2xl shrink-0"
                  style={{ background: badge.earned ? 'linear-gradient(135deg, rgba(251,191,36,0.25), rgba(245,158,11,0.15))' : 'rgba(30,41,59,0.6)', border: badge.earned ? '1px solid rgba(251,191,36,0.3)' : '1px solid rgba(99,130,255,0.1)' }}>
                  {badge.icon}
                </div>
                <div className="flex-1">
                  <div className="flex items-center gap-2">
                    <h3 className="text-sm font-bold text-white">{badge.title}</h3>
                    {badge.earned && <CheckCircle2 className="w-4 h-4 text-emerald-400" />}
                  </div>
                  <p className="text-[11px] text-[#64748B] mt-0.5">{badge.desc}</p>
                </div>
              </div>
              {!badge.earned && (
                <div>
                  <div className="flex items-center justify-between text-[10px] text-[#64748B] mb-1">
                    <span>Progress</span><span>{badge.progress}%</span>
                  </div>
                  <div className="h-1.5 rounded-full bg-white/8">
                    <div className="h-1.5 rounded-full transition-all duration-1000"
                      style={{ width: `${badge.progress}%`, background: 'linear-gradient(90deg, #3B82F6, #8B5CF6)' }} />
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
      </div>
    );
  };

  /* ═══════════════════════════════════════════════════
     NOTIFICATIONS TAB
  ═══════════════════════════════════════════════════ */
  const NotificationsTab = () => {
    const notifs = data?.notifications || [];
    return (
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold text-white">Notifications</h2>
          {unreadCount > 0 && (
            <span className="text-xs text-rose-400 bg-rose-500/15 border border-rose-500/25 px-2.5 py-1 rounded-full font-semibold">
              {unreadCount} Unread
            </span>
          )}
        </div>
        <div className="space-y-2">
          {notifs.map((n) => (
            <button key={n.id} type="button" onClick={() => markNotificationRead(n.id)}
              className={`w-full text-left p-4 rounded-2xl transition-all flex items-start gap-3 ${
                n.read ? 'opacity-60' : ''
              }`}
              style={{ background: n.read ? 'rgba(16,28,65,0.40)' : 'rgba(16,28,65,0.80)', border: `1px solid ${n.read ? 'rgba(99,130,255,0.08)' : 'rgba(59,130,246,0.25)'}` }}>
              <div className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0 mt-0.5"
                style={{ background: n.read ? 'rgba(30,41,59,0.6)' : 'rgba(59,130,246,0.2)', border: n.read ? '1px solid rgba(99,130,255,0.1)' : '1px solid rgba(59,130,246,0.3)' }}>
                <Bell className={`w-4 h-4 ${n.read ? 'text-[#475569]' : 'text-[#60A5FA]'}`} />
              </div>
              <div className="flex-1">
                <p className={`text-sm font-semibold mb-0.5 ${n.read ? 'text-[#64748B]' : 'text-white'}`}>{n.title}</p>
                <p className={`text-xs leading-relaxed ${n.read ? 'text-[#475569]' : 'text-[#94A3B8]'}`}>{n.message}</p>
                <p className="text-[10px] text-[#334155] mt-1">{new Date(n.createdAt).toLocaleString()}</p>
              </div>
              {!n.read && <span className="w-2 h-2 rounded-full bg-blue-400 shrink-0 mt-1.5 notif-dot" />}
            </button>
          ))}
        </div>
      </div>
    );
  };

  /* ═══════════════════════════════════════════════════
     SETTINGS TAB
  ═══════════════════════════════════════════════════ */
  const SettingsTab = () => (
    <div className="space-y-5 max-w-2xl">
      <h2 className="text-lg font-bold text-white">Student Bio &amp; Preferences</h2>
      <form onSubmit={saveProfile} className="liquid-glass p-6 rounded-2xl space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center gap-4 pb-3 border-b border-white/10">
          {avatarUrl ? (
            <img src={avatarUrl} alt="Profile" className="w-16 h-16 rounded-2xl object-cover border border-white/20 shrink-0" />
          ) : (
            <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-[#3B82F6] to-[#8B5CF6] flex items-center justify-center text-lg font-black text-white shrink-0">
              {firstName[0]}
            </div>
          )}
          <div
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => { e.preventDefault(); handleAvatarFile(e.dataTransfer.files?.[0]); }}
            className="flex-1 p-3 rounded-xl border border-dashed border-[#3B82F6]/40 bg-[#0F1A3A]/50 text-center space-y-1.5"
          >
            <p className="text-[11px] font-semibold text-[#67E8F9]">Drag &amp; Drop Profile Picture Here</p>
            <input type="file" accept="image/*" onChange={(e) => handleAvatarFile(e.target.files?.[0])}
              className="text-[11px] text-[#94A3B8] file:mr-2 file:py-1 file:px-2.5 file:rounded-lg file:border-0 file:text-[11px] file:font-semibold file:bg-[#3B82F6]/20 file:text-[#67E8F9]" />
          </div>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-[#94A3B8] mb-1.5">Full Name</label>
            <input value={profileName} onChange={(e) => setProfileName(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl text-sm bg-[#0F1A3A]/70 border border-white/10 text-white focus:outline-none focus:border-[#3B82F6]/50" />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#94A3B8] mb-1.5">Username</label>
            <input value={username} onChange={(e) => setUsername(e.target.value)} placeholder="@username"
              className="w-full px-3.5 py-2.5 rounded-xl text-sm bg-[#0F1A3A]/70 border border-white/10 text-white focus:outline-none focus:border-[#3B82F6]/50" />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#94A3B8] mb-1.5">Email</label>
            <input value={user?.email || 'student@snpsu.edu.in'} disabled
              className="w-full px-3.5 py-2.5 rounded-xl text-sm bg-[#0F1A3A]/40 border border-white/8 text-[#475569] cursor-not-allowed" />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#94A3B8] mb-1.5">Phone Number</label>
            <input value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="+91 98765 43210"
              className="w-full px-3.5 py-2.5 rounded-xl text-sm bg-[#0F1A3A]/70 border border-white/10 text-white focus:outline-none focus:border-[#3B82F6]/50" />
          </div>
        </div>
        <div>
          <label className="block text-xs font-semibold text-[#94A3B8] mb-1.5">Bio</label>
          <textarea rows={2} value={bio} onChange={(e) => setBio(e.target.value)} placeholder="Tell us about your semester & goals..."
            className="w-full px-3.5 py-2.5 rounded-xl text-sm bg-[#0F1A3A]/70 border border-white/10 text-white focus:outline-none focus:border-[#3B82F6]/50" />
        </div>
        <div>
          <label className="block text-xs font-semibold text-[#94A3B8] mb-1.5">Change Password (Optional · Min 6 chars)</label>
          <input type="password" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} placeholder="Enter new password to update..."
            className="w-full px-3.5 py-2.5 rounded-xl text-sm bg-[#0F1A3A]/70 border border-white/10 text-white focus:outline-none focus:border-[#3B82F6]/50" />
        </div>
        <div>
          <label className="block text-xs font-semibold text-[#94A3B8] mb-1.5">Daily Study Goal: {dailyGoal} minutes</label>
          <input type="range" min={15} max={240} step={15} value={dailyGoal} onChange={(e) => setDailyGoal(Number(e.target.value))}
            className="w-full accent-blue-500" />
        </div>
        <button type="submit" className="btn-primary w-full py-3">
          <ShieldCheck className="w-4 h-4" /> Save Bio &amp; Preferences
        </button>
        {saveMsg && <p className="text-emerald-400 text-xs text-center font-semibold">{saveMsg}</p>}
      </form>

      <div className="liquid-glass p-5 rounded-2xl space-y-3">
        <h3 className="text-sm font-bold text-white flex items-center gap-2">
          <Trophy className="w-4 h-4 text-amber-400" /> Awarded Achievements ({(data?.achievements || []).length})
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          {(data?.achievements || []).map((a) => (
            <div key={a.id} className="p-3 rounded-xl bg-[#0A1228]/70 border border-amber-500/20 text-xs">
              <p className="font-bold text-white">{a.title}</p>
              <p className="text-[11px] text-[#94A3B8] mt-0.5">{a.desc}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );

  /* ══════════════════════════════════════
     TAB RENDER MAP
  ══════════════════════════════════════ */
  const TabContent = () => {
    switch (activeTab) {
      case 'dashboard': return DashboardTab();
      case 'notes-bank': return NotesBankTab();
      case 'examinations': return ExaminationsTab();
      case 'practice': return <PracticeSection />;
      case 'results': return ResultsTab();
      case 'planner': return PlannerTab();
      case 'ai-hub': return AiHubTab();
      case 'analytics': return AnalyticsTab();
      case 'achievements': return AchievementsTab();
      case 'notifications': return NotificationsTab();
      case 'settings': return SettingsTab();
      default: return DashboardTab();
    }
  };

  /* ══════════════════════════════════════
     FULL LAYOUT
  ══════════════════════════════════════ */
  return (
    <div className={`min-h-screen relative overflow-x-hidden flex transition-colors ${skyTheme ? 'bg-gradient-to-br from-sky-100 via-blue-50 to-indigo-100 text-slate-900' : 'cosmic-bg text-[#F0F4FF]'}`}>
      {/* Ambient Background Orbs */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden z-0">
        <div className="absolute -top-40 -left-32 w-[500px] h-[500px] rounded-full animate-wave-orb"
          style={{ background: 'radial-gradient(circle, rgba(37,99,235,0.22) 0%, transparent 70%)' }} />
        <div className="absolute top-1/4 right-0 w-[420px] h-[420px] rounded-full animate-wave-orb-2"
          style={{ background: 'radial-gradient(circle, rgba(109,40,217,0.18) 0%, transparent 70%)' }} />
        <div className="absolute bottom-0 left-1/2 w-[380px] h-[380px] rounded-full animate-wave-orb-3"
          style={{ background: 'radial-gradient(circle, rgba(14,165,233,0.14) 0%, transparent 70%)' }} />
      </div>

      {/* Mobile overlay */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-40 bg-black/60 backdrop-blur-sm lg:hidden"
          onClick={() => setMobileMenuOpen(false)} />
      )}

      {/* ══ LEFT SIDEBAR ══ */}
      <aside className={`fixed lg:sticky top-0 left-0 z-50 h-screen w-[220px] shrink-0 flex flex-col
        transition-transform duration-300 lg:translate-x-0
        ${mobileMenuOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}`}
        style={{
          background: 'linear-gradient(180deg, rgba(6,10,28,0.96) 0%, rgba(5,8,22,0.98) 100%)',
          borderRight: '1px solid rgba(99,130,255,0.10)',
          backdropFilter: 'blur(32px)',
        }}>
        <div className="p-4 flex flex-col h-full">
          {/* Brand */}
          <div className="flex items-center justify-between mb-6">
            <button type="button" onClick={() => navigate('/')} className="flex items-center gap-2.5 group">
              <div className="w-9 h-9 rounded-xl flex items-center justify-center shadow-lg"
                style={{ background: 'linear-gradient(135deg, #3B82F6, #6366F1, #22D3EE)', boxShadow: '0 6px 20px rgba(59,130,246,0.40)' }}>
                <span className="font-black text-white text-sm">A</span>
              </div>
              <div>
                <p className="font-bold text-xs tracking-wide text-white group-hover:text-[#67E8F9] transition-colors">EXAMNEXUS AI</p>
                <p className="text-[9px] text-[#475569]">Learn · Practice · Excel</p>
              </div>
            </button>
            <button type="button" onClick={() => setMobileMenuOpen(false)} className="lg:hidden text-[#64748B] hover:text-white p-1">
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Nav */}
          <nav className="space-y-0.5 flex-1 overflow-y-auto">
            {NAV_ITEMS.map(({ id, label, icon: Icon, badge }) => {
              const active = activeTab === id;
              return (
                <button key={id} type="button"
                  onClick={() => { setActiveTab(id); setMobileMenuOpen(false); }}
                  className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-[11px] font-medium transition-all ${
                    active ? 'liquid-nav-active text-white' : 'text-[#64748B] hover:text-[#CBD5E1] hover:bg-white/5'
                  }`}>
                  <span className="flex items-center gap-2.5">
                    <Icon className={`w-4 h-4 ${active ? 'text-[#67E8F9]' : 'text-[#475569]'}`} />
                    {label}
                  </span>
                  {badge > 0 && (
                    <span className="px-1.5 py-0.5 rounded-full bg-rose-500 text-white text-[9px] font-bold leading-none">
                      {badge}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>

          {/* Learning Streak Bottom Card */}
          <div className="mt-4 p-3.5 rounded-2xl" style={{ background: 'rgba(16,28,65,0.80)', border: '1px solid rgba(59,130,246,0.20)' }}>
            <p className="text-[9px] text-[#475569] font-medium mb-1">Your Learning Streak</p>
            <div className="flex items-center gap-2">
              <AiRobotMascot className="w-9 h-9" />
              <div>
                <p className="text-sm font-black text-white flex items-center gap-1">
                  <Flame className="w-3.5 h-3.5 text-amber-400" /> {streak} Days
                </p>
                <p className="text-[9px] text-[#67E8F9] font-semibold">Keep Going!</p>
              </div>
            </div>
            {/* Mini sparkline */}
            <div className="mt-2 flex items-end gap-0.5 h-6">
              {[3,5,4,7,6,8,9].map((h, i) => (
                <div key={i} className="flex-1 rounded-t-sm transition-all"
                  style={{ height: `${h * 10}%`, background: i === 6 ? '#3B82F6' : 'rgba(99,130,246,0.30)' }} />
              ))}
            </div>
          </div>
        </div>
      </aside>

      {/* ══ MAIN CONTENT ══ */}
      <div className="flex-1 flex flex-col min-w-0 relative z-10">
        {/* Top Header */}
        <header className="sticky top-0 z-30 px-5 py-3 flex items-center gap-3"
          style={{ background: 'rgba(5,8,22,0.85)', backdropFilter: 'blur(32px)', borderBottom: '1px solid rgba(99,130,255,0.08)' }}>
          {/* Mobile hamburger */}
          <button type="button" onClick={() => setMobileMenuOpen(true)} className="lg:hidden text-[#64748B] hover:text-white p-1.5">
            <Menu className="w-5 h-5" />
          </button>

          {/* Search bar */}
          <button type="button" onClick={() => setSearchOpen(true)}
            className="flex-1 max-w-md flex items-center gap-3 px-4 py-2 rounded-xl text-sm text-[#475569] hover:text-[#64748B] transition-colors cursor-text"
            style={{ background: 'rgba(16,28,65,0.60)', border: '1px solid rgba(99,130,255,0.12)' }}>
            <Search className="w-4 h-4 shrink-0" />
            <span className="flex-1 text-left">Search anything...</span>
            <kbd className="hidden sm:flex items-center gap-0.5 px-1.5 py-0.5 rounded text-[9px] font-mono"
              style={{ background: 'rgba(30,41,59,0.6)', border: '1px solid rgba(99,130,255,0.15)' }}>
              Ctrl K
            </kbd>
          </button>

          <div className="ml-auto flex items-center gap-2">
            {/* Light Sky / Dark Toggle */}
            <button type="button" onClick={() => setSkyTheme((v) => !v)}
              className="px-3 py-1.5 rounded-full text-[11px] font-semibold border border-white/15 bg-white/5 hover:bg-white/10 text-[#67E8F9] transition-colors">
              {skyTheme ? '🌙 Dark' : '☀️ Light Sky'}
            </button>
            {/* Live pill */}
            <div className="hidden sm:flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[11px] font-semibold text-emerald-400"
              style={{ background: 'rgba(16,185,129,0.12)', border: '1px solid rgba(16,185,129,0.25)' }}>
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
              Live
            </div>

            {/* Notification bell */}
            <button type="button" onClick={() => setActiveTab('notifications')}
              className="relative p-2 rounded-xl text-[#64748B] hover:text-white transition-colors"
              style={{ background: 'rgba(16,28,65,0.60)', border: '1px solid rgba(99,130,255,0.12)' }}>
              <Bell className="w-4.5 h-4.5" />
              {unreadCount > 0 && (
                <span className="absolute -top-0.5 -right-0.5 w-4 h-4 rounded-full bg-rose-500 text-white text-[9px] font-bold flex items-center justify-center">
                  {unreadCount}
                </span>
              )}
            </button>

            <ThemeToggle />
            {/* Profile */}
            <div className="relative">
              <button type="button" onClick={() => setProfileOpen((v) => !v)}
                className="flex items-center gap-2 px-3 py-1.5 rounded-xl transition-all"
                style={{ background: 'rgba(16,28,65,0.60)', border: '1px solid rgba(99,130,255,0.12)' }}>
                <div className="w-7 h-7 rounded-full bg-gradient-to-br from-[#3B82F6] to-[#8B5CF6] flex items-center justify-center text-xs font-bold text-white">
                  {firstName[0]}
                </div>
                <div className="hidden sm:block text-left">
                  <p className="text-xs font-semibold text-white leading-tight">{profileName || 'Aarav Sharma'}</p>
                  <p className="text-[9px] text-[#475569]">Student</p>
                </div>
                <ChevronDown className="w-3.5 h-3.5 text-[#475569] hidden sm:block" />
              </button>
              {profileOpen && (
                <div className="absolute right-0 top-full mt-2 w-44 py-2 rounded-2xl z-50"
                  style={{ background: 'rgba(10,16,42,0.98)', border: '1px solid rgba(99,130,255,0.18)', backdropFilter: 'blur(24px)', boxShadow: '0 20px 60px rgba(0,0,0,0.6)' }}>
                  {[
                    { label: 'Settings', icon: Settings, action: () => setActiveTab('settings') },
                    { label: 'Sign Out', icon: LogOut, action: () => { logout(); navigate('/login'); } },
                  ].map(({ label, icon: Icon, action }) => (
                    <button key={label} type="button" onClick={() => { action(); setProfileOpen(false); }}
                      className="w-full flex items-center gap-2.5 px-4 py-2.5 text-xs font-medium text-[#94A3B8] hover:text-white hover:bg-white/5 transition-colors">
                      <Icon className="w-3.5 h-3.5" />{label}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        </header>

        {/* Page Content */}
        <main className="flex-1 p-5 overflow-y-auto">
          {TabContent()}
        </main>

        {/* Footer */}
        <footer className="px-5 py-3 text-center text-[10px] text-[#1E293B] font-medium"
          style={{ borderTop: '1px solid rgba(99,130,255,0.06)' }}>
          EXAMNEXUS AI | Smarter Learning. Brighter Future.
        </footer>
      </div>

      {/* ══ GLOBAL SEARCH MODAL ══ */}
      {searchOpen && (
        <div className="fixed inset-0 z-[100] flex items-start justify-center pt-24 px-4"
          style={{ background: 'rgba(0,0,0,0.70)', backdropFilter: 'blur(8px)' }}
          onClick={() => setSearchOpen(false)}>
          <div className="w-full max-w-xl rounded-2xl overflow-hidden" onClick={(e) => e.stopPropagation()}
            style={{ background: 'rgba(10,16,42,0.98)', border: '1px solid rgba(99,130,255,0.22)', backdropFilter: 'blur(32px)', boxShadow: '0 40px 100px rgba(0,0,0,0.8)' }}>
            <div className="flex items-center gap-3 px-4 py-3.5 border-b border-white/8">
              <Search className="w-4 h-4 text-[#3B82F6] shrink-0" />
              <input autoFocus value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search exams, topics, notes..."
                className="flex-1 bg-transparent text-sm text-white placeholder-[#475569] outline-none" />
              <button onClick={() => setSearchOpen(false)} className="text-[#475569] hover:text-white">
                <X className="w-4 h-4" />
              </button>
            </div>
            {searchQuery && (
              <div className="p-4 space-y-3 max-h-72 overflow-y-auto">
                {Object.values(searchResults).every((arr) => arr.length === 0) ? (
                  <p className="text-center text-[#475569] text-sm py-6">No results for "{searchQuery}"</p>
                ) : (
                  <>
                    {searchResults.exams.map((e) => (
                      <button key={e.id} type="button"
                        onClick={() => { navigate(`/exam/${e.id}`); setSearchOpen(false); }}
                        className="w-full flex items-center gap-3 p-3 rounded-xl text-left hover:bg-white/5 transition-colors">
                        <FileText className="w-4 h-4 text-[#60A5FA]" />
                        <div>
                          <p className="text-sm text-white">{e.title}</p>
                          <p className="text-xs text-[#475569]">Examination</p>
                        </div>
                      </button>
                    ))}
                    {searchResults.mastery.map((m) => (
                      <button key={m.id} type="button"
                        onClick={() => { setActiveTab('analytics'); setSearchOpen(false); }}
                        className="w-full flex items-center gap-3 p-3 rounded-xl text-left hover:bg-white/5 transition-colors">
                        <Brain className="w-4 h-4 text-[#A78BFA]" />
                        <div>
                          <p className="text-sm text-white">{m.topic}</p>
                          <p className="text-xs text-[#475569]">{m.accuracy}% mastery · {STATUS_META[m.status]?.label}</p>
                        </div>
                      </button>
                    ))}
                  </>
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
