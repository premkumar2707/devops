import React, { useEffect, useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Gamepad2, Brain, Cpu, Code2, Zap, Trophy, Flame, RotateCcw,
  Play, CheckCircle2, XCircle, Sparkles, Timer, Award, ArrowLeft
} from 'lucide-react';

const CODE_CHALLENGES = [
  {
    lang: 'Python',
    prompt: 'What does this Python snippet output?',
    code: 'nums = [1, 2, 3, 4]\nprint([x * 2 for x in nums if x % 2 == 0])',
    options: ['[2, 4, 6, 8]', '[4, 8]', '[2, 6]', '[1, 4]'],
    answer: 1,
    xp: 35,
  },
  {
    lang: 'JavaScript',
    prompt: 'Spot the output of this JS closure:',
    code: 'const add = (a) => (b) => a + b;\nconsole.log(add(7)(5));',
    options: ['12', '75', 'undefined', 'NaN'],
    answer: 0,
    xp: 30,
  },
  {
    lang: 'C',
    prompt: 'What is the value of x after execution?',
    code: 'int x = 5;\nint y = x++ + ++x;\n// printf("%d", x);',
    options: ['5', '6', '7', '12'],
    answer: 2,
    xp: 45,
  },
  {
    lang: 'SQL',
    prompt: 'Which clause filters grouped rows?',
    code: 'SELECT dept, COUNT(*) FROM students\nGROUP BY dept\n___ COUNT(*) > 10;',
    options: ['WHERE', 'HAVING', 'FILTER', 'ORDER BY'],
    answer: 1,
    xp: 30,
  },
  {
    lang: 'Python',
    prompt: 'What is the time complexity of dict lookup on average?',
    code: 'cache = {"cs101": 95}\nval = cache.get("cs101")',
    options: ['O(1)', 'O(log n)', 'O(n)', 'O(n log n)'],
    answer: 0,
    xp: 35,
  },
];

const LOGIC_LEVELS = [
  {
    title: 'Level 1 · AND + OR Gate',
    desc: 'Set inputs A, B, C so that ((A AND B) OR C) = 1 while A = 0',
    target: 1,
    lockedA: 0,
    evalFn: (a, b, c) => ((a & b) | c),
    hint: 'Since A is locked to 0, (A AND B) is 0. Toggle C to 1!',
    xp: 30,
  },
  {
    title: 'Level 2 · XOR Parity Gate',
    desc: 'Set A, B, C so that ((A XOR B) AND C) = 1',
    target: 1,
    lockedA: null,
    evalFn: (a, b, c) => ((a ^ b) & c),
    hint: 'A and B must be different (0 & 1 or 1 & 0), and C must be 1.',
    xp: 40,
  },
  {
    title: 'Level 3 · NAND Security Lock',
    desc: 'Unlock the vault: (!(A AND B) AND (B XOR C)) = 1',
    target: 1,
    lockedA: null,
    evalFn: (a, b, c) => ((!(a & b) ? 1 : 0) & (b ^ c)),
    hint: 'Try A=0, B=1, C=0 or A=1, B=0, C=1.',
    xp: 55,
  },
];

export default function NexusGames({ onEarnXp }) {
  const [activeGame, setActiveGame] = useState(null);
  const [totalXp, setTotalXp] = useState(() => {
    try { return Number(localStorage.getItem('nexus_games_xp') || 240); } catch { return 240; }
  });
  const [streak, setStreak] = useState(() => {
    try { return Number(localStorage.getItem('nexus_games_streak') || 3); } catch { return 3; }
  });
  const [recentToast, setRecentToast] = useState('');

  const awardXp = (amount, label) => {
    setTotalXp((prev) => {
      const next = prev + amount;
      try { localStorage.setItem('nexus_games_xp', String(next)); } catch {}
      return next;
    });
    setRecentToast(`+${amount} XP · ${label}`);
    setTimeout(() => setRecentToast(''), 2600);
    if (onEarnXp) onEarnXp(amount);
  };

  /* ─── GAME 1: MEMORY MATRIX ─── */
  const [memLevel, setMemLevel] = useState(1);
  const [memPhase, setMemPhase] = useState('idle'); // idle | show | play | win | lose
  const [memPattern, setMemPattern] = useState([]);
  const [memPicks, setMemPicks] = useState([]);

  const startMemory = (lvl = memLevel) => {
    const count = Math.min(3 + lvl, 9);
    const chosen = new Set();
    while (chosen.size < count) chosen.add(Math.floor(Math.random() * 16));
    setMemPattern([...chosen]);
    setMemPicks([]);
    setMemPhase('show');
    setTimeout(() => setMemPhase('play'), 1600);
  };

  const pickCell = (idx) => {
    if (memPhase !== 'play' || memPicks.includes(idx)) return;
    if (!memPattern.includes(idx)) {
      setMemPhase('lose');
      return;
    }
    const next = [...memPicks, idx];
    setMemPicks(next);
    if (next.length === memPattern.length) {
      setMemPhase('win');
      awardXp(25 + memLevel * 10, `Memory Matrix Lv.${memLevel}`);
      setMemLevel((l) => l + 1);
    }
  };

  /* ─── GAME 2: LOGIC GATE CIRCUIT ─── */
  const [logicIdx, setLogicIdx] = useState(0);
  const [inputs, setInputs] = useState({ a: 0, b: 0, c: 0 });
  const currentLogic = LOGIC_LEVELS[logicIdx % LOGIC_LEVELS.length];
  const logicOutput = currentLogic.evalFn(
    currentLogic.lockedA !== null ? currentLogic.lockedA : inputs.a,
    inputs.b,
    inputs.c
  );
  const logicSolved = logicOutput === currentLogic.target;

  const nextLogicLevel = () => {
    awardXp(currentLogic.xp, currentLogic.title);
    setLogicIdx((i) => (i + 1) % LOGIC_LEVELS.length);
    setInputs({ a: 0, b: 0, c: 0 });
  };

  /* ─── GAME 3: CODE SPEED & BUG HUNTER ─── */
  const [codeIdx, setCodeIdx] = useState(0);
  const [codeSelected, setCodeSelected] = useState(null);
  const [codeCombo, setCodeCombo] = useState(0);
  const currentCode = CODE_CHALLENGES[codeIdx % CODE_CHALLENGES.length];

  const handleCodeAnswer = (optIdx) => {
    if (codeSelected !== null) return;
    setCodeSelected(optIdx);
    if (optIdx === currentCode.answer) {
      const bonus = codeCombo * 10;
      setCodeCombo((c) => c + 1);
      awardXp(currentCode.xp + bonus, 'Code Speed Solved');
    } else {
      setCodeCombo(0);
    }
  };

  /* ─── GAME 4: BINARY BLITZ ─── */
  const [binRunning, setBinRunning] = useState(false);
  const [binTime, setBinTime] = useState(30);
  const [binTarget, setBinTarget] = useState(10);
  const [binBits, setBinBits] = useState([0, 0, 0, 0, 0]);
  const [binScore, setBinScore] = useState(0);

  const binValue = useMemo(
    () => binBits.reduce((acc, bit, i) => acc + bit * Math.pow(2, 4 - i), 0),
    [binBits]
  );

  useEffect(() => {
    if (!binRunning) return;
    if (binTime <= 0) {
      setBinRunning(false);
      if (binScore > 0) awardXp(binScore * 15, `Binary Blitz (${binScore} solved)`);
      return;
    }
    const t = setTimeout(() => setBinTime((s) => s - 1), 1000);
    return () => clearTimeout(t);
  }, [binRunning, binTime, binScore]);

  useEffect(() => {
    if (binRunning && binValue === binTarget) {
      setBinScore((s) => s + 1);
      setBinTarget(Math.floor(Math.random() * 30) + 2);
      setBinBits([0, 0, 0, 0, 0]);
    }
  }, [binRunning, binValue, binTarget]);

  const startBinaryBlitz = () => {
    setBinScore(0);
    setBinTime(30);
    setBinTarget(Math.floor(Math.random() * 28) + 3);
    setBinBits([0, 0, 0, 0, 0]);
    setBinRunning(true);
  };

  const GAMES = [
    {
      id: 'memory',
      title: 'Memory Matrix',
      subtitle: 'Neural Pattern Recall',
      desc: 'Memorize glowing matrix nodes in 1.6s and reconstruct the exact pattern.',
      icon: Brain,
      gradient: 'from-cyan-500 to-blue-600',
      badge: `Level ${memLevel}`,
    },
    {
      id: 'logic',
      title: 'Logic Gate Lab',
      subtitle: 'Digital Circuit Challenge',
      desc: 'Manipulate AND, OR, XOR & NAND inputs to unlock target circuit outputs.',
      icon: Cpu,
      gradient: 'from-violet-500 to-fuchsia-600',
      badge: '3 Stages',
    },
    {
      id: 'code',
      title: 'Code Speed Arena',
      subtitle: 'Syntax & Output Sprint',
      desc: 'Predict outputs and catch bugs across Python, JS, C, and SQL for combo XP.',
      icon: Code2,
      gradient: 'from-emerald-500 to-teal-600',
      badge: `${codeCombo}x Combo`,
    },
    {
      id: 'binary',
      title: 'Binary Blitz',
      subtitle: '30-Second Bitwise Race',
      desc: 'Flip 5-bit switches at lightning speed to match decimal targets before time runs out.',
      icon: Zap,
      gradient: 'from-amber-500 to-rose-600',
      badge: '30s Rush',
    },
  ];

  return (
    <div className="space-y-6 animate-fade-in-up">
      {/* Header Banner */}
      <div className="liquid-banner rounded-2xl p-6 flex flex-col md:flex-row md:items-center justify-between gap-4 relative overflow-hidden">
        <div className="relative z-10">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/15 text-[11px] font-bold uppercase tracking-wider mb-2">
            <Gamepad2 className="w-3.5 h-3.5" /> Nexus Cognitive Gym
          </div>
          <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
            Nexus Games & Skill Arena
          </h2>
          <p className="text-sm opacity-90 mt-1 max-w-xl">
            Train working memory, debug code at speed, and solve digital logic circuits to earn daily Nexus XP.
          </p>
        </div>

        <div className="flex items-center gap-3 relative z-10">
          <div className="px-4 py-2.5 rounded-2xl bg-black/25 backdrop-blur-md border border-white/15 text-center">
            <p className="text-[10px] uppercase tracking-wider opacity-75">Total XP</p>
            <p className="text-xl font-black flex items-center gap-1.5">
              <Trophy className="w-4 h-4 text-amber-300" /> {totalXp}
            </p>
          </div>
          <div className="px-4 py-2.5 rounded-2xl bg-black/25 backdrop-blur-md border border-white/15 text-center">
            <p className="text-[10px] uppercase tracking-wider opacity-75">Streak</p>
            <p className="text-xl font-black flex items-center gap-1.5">
              <Flame className="w-4 h-4 text-orange-400" /> {streak}d
            </p>
          </div>
        </div>
      </div>

      {/* XP Toast */}
      <AnimatePresence>
        {recentToast && (
          <motion.div
            initial={{ opacity: 0, y: -10, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -10 }}
            className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-500/20 border border-emerald-400/40 text-emerald-300 text-xs font-bold w-fit"
          >
            <Sparkles className="w-4 h-4" /> {recentToast}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Game Selector Grid OR Active Game */}
      {!activeGame ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {GAMES.map((g, i) => {
            const Icon = g.icon;
            return (
              <motion.div
                key={g.id}
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.06 }}
                whileHover={{ y: -4, scale: 1.01 }}
                onClick={() => setActiveGame(g.id)}
                className="liquid-glass-hover hover-shimmer p-6 cursor-pointer group flex flex-col justify-between gap-4"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className={`w-12 h-12 rounded-2xl bg-gradient-to-br ${g.gradient} flex items-center justify-center shadow-lg group-hover:scale-110 transition-transform`}>
                    <Icon className="w-6 h-6 text-white" />
                  </div>
                  <span className="px-2.5 py-1 rounded-full text-[11px] font-bold bg-white/10 border border-white/15">
                    {g.badge}
                  </span>
                </div>
                <div>
                  <h3 className="text-lg font-bold">{g.title}</h3>
                  <p className="text-xs text-[#94A3B8] font-medium mb-2">{g.subtitle}</p>
                  <p className="text-sm text-[#94A3B8] leading-relaxed">{g.desc}</p>
                </div>
                <div className="flex items-center gap-2 text-xs font-bold text-[#22D3EE] group-hover:translate-x-1 transition-transform">
                  <Play className="w-3.5 h-3.5 fill-current" /> Launch Challenge
                </div>
              </motion.div>
            );
          })}
        </div>
      ) : (
        <motion.div
          key={activeGame}
          initial={{ opacity: 0, scale: 0.97 }}
          animate={{ opacity: 1, scale: 1 }}
          className="liquid-glass p-6 space-y-5"
        >
          <div className="flex items-center justify-between border-b border-white/10 pb-4">
            <button
              type="button"
              onClick={() => setActiveGame(null)}
              className="btn-secondary py-1.5 px-3 text-xs"
            >
              <ArrowLeft className="w-3.5 h-3.5" /> All Games
            </button>
            <span className="text-xs font-bold uppercase tracking-wider text-[#22D3EE]">
              {GAMES.find((g) => g.id === activeGame)?.title}
            </span>
          </div>

          {/* ── MEMORY MATRIX UI ── */}
          {activeGame === 'memory' && (
            <div className="max-w-md mx-auto text-center space-y-5">
              <div className="flex items-center justify-between text-xs">
                <span className="font-bold">Level {memLevel}</span>
                <span className="text-[#94A3B8]">
                  {memPhase === 'show' && 'Memorize the glowing tiles!'}
                  {memPhase === 'play' && `Pick ${memPattern.length - memPicks.length} more`}
                  {memPhase === 'win' && 'Perfect Recall! +XP'}
                  {memPhase === 'lose' && 'Missed tile! Try again.'}
                  {memPhase === 'idle' && 'Click Start to begin'}
                </span>
              </div>
              <div className="grid grid-cols-4 gap-3">
                {Array.from({ length: 16 }).map((_, idx) => {
                  const isTarget = memPattern.includes(idx);
                  const isPicked = memPicks.includes(idx);
                  const lit = (memPhase === 'show' && isTarget) || isPicked || (memPhase === 'lose' && isTarget);
                  return (
                    <motion.button
                      key={idx}
                      whileTap={{ scale: 0.92 }}
                      type="button"
                      onClick={() => pickCell(idx)}
                      className={`h-16 rounded-xl border transition-all duration-200 ${
                        lit
                          ? 'bg-gradient-to-br from-cyan-400 to-blue-600 border-cyan-300 shadow-[0_0_20px_rgba(34,211,238,0.5)]'
                          : 'bg-white/5 border-white/10 hover:bg-white/10'
                      }`}
                    />
                  );
                })}
              </div>
              <button
                type="button"
                onClick={() => startMemory(memPhase === 'lose' ? memLevel : memLevel)}
                className="btn-primary px-6 py-2.5 text-sm mx-auto"
              >
                <RotateCcw className="w-4 h-4" />
                {memPhase === 'idle' ? 'Start Matrix' : memPhase === 'win' ? `Next Level (${memLevel})` : 'Retry Level'}
              </button>
            </div>
          )}

          {/* ── LOGIC GATE LAB UI ── */}
          {activeGame === 'logic' && (
            <div className="max-w-lg mx-auto space-y-5">
              <div className="p-4 rounded-xl bg-white/5 border border-white/10">
                <h3 className="font-bold text-base">{currentLogic.title}</h3>
                <p className="text-xs text-[#94A3B8] mt-1">{currentLogic.desc}</p>
                <p className="text-[11px] text-amber-400 mt-2">Hint: {currentLogic.hint}</p>
              </div>
              <div className="grid grid-cols-3 gap-3">
                {['a', 'b', 'c'].map((pin) => {
                  const locked = pin === 'a' && currentLogic.lockedA !== null;
                  const val = locked ? currentLogic.lockedA : inputs[pin];
                  return (
                    <button
                      key={pin}
                      type="button"
                      disabled={locked}
                      onClick={() => setInputs((p) => ({ ...p, [pin]: p[pin] ? 0 : 1 }))}
                      className={`p-4 rounded-2xl border text-center transition-all ${
                        val
                          ? 'bg-emerald-500/20 border-emerald-400 text-emerald-300 shadow-[0_0_18px_rgba(16,185,129,0.25)]'
                          : 'bg-white/5 border-white/15 text-[#94A3B8]'
                      } ${locked ? 'opacity-60 cursor-not-allowed' : 'hover:scale-105'}`}
                    >
                      <p className="text-[11px] uppercase font-bold">Input {pin.toUpperCase()}</p>
                      <p className="text-2xl font-black mt-1">{val}</p>
                      {locked && <span className="text-[10px]">LOCKED</span>}
                    </button>
                  );
                })}
              </div>
              <div className="flex items-center justify-between p-4 rounded-2xl bg-white/5 border border-white/10">
                <div>
                  <p className="text-xs text-[#94A3B8]">Circuit Output</p>
                  <p className={`text-2xl font-black ${logicSolved ? 'text-emerald-400' : 'text-rose-400'}`}>
                    {logicOutput} {logicSolved ? '· UNLOCKED' : `· Need ${currentLogic.target}`}
                  </p>
                </div>
                {logicSolved && (
                  <button type="button" onClick={nextLogicLevel} className="btn-primary px-5 py-2.5 text-xs">
                    <Award className="w-4 h-4" /> Claim +{currentLogic.xp} XP & Next
                  </button>
                )}
              </div>
            </div>
          )}

          {/* ── CODE SPEED ARENA UI ── */}
          {activeGame === 'code' && (
            <div className="max-w-xl mx-auto space-y-4">
              <div className="flex items-center justify-between text-xs">
                <span className="px-2.5 py-1 rounded-full bg-emerald-500/20 text-emerald-300 font-bold">
                  {currentCode.lang}
                </span>
                <span className="font-bold text-amber-400">Combo: {codeCombo}x</span>
              </div>
              <p className="font-semibold text-sm">{currentCode.prompt}</p>
              <pre className="p-4 rounded-xl bg-black/50 border border-white/10 text-xs font-mono text-cyan-300 overflow-x-auto">
                {currentCode.code}
              </pre>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {currentCode.options.map((opt, idx) => {
                  const chosen = codeSelected === idx;
                  const correct = idx === currentCode.answer;
                  let cls = 'bg-white/5 border-white/10 hover:bg-white/10';
                  if (codeSelected !== null) {
                    if (correct) cls = 'bg-emerald-500/25 border-emerald-400 text-emerald-200';
                    else if (chosen) cls = 'bg-rose-500/25 border-rose-400 text-rose-200';
                  }
                  return (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => handleCodeAnswer(idx)}
                      className={`p-3 rounded-xl border text-left text-xs font-mono transition-all flex items-center justify-between ${cls}`}
                    >
                      <span>{opt}</span>
                      {codeSelected !== null && correct && <CheckCircle2 className="w-4 h-4 text-emerald-400" />}
                      {codeSelected !== null && chosen && !correct && <XCircle className="w-4 h-4 text-rose-400" />}
                    </button>
                  );
                })}
              </div>
              {codeSelected !== null && (
                <button
                  type="button"
                  onClick={() => {
                    setCodeSelected(null);
                    setCodeIdx((i) => i + 1);
                  }}
                  className="btn-primary px-5 py-2 text-xs"
                >
                  Next Snippet →
                </button>
              )}
            </div>
          )}

          {/* ── BINARY BLITZ UI ── */}
          {activeGame === 'binary' && (
            <div className="max-w-lg mx-auto text-center space-y-5">
              <div className="flex items-center justify-around p-4 rounded-2xl bg-white/5 border border-white/10">
                <div>
                  <p className="text-[11px] text-[#94A3B8] uppercase">Target Decimal</p>
                  <p className="text-3xl font-black text-[#22D3EE]">{binTarget}</p>
                </div>
                <div>
                  <p className="text-[11px] text-[#94A3B8] uppercase">Your Value</p>
                  <p className="text-3xl font-black">{binValue}</p>
                </div>
                <div>
                  <p className="text-[11px] text-[#94A3B8] uppercase">Time</p>
                  <p className="text-3xl font-black text-amber-400 flex items-center gap-1">
                    <Timer className="w-5 h-5" /> {binTime}s
                  </p>
                </div>
              </div>
              <div className="grid grid-cols-5 gap-2.5">
                {binBits.map((bit, i) => (
                  <button
                    key={i}
                    type="button"
                    disabled={!binRunning}
                    onClick={() =>
                      setBinBits((prev) => prev.map((b, idx) => (idx === i ? (b ? 0 : 1) : b)))
                    }
                    className={`p-3 rounded-xl border transition-all ${
                      bit
                        ? 'bg-gradient-to-b from-amber-400 to-orange-600 border-amber-300 text-white shadow-lg'
                        : 'bg-white/5 border-white/15 text-[#94A3B8]'
                    } disabled:opacity-50`}
                  >
                    <span className="block text-[10px] opacity-75">2^{4 - i}</span>
                    <span className="text-xl font-black">{bit}</span>
                  </button>
                ))}
              </div>
              <div className="flex items-center justify-center gap-4">
                <span className="text-xs font-bold">Solved: {binScore}</span>
                <button type="button" onClick={startBinaryBlitz} className="btn-primary px-6 py-2.5 text-xs">
                  <Play className="w-4 h-4" /> {binRunning ? 'Restart 30s Rush' : 'Start 30s Rush'}
                </button>
              </div>
            </div>
          )}
        </motion.div>
      )}
    </div>
  );
}
