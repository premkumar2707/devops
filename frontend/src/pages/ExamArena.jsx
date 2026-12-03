import React, { useEffect, useState, useCallback, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  Clock, Bookmark, CheckCircle2, AlertTriangle, ArrowLeft, ArrowRight,
  Send, ShieldAlert, Eye, RotateCcw, Trophy, TrendingUp, BookOpen, Zap,
} from 'lucide-react';
import api, { getSocket } from '../services/api';
import { useAuth } from '../context/AuthContext';

const DIFF_DOT = { Easy: '#10B981', Medium: '#F59E0B', Hard: '#F43F5E' };

function formatTime(sec) {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export default function ExamArena() {
  const { examId } = useParams();
  const navigate = useNavigate();
  const { login } = useAuth();

  const [session, setSession] = useState(null);
  const [currentIdx, setCurrentIdx] = useState(0);
  const [answers, setAnswers] = useState({});
  const [marked, setMarked] = useState({});
  const [remainingSec, setRemainingSec] = useState(0);
  const [autosaveStatus, setAutosaveStatus] = useState('Synced');
  const [tabWarnings, setTabWarnings] = useState(0);
  const [result, setResult] = useState(null);
  const [showPalette, setShowPalette] = useState(false);
  const [reviewMode, setReviewMode] = useState(false);
  const [reviewIdx, setReviewIdx] = useState(0);
  const [loading, setLoading] = useState(true);
  const autosaveTimer = useRef(null);

  const handleSubmit = useCallback(async () => {
    if (!session?.attempt?.id || result) return;
    try {
      const res = await api.post(`/attempts/${session.attempt.id}/submit`);
      setResult(res.data.result);
    } catch (err) {
      console.error('Submit failed', err);
    }
  }, [session, result]);

  useEffect(() => {
    let timerId;
    const startExam = async () => {
      try {
        if (!localStorage.getItem('examnexus_token')) {
          await login('student@snpsu.edu.in', 'Student@2026');
        }
        const res = await api.post('/attempts/start', { examId });
        setSession(res.data);
        setRemainingSec(res.data.attempt.durationSeconds);
        setLoading(false);

        const socket = getSocket();
        socket.emit('exam:join', { attemptId: res.data.attempt.id });
        socket.on('exam:timer-sync', ({ remainingSec: sec }) => {
          setRemainingSec(sec);
        });

        timerId = setInterval(() => {
          setRemainingSec((prev) => {
            if (prev <= 1) { clearInterval(timerId); return 0; }
            return prev - 1;
          });
        }, 1000);
      } catch (err) {
        console.error('Could not start exam', err);
        setLoading(false);
      }
    };

    startExam();
    return () => {
      clearInterval(timerId);
      clearTimeout(autosaveTimer.current);
      getSocket().off('exam:timer-sync');
    };
  }, [examId, login]);

  useEffect(() => {
    if (session && remainingSec === 0 && !result) {
      handleSubmit();
    }
  }, [remainingSec, session, result, handleSubmit]);

  // Visibility telemetry (non-invasive)
  useEffect(() => {
    if (!session?.attempt?.id || result) return;
    const handler = () => {
      if (document.hidden) {
        setTabWarnings((w) => w + 1);
        api.post(`/attempts/${session.attempt.id}/events`, { eventType: 'TAB_SWITCH' }).catch(() => {});
      }
    };
    document.addEventListener('visibilitychange', handler);
    return () => document.removeEventListener('visibilitychange', handler);
  }, [session, result]);

  const selectAnswer = useCallback((qId, key) => {
    setAnswers((prev) => ({ ...prev, [qId]: key }));
    setAutosaveStatus('Saving...');
    clearTimeout(autosaveTimer.current);
    autosaveTimer.current = setTimeout(async () => {
      try {
        await api.put(`/attempts/${session.attempt.id}/autosave`, {
          questionId: qId, selectedKey: key,
        });
        setAutosaveStatus('Autosaved ✓');
      } catch {
        setAutosaveStatus('Sync error');
      }
    }, 400);
  }, [session]);

  const toggleMarked = useCallback((qId) => {
    setMarked((prev) => ({ ...prev, [qId]: !prev[qId] }));
  }, []);

  if (loading) {
    return (
      <div className="min-h-screen bg-[#080D1B] flex flex-col items-center justify-center gap-4">
        <div className="w-12 h-12 rounded-full border-2 border-[#22D3EE]/30 border-t-[#22D3EE] animate-spin" />
        <p className="text-[#22D3EE] font-mono text-sm">Loading Secure Exam Environment...</p>
      </div>
    );
  }

  if (!session) {
    return (
      <div className="min-h-screen bg-[#080D1B] flex items-center justify-center">
        <div className="text-center space-y-4">
          <AlertTriangle className="w-12 h-12 text-rose-400 mx-auto" />
          <p className="text-white font-semibold">Could not load exam.</p>
          <button type="button" onClick={() => navigate('/portal/student')} className="btn-primary text-sm">
            Back to Portal
          </button>
        </div>
      </div>
    );
  }

  const { exam, questions, attempt } = session;
  const currentQ = questions[currentIdx];
  const answeredCount = Object.keys(answers).length;
  const markedCount = Object.values(marked).filter(Boolean).length;

  const urgency = remainingSec < 120 ? 'text-rose-400' : remainingSec < 300 ? 'text-amber-400' : 'text-[#22D3EE]';

  // ══ RESULT PAGE ══
  if (result) {
    if (reviewMode) {
      const rq = result.questionReview[reviewIdx];
      return (
        <div className="min-h-screen bg-[#080D1B] text-[#F8FAFC] flex flex-col">
          <header className="sticky top-0 z-40 bg-[#080D1B]/95 backdrop-blur-xl border-b border-white/8 px-4 py-3 flex items-center justify-between">
            <button type="button" onClick={() => setReviewMode(false)}
              className="flex items-center gap-2 text-sm text-[#94A3B8] hover:text-white">
              <ArrowLeft className="w-4 h-4" /> Back to Results
            </button>
            <span className="text-sm font-mono text-[#94A3B8]">{reviewIdx + 1} / {result.questionReview.length}</span>
          </header>

          <main className="flex-1 max-w-3xl mx-auto w-full px-4 py-8 space-y-6">
            <div className="glass-card p-6 space-y-5">
              <div className="flex items-center gap-2 text-xs">
                <span className="px-2 py-0.5 rounded bg-white/8 text-[#94A3B8]">{rq.topic}</span>
                <span className={`font-bold ${rq.isCorrect ? 'text-emerald-400' : 'text-rose-400'}`}>
                  {rq.isCorrect ? '✓ Correct' : '✗ Incorrect'}
                </span>
              </div>
              <p className="text-base font-semibold text-white leading-relaxed">{rq.stem}</p>
              <div className="space-y-2">
                {['A', 'B', 'C', 'D'].map((key) => {
                  const isChosen = rq.chosenKey === key;
                  const isCorrect = rq.correctKey === key;
                  return (
                    <div key={key} className={`flex items-start gap-3 p-3 rounded-xl text-sm border ${
                      isCorrect ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-200' :
                      isChosen && !isCorrect ? 'bg-rose-500/10 border-rose-500/30 text-rose-200' :
                      'bg-white/3 border-white/5 text-[#94A3B8]'
                    }`}>
                      <span className={`font-bold shrink-0 ${isCorrect ? 'text-emerald-400' : isChosen ? 'text-rose-400' : 'text-[#64748B]'}`}>{key}.</span>
                      <span>{session.questions[0]?.options ? '' : key}</span>
                    </div>
                  );
                })}
              </div>
              <div className="p-4 rounded-xl bg-[#8B5CF6]/5 border border-[#8B5CF6]/20 text-sm text-[#94A3B8]">
                <p className="text-[#8B5CF6] font-semibold mb-1">Explanation</p>
                <p>{rq.explanation}</p>
              </div>
            </div>

            <div className="flex items-center justify-between">
              <button type="button" onClick={() => setReviewIdx(Math.max(0, reviewIdx - 1))} disabled={reviewIdx === 0}
                className="btn-secondary disabled:opacity-30 py-2 px-4 text-sm">
                <ArrowLeft className="w-4 h-4" /> Previous
              </button>
              {reviewIdx < result.questionReview.length - 1 ? (
                <button type="button" onClick={() => setReviewIdx(reviewIdx + 1)}
                  className="btn-primary py-2 px-4 text-sm">
                  Next <ArrowRight className="w-4 h-4" />
                </button>
              ) : (
                <button type="button" onClick={() => setReviewMode(false)}
                  className="btn-primary py-2 px-4 text-sm">
                  Done
                </button>
              )}
            </div>
          </main>
        </div>
      );
    }

    return (
      <div className="min-h-screen bg-[#080D1B] text-[#F8FAFC]">
        <header className="bg-[#080D1B]/95 backdrop-blur-xl border-b border-white/8 px-4 h-16 flex items-center justify-between max-w-4xl mx-auto">
          <span className="font-bold text-sm">Exam Result</span>
          <button type="button" onClick={() => navigate('/portal/student')} className="btn-secondary py-1.5 px-3 text-xs">
            <ArrowLeft className="w-3.5 h-3.5" /> Dashboard
          </button>
        </header>

        <main className="max-w-4xl mx-auto px-4 py-8 space-y-6">
          {/* Score Hero */}
          <div className={`glass-card p-8 text-center space-y-4 border ${result.percentage >= 70 ? 'border-emerald-500/30' : result.percentage >= 50 ? 'border-amber-500/30' : 'border-rose-500/30'}`}>
            <div className={`text-7xl font-black ${result.percentage >= 70 ? 'text-emerald-400' : result.percentage >= 50 ? 'text-amber-400' : 'text-rose-400'}`}>
              {result.percentage}%
            </div>
            <p className="text-xl font-bold text-white">{result.examTitle}</p>
            <p className="text-[#94A3B8] text-sm">Score: {result.score}/{result.maxScore} · Submitted {new Date(result.submittedAt).toLocaleTimeString()}</p>
            <div className={`inline-block px-4 py-1.5 rounded-full text-sm font-bold ${
              result.percentage >= 70 ? 'bg-emerald-500/15 text-emerald-300' :
              result.percentage >= 50 ? 'bg-amber-500/15 text-amber-300' : 'bg-rose-500/15 text-rose-300'
            }`}>
              {result.percentage >= 70 ? '🏆 Passed' : result.percentage >= 50 ? '⚠ Borderline' : '✗ Needs Recovery'}
            </div>
          </div>

          {/* Stats Row */}
          <div className="grid grid-cols-3 gap-4">
            {[
              { label: 'Correct', val: result.correctCount, color: 'text-emerald-400', bg: 'bg-emerald-500/10' },
              { label: 'Wrong', val: result.wrongCount, color: 'text-rose-400', bg: 'bg-rose-500/10' },
              { label: 'Skipped', val: result.skippedCount, color: 'text-amber-400', bg: 'bg-amber-500/10' },
            ].map(({ label, val, color, bg }) => (
              <div key={label} className={`p-5 rounded-2xl ${bg} text-center`}>
                <p className={`text-3xl font-black ${color}`}>{val}</p>
                <p className="text-xs text-[#94A3B8] mt-1">{label}</p>
              </div>
            ))}
          </div>

          {/* Topic Breakdown */}
          {result.topicBreakdown?.length > 0 && (
            <div className="glass-card p-6 space-y-4">
              <h3 className="font-bold flex items-center gap-2 text-sm">
                <TrendingUp className="w-4 h-4 text-[#8B5CF6]" /> Topic Performance
              </h3>
              <div className="space-y-3">
                {result.topicBreakdown.map((t) => {
                  const pct = t.total > 0 ? Math.round((t.correct / t.total) * 100) : 0;
                  const color = pct >= 70 ? '#10B981' : pct >= 50 ? '#F59E0B' : '#F43F5E';
                  return (
                    <div key={t.topic} className="space-y-1">
                      <div className="flex justify-between text-xs">
                        <span className="text-white font-medium">{t.topic}</span>
                        <span style={{ color }}>{t.correct}/{t.total} correct ({pct}%)</span>
                      </div>
                      <div className="h-1.5 bg-white/8 rounded-full overflow-hidden">
                        <div className="h-full rounded-full transition-all" style={{ width: `${pct}%`, backgroundColor: color }} />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Recovery Recs */}
          {result.recoveryRecommendations?.length > 0 && (
            <div className="glass-card p-6 space-y-3 border border-[#8B5CF6]/20">
              <h3 className="font-bold flex items-center gap-2 text-sm">
                <Zap className="w-4 h-4 text-[#8B5CF6]" /> AI Recovery Recommendations
              </h3>
              <div className="space-y-2">
                {result.recoveryRecommendations.map((r, i) => (
                  <div key={i} className="flex items-start gap-2 text-sm text-[#94A3B8] p-3 rounded-xl bg-[#8B5CF6]/5 border border-[#8B5CF6]/10">
                    <span className="text-[#8B5CF6] font-bold shrink-0 mt-0.5">{i + 1}.</span>
                    <span>{r.action}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Integrity Report */}
          {tabWarnings > 0 && (
            <div className="glass-card p-4 border border-amber-500/20 flex items-center gap-3">
              <ShieldAlert className="w-5 h-5 text-amber-400 shrink-0" />
              <p className="text-xs text-amber-200">{tabWarnings} focus-loss event{tabWarnings > 1 ? 's' : ''} recorded (non-invasive indicator only — not an accusation).</p>
            </div>
          )}

          {/* Action Buttons */}
          <div className="flex flex-wrap gap-3">
            <button type="button" onClick={() => { setReviewMode(true); setReviewIdx(0); }}
              className="btn-secondary py-2.5 px-5 text-sm flex items-center gap-2">
              <BookOpen className="w-4 h-4" /> Review All Answers
            </button>
            <button type="button" onClick={() => navigate('/portal/student')}
              className="btn-primary py-2.5 px-5 text-sm flex items-center gap-2">
              <ArrowLeft className="w-4 h-4" /> Back to Dashboard
            </button>
          </div>
        </main>
      </div>
    );
  }

  // ══ ACTIVE EXAM ══
  return (
    <div className="min-h-screen bg-[#080D1B] text-[#F8FAFC] flex flex-col">
      {/* Exam Header */}
      <header className="sticky top-0 z-40 bg-[#080D1B]/95 backdrop-blur-xl border-b border-white/8">
        <div className="max-w-6xl mx-auto px-4 h-14 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <span className="font-bold text-sm truncate hidden sm:block">{exam?.title}</span>
            <span className="text-xs text-[#94A3B8] shrink-0">{questions.length} Qs</span>
          </div>

          <div className="flex items-center gap-4">
            {/* Timer */}
            <div className={`flex items-center gap-2 font-mono font-bold text-lg ${urgency} bg-black/30 px-4 py-1.5 rounded-xl border border-white/10`}>
              <Clock className="w-4 h-4" />
              {formatTime(remainingSec)}
            </div>

            {/* Autosave */}
            <span className="hidden sm:block text-[11px] text-[#94A3B8]">{autosaveStatus}</span>

            {tabWarnings > 0 && (
              <span className="text-[11px] text-amber-300 flex items-center gap-1">
                <ShieldAlert className="w-3.5 h-3.5" /> {tabWarnings}
              </span>
            )}

            <button type="button" onClick={() => setShowPalette(!showPalette)}
              className="btn-secondary text-xs py-1.5 px-3">
              Palette
            </button>
          </div>
        </div>

        {/* Progress bar */}
        <div className="h-0.5 bg-white/5">
          <div className="h-full bg-gradient-to-r from-[#3B82F6] to-[#22D3EE] transition-all"
            style={{ width: `${((currentIdx + 1) / questions.length) * 100}%` }} />
        </div>
      </header>

      <div className="flex-1 flex max-w-6xl mx-auto w-full">
        {/* Main Question Area */}
        <main className="flex-1 px-4 py-6 space-y-5 min-w-0">
          {currentQ && (
            <>
              {/* Question Meta */}
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <span className="px-2.5 py-1 rounded-lg bg-[#10182B] border border-white/8 font-mono text-[#94A3B8]">
                  Q{currentIdx + 1} of {questions.length}
                </span>
                <span className="px-2.5 py-1 rounded-lg bg-white/5 text-[#94A3B8]">{currentQ.subject}</span>
                <span className="px-2.5 py-1 rounded-lg bg-white/5 text-[#94A3B8]">{currentQ.topic}</span>
                <span className="px-2.5 py-1 rounded-lg font-semibold"
                  style={{ backgroundColor: `${DIFF_DOT[currentQ.difficulty]}15`, color: DIFF_DOT[currentQ.difficulty] }}>
                  {currentQ.difficulty}
                </span>
                <span className="px-2 py-0.5 rounded bg-[#8B5CF6]/10 text-[#8B5CF6]">{currentQ.bloomLevel}</span>
                <span className="ml-auto text-[#94A3B8]">{currentQ.marks}m {currentQ.negativeMarks > 0 ? `−${currentQ.negativeMarks}` : '(no penalty)'}</span>
              </div>

              {/* Question Stem */}
              <div className="glass-card p-6">
                <p className="text-base sm:text-lg font-semibold leading-relaxed text-white">{currentQ.stem}</p>
              </div>

              {/* Options */}
              <div className="space-y-3">
                {currentQ.options.map((opt) => {
                  const isSelected = answers[currentQ.id] === opt.key;
                  return (
                    <button key={opt.key} type="button"
                      onClick={() => selectAnswer(currentQ.id, opt.key)}
                      className={`w-full flex items-start gap-4 p-4 rounded-xl border text-left transition-all duration-150 ${
                        isSelected
                          ? 'bg-[#3B82F6]/15 border-[#3B82F6]/50 text-white'
                          : 'bg-[#10182B] border-white/8 text-[#E2E8F0] hover:border-[#3B82F6]/30 hover:bg-[#3B82F6]/5'
                      }`}>
                      <span className={`w-7 h-7 rounded-full border-2 flex items-center justify-center text-xs font-bold shrink-0 mt-0.5 transition-all ${
                        isSelected ? 'bg-[#3B82F6] border-[#3B82F6] text-white' : 'border-white/20 text-[#94A3B8]'
                      }`}>
                        {opt.key}
                      </span>
                      <span className="text-sm leading-relaxed pt-0.5">{opt.text}</span>
                    </button>
                  );
                })}
              </div>

              {/* Navigation */}
              <div className="flex items-center justify-between pt-2">
                <button type="button" onClick={() => setCurrentIdx(Math.max(0, currentIdx - 1))}
                  disabled={currentIdx === 0}
                  className="btn-secondary disabled:opacity-30 py-2 px-4 text-sm">
                  <ArrowLeft className="w-4 h-4" /> Previous
                </button>

                <div className="flex items-center gap-3">
                  <button type="button" onClick={() => toggleMarked(currentQ.id)}
                    className={`flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold transition-all ${
                      marked[currentQ.id]
                        ? 'bg-amber-500/15 border border-amber-500/40 text-amber-300'
                        : 'bg-white/5 border border-white/10 text-[#94A3B8] hover:text-amber-300'
                    }`}>
                    <Bookmark className="w-3.5 h-3.5" />
                    {marked[currentQ.id] ? 'Marked' : 'Mark'}
                  </button>

                  {currentIdx < questions.length - 1 ? (
                    <button type="button" onClick={() => setCurrentIdx(currentIdx + 1)}
                      className="btn-primary py-2 px-4 text-sm">
                      Next <ArrowRight className="w-4 h-4" />
                    </button>
                  ) : (
                    <button type="button"
                      onClick={() => { if (window.confirm(`Submit exam? Answered: ${answeredCount}/${questions.length}`)) handleSubmit(); }}
                      className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-white font-bold text-sm transition-all">
                      <Send className="w-4 h-4" /> Submit Exam
                    </button>
                  )}
                </div>
              </div>
            </>
          )}
        </main>

        {/* Sidebar Palette */}
        <aside className={`w-56 shrink-0 border-l border-white/8 bg-[#080D1B] p-4 space-y-5 hidden lg:block`}>
          <div>
            <p className="text-xs font-semibold text-[#94A3B8] mb-2">Answered {answeredCount}/{questions.length}</p>
            <div className="grid grid-cols-5 gap-1.5">
              {questions.map((q, i) => {
                const isAns = !!answers[q.id];
                const isMar = marked[q.id];
                const isCur = currentIdx === i;
                return (
                  <button key={q.id} type="button" onClick={() => setCurrentIdx(i)}
                    className={`w-9 h-9 rounded-lg text-xs font-bold transition-all ${
                      isCur ? 'ring-2 ring-[#22D3EE] ring-offset-1 ring-offset-[#080D1B]' : ''
                    } ${
                      isMar ? 'bg-amber-500/25 text-amber-300 border border-amber-500/50' :
                      isAns ? 'bg-[#3B82F6]/25 text-[#3B82F6] border border-[#3B82F6]/40' :
                      'bg-white/5 text-[#64748B] border border-white/8'
                    }`}>
                    {i + 1}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="space-y-2 text-[11px]">
            {[
              { color: 'bg-[#3B82F6]/25 border-[#3B82F6]/40', label: 'Answered' },
              { color: 'bg-amber-500/25 border-amber-500/40', label: 'Marked Review' },
              { color: 'bg-white/5 border-white/10', label: 'Not Visited' },
            ].map(({ color, label }) => (
              <div key={label} className="flex items-center gap-2 text-[#94A3B8]">
                <div className={`w-4 h-4 rounded border ${color}`} />
                {label}
              </div>
            ))}
          </div>

          <div className="space-y-2 text-xs text-[#94A3B8] border-t border-white/8 pt-4">
            <p>Answered: <span className="text-white font-bold">{answeredCount}</span></p>
            <p>Marked: <span className="text-amber-300 font-bold">{markedCount}</span></p>
            <p>Unanswered: <span className="text-rose-300 font-bold">{questions.length - answeredCount}</span></p>
          </div>

          <button type="button"
            onClick={() => { if (window.confirm(`Submit? Answered ${answeredCount}/${questions.length}`)) handleSubmit(); }}
            className="w-full flex items-center justify-center gap-2 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-white font-bold text-sm transition-all">
            <Send className="w-4 h-4" /> Submit
          </button>
        </aside>
      </div>

      {/* Mobile Palette Modal */}
      {showPalette && (
        <div className="fixed inset-0 bg-black/60 z-50 flex items-end lg:hidden" onClick={() => setShowPalette(false)}>
          <div className="w-full bg-[#10182B] border-t border-white/10 p-4 space-y-4" onClick={(e) => e.stopPropagation()}>
            <p className="text-sm font-bold">Question Navigator</p>
            <div className="grid grid-cols-7 gap-2">
              {questions.map((q, i) => (
                <button key={q.id} type="button" onClick={() => { setCurrentIdx(i); setShowPalette(false); }}
                  className={`w-full aspect-square rounded-lg text-xs font-bold ${
                    marked[q.id] ? 'bg-amber-500/25 text-amber-300' :
                    answers[q.id] ? 'bg-[#3B82F6]/25 text-[#3B82F6]' :
                    'bg-white/5 text-[#64748B]'
                  } ${currentIdx === i ? 'ring-2 ring-[#22D3EE]' : ''}`}>
                  {i + 1}
                </button>
              ))}
            </div>
            <button type="button" onClick={() => setShowPalette(false)}
              className="w-full py-2 rounded-xl bg-white/5 text-[#94A3B8] text-sm">
              Close
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
