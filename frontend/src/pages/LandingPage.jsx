import React, { useRef, useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowUpRight, BookOpen, FileQuestion, MonitorPlay, ShieldCheck, X } from 'lucide-react';
import EndlessDiveCanvas from '../components/EndlessDiveCanvas';
import { DIVE_STOPS, CHAPTERS, getChapterForIndex } from '../data/diveStops';

const TOTAL = DIVE_STOPS.length;

function wrapIdx(i) {
  return ((i % TOTAL) + TOTAL) % TOTAL;
}

const DEMO_QUICK_RESOURCES = {
  notes: [
    { code: 'CS601', title: 'Machine Learning & Neural Architectures', unit: 'Module 1–4 · 48 Pages', block: 'Block A · Central Library' },
    { code: 'CS602', title: 'Distributed Systems & Consensus (Raft/Paxos)', unit: 'Module 1–3 · 36 Pages', block: 'Block B · Research Hub' },
    { code: 'CS503', title: 'Database Internals, ACID & MVCC', unit: 'Module 1–5 · 62 Pages', block: 'Block A · Central Library' },
    { code: 'IOT401', title: 'Embedded Systems, MQTT & Edge Security', unit: 'Module 1–4 · 41 Pages', block: 'Block C · Innovation Villa' },
  ],
  questions: [
    { topic: 'Distributed Systems', stem: 'What is the minimum quorum size required in a 5-node Raft cluster to tolerate network partitions?', diff: 'Medium', bloom: 'Analyze' },
    { topic: 'Database Internals', stem: 'Which isolation level prevents phantom reads using range locks or serializable snapshot isolation?', diff: 'Hard', bloom: 'Evaluate' },
    { topic: 'Machine Learning', stem: 'Why does Batch Normalization stabilize gradient flow in deep residual networks?', diff: 'Medium', bloom: 'Understand' },
    { topic: 'Computer Networks', stem: 'How does TCP BBR differ from CUBIC when estimating bottleneck bandwidth and RTT?', diff: 'Hard', bloom: 'Analyze' },
  ],
};

export default function LandingPage() {
  const navigate = useNavigate();
  const canvasRef = useRef(null);

  const [loadPct, setLoadPct] = useState(0);
  const [isReady, setIsReady] = useState(false);
  const [loaderGone, setLoaderGone] = useState(false);
  const [hasInteracted, setHasInteracted] = useState(false);
  const [activeDrawer, setActiveDrawer] = useState(null); // 'notes' | 'questions' | null

  // Dive position state
  const [diveT, setDiveT] = useState(4.1);

  // Chapter transition state
  const currentIdx = wrapIdx(Math.floor(diveT));
  const f = diveT - Math.floor(diveT);
  const nextIdx = wrapIdx(currentIdx + 1);

  const dominantIdx = f > 0.5 ? nextIdx : currentIdx;
  const activeChapter = getChapterForIndex(dominantIdx);

  const [displayChapter, setDisplayChapter] = useState(activeChapter);
  const [headlinePhase, setHeadlinePhase] = useState('visible'); // 'visible' | 'exit' | 'enter'

  useEffect(() => {
    if (activeChapter.id !== displayChapter.id) {
      setHeadlinePhase('exit');
      const t1 = setTimeout(() => {
        setDisplayChapter(activeChapter);
        setHeadlinePhase('enter');
        requestAnimationFrame(() => {
          requestAnimationFrame(() => setHeadlinePhase('visible'));
        });
      }, 820);
      return () => clearTimeout(t1);
    }
    return undefined;
  }, [activeChapter, displayChapter.id]);

  // Smooth height interpolation between current and next stop
  const h0 = DIVE_STOPS[currentIdx].height;
  const h1 = DIVE_STOPS[nextIdx].height;
  const smoothHeight = Math.round(h0 + (h1 - h0) * f);
  const rulerPct = Math.max(0, Math.min(100, (smoothHeight / 240) * 100));

  // Next card shows the picture after the one currently filling most of the screen
  const cardStop = DIVE_STOPS[wrapIdx(dominantIdx + 1)];

  const handleReady = useCallback(() => {
    setIsReady(true);
    setTimeout(() => setLoaderGone(true), 1050);
  }, []);

  // Fallback safety: if external image proxy is slow, reveal UI after 4.5s max
  useEffect(() => {
    const fallbackTimer = setTimeout(() => {
      if (!isReady) handleReady();
    }, 4500);
    return () => clearTimeout(fallbackTimer);
  }, [isReady, handleReady]);

  const handleNextCardClick = () => {
    canvasRef.current?.pushSpeed(1.5);
  };

  return (
    <div className="relative w-screen h-screen overflow-hidden bg-[#0d1420] text-white font-poppins select-none">
      {/* WebGL 2 Single-Pass Endless Dive Canvas */}
      <EndlessDiveCanvas
        ref={canvasRef}
        onLoadProgress={setLoadPct}
        onReady={handleReady}
        onPositionChange={setDiveT}
        onFirstInteract={() => setHasInteracted(true)}
        isPausedExternal={Boolean(activeDrawer)}
      />

      {/* Top & Bottom Soft Legibility Shades */}
      <div
        className="fixed inset-x-0 top-0 pointer-events-none"
        style={{
          height: '24vh',
          background: 'linear-gradient(to bottom, rgba(8,14,26,0.42), rgba(8,14,26,0))',
          zIndex: 10,
        }}
      />
      <div
        className="fixed inset-x-0 bottom-0 pointer-events-none"
        style={{
          height: '44vh',
          background: 'linear-gradient(to top, rgba(6,10,20,0.6), rgba(6,10,20,0))',
          zIndex: 10,
        }}
      />

      {/* TOP NAVIGATION BAR */}
      <header
        className={`fixed inset-x-0 top-0 flex items-start justify-between transition-all duration-700 ${
          isReady ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4'
        }`}
        style={{
          paddingTop: '30px',
          paddingInline: '6.5vw',
          zIndex: 20,
          transitionDelay: '0.15s',
          transitionTimingFunction: 'cubic-bezier(0.16, 1, 0.3, 1)',
        }}
      >
        {/* Left Links (hidden < 760px) */}
        <div className="hidden md:flex items-center text-[13px] font-medium" style={{ gap: 'clamp(18px, 3vw, 52px)' }}>
          <button
            type="button"
            onClick={() => setActiveDrawer('notes')}
            className="dive-nav-link text-white cursor-pointer"
          >
            Notes &amp; Library
          </button>
          <button
            type="button"
            onClick={() => setActiveDrawer('questions')}
            className="dive-nav-link text-white cursor-pointer"
          >
            Question Bank
          </button>
        </div>

        {/* Center Wordmark */}
        <div className="mx-auto md:mx-0 text-center">
          <div
            className="font-marcellus text-white leading-none"
            style={{ fontSize: 'clamp(30px, 3.1vw, 46px)', letterSpacing: '0.2em' }}
          >
            SNPSU
          </div>
          <div
            className="font-poppins font-semibold text-white/90 mt-1.5"
            style={{ fontSize: '10px', letterSpacing: '0.42em' }}
          >
            EXAMNEXUS AI
          </div>
        </div>

        {/* Right Links (hidden < 760px) */}
        <div className="hidden md:flex items-center text-[13px] font-medium" style={{ gap: 'clamp(16px, 2.5vw, 40px)' }}>
          <button
            type="button"
            onClick={() => navigate('/overview')}
            className="dive-nav-link text-[#22D3EE] cursor-pointer"
          >
            About
          </button>
          <button
            type="button"
            onClick={() => setActiveDrawer('exam')}
            className="dive-nav-link text-white cursor-pointer"
          >
            Exam Arena
          </button>
          <button
            type="button"
            onClick={() => navigate('/login')}
            className="dive-nav-link text-white cursor-pointer"
          >
            Portal Login
          </button>
        </div>
      </header>

      {/* Mobile Quick Portal Bar (< 760px) */}
      <div className="md:hidden fixed top-[92px] inset-x-0 flex justify-center gap-2 px-4 z-20">
        <button
          type="button"
          onClick={() => setActiveDrawer('notes')}
          className="px-3 py-1 rounded-full bg-white/15 backdrop-blur-md text-[11px] font-medium text-white"
        >
          Notes
        </button>
        <button
          type="button"
          onClick={() => setActiveDrawer('questions')}
          className="px-3 py-1 rounded-full bg-white/15 backdrop-blur-md text-[11px] font-medium text-white"
        >
          Questions
        </button>
        <button
          type="button"
          onClick={() => navigate('/login')}
          className="px-3 py-1 rounded-full bg-[#3B82F6]/80 backdrop-blur-md text-[11px] font-semibold text-white"
        >
          Portals →
        </button>
      </div>

      {/* BOTTOM-LEFT: CHAPTER LABEL & TWO-LINE HEADLINE */}
      <div
        className={`fixed transition-all duration-700 pointer-events-none ${
          isReady ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4'
        }`}
        style={{
          left: '4.2vw',
          bottom: 'clamp(150px, 5.4vh, 56px)',
          zIndex: 20,
          transitionDelay: '0.28s',
          transitionTimingFunction: 'cubic-bezier(0.16, 1, 0.3, 1)',
        }}
      >
        {/* Desktop bottom inset override */}
        <div className="hidden md:block" />
        <div
          className={`flex items-center gap-3 transition-opacity duration-500 ${
            headlinePhase === 'exit' ? 'opacity-0' : 'opacity-100'
          }`}
        >
          <span className="inline-block w-7 h-[1px] bg-white/80" />
          <span className="text-[12px] font-semibold uppercase tracking-[0.28em] text-white/95">
            {displayChapter.label}
          </span>
        </div>

        <h1
          className="mt-[14px] font-bold text-white"
          style={{
            fontSize: 'clamp(40px, 6.1vw, 104px)',
            lineHeight: 0.98,
            letterSpacing: '-0.035em',
            textShadow: '0 2px 30px rgba(0,0,0,0.22)',
          }}
        >
          <span className="chapter-line-wrap">
            <span
              className="chapter-line-inner"
              style={{
                transform:
                  headlinePhase === 'exit'
                    ? 'translateY(-110%)'
                    : headlinePhase === 'enter'
                    ? 'translateY(110%)'
                    : 'translateY(0%)',
              }}
            >
              {displayChapter.line1}
            </span>
          </span>
          <span className="chapter-line-wrap">
            <span
              className="chapter-line-inner"
              style={{
                transitionDelay: '60ms',
                transform:
                  headlinePhase === 'exit'
                    ? 'translateY(-110%)'
                    : headlinePhase === 'enter'
                    ? 'translateY(110%)'
                    : 'translateY(0%)',
              }}
            >
              {displayChapter.line2}
            </span>
          </span>
        </h1>
      </div>

      {/* BOTTOM-RIGHT: TWO WHITE CARDS */}
      <div
        className={`fixed flex items-stretch gap-2.5 md:gap-4 transition-all duration-700 left-5 right-5 bottom-5 md:left-auto md:right-[4.2vw] md:bottom-[clamp(26px,5.4vh,56px)] ${
          isReady ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4'
        }`}
        style={{
          zIndex: 20,
          transitionDelay: '0.4s',
          transitionTimingFunction: 'cubic-bezier(0.16, 1, 0.3, 1)',
        }}
      >
        {/* Card 1: NEXT Stop */}
        <div
          onClick={handleNextCardClick}
          role="button"
          tabIndex={0}
          onKeyDown={(e) => e.key === 'Enter' && handleNextCardClick()}
          className="group flex-1 md:flex-none md:min-w-[270px] bg-white text-[#121418] rounded-[20px] p-3 md:p-3.5 flex items-center gap-3 md:gap-3.5 cursor-pointer transition-transform duration-300 hover:-translate-y-1"
          style={{ boxShadow: '0 20px 50px -18px rgba(0,0,0,0.45)' }}
        >
          <img
            src={cardStop.thumbUrl}
            alt={cardStop.title}
            className="w-16 h-[52px] md:w-24 md:h-[74px] rounded-[13px] object-cover shrink-0 bg-[#0d1420]"
          />
          <div className="min-w-0 flex-1 pr-1 md:pr-6 relative">
            <div className="text-[10px] font-semibold uppercase tracking-[0.22em] text-[#9aa1ad]">
              NEXT · {cardStop.featureTag}
            </div>
            <div className="text-[14px] md:text-[15px] font-semibold text-[#121418] truncate mt-0.5 transition-opacity duration-200">
              {cardStop.title}
            </div>
            <div className="text-[11px] text-[#6b7280] truncate mt-0.5">
              {cardStop.subtitle}
            </div>

            <span className="hidden md:flex w-6 h-6 rounded-full bg-[#121418] text-white items-center justify-center absolute -top-1 right-0 transition-transform duration-300 group-hover:translate-x-[3px] group-hover:-translate-y-[3px]">
              <ArrowUpRight className="w-3.5 h-3.5" />
            </span>
          </div>
        </div>

        {/* Card 2: Elevation + Quick Portal Entry */}
        <div
          onClick={() => navigate('/login')}
          role="button"
          tabIndex={0}
          onKeyDown={(e) => e.key === 'Enter' && navigate('/login')}
          className="bg-white text-[#121418] rounded-[20px] px-4 py-3 md:px-5 md:py-3.5 flex flex-col justify-center cursor-pointer transition-transform duration-300 hover:-translate-y-1 shrink-0"
          style={{ boxShadow: '0 20px 50px -18px rgba(0,0,0,0.45)' }}
        >
          <div className="flex items-baseline gap-1">
            <span className="text-[28px] md:text-[34px] font-semibold leading-none tabular-nums">
              {smoothHeight}
            </span>
            <span className="text-sm font-semibold text-[#121418]">m</span>
          </div>
          <div className="text-[11px] md:text-[12px] text-[#8b93a1] mt-1 whitespace-nowrap">
            campus elevation
          </div>
          <div className="text-[10px] font-semibold text-[#3B82F6] mt-0.5 whitespace-nowrap">
            Enter Portals →
          </div>
        </div>
      </div>

      {/* RIGHT-EDGE HEIGHT RULER (hidden < 760px) */}
      <div
        className={`hidden md:block fixed pointer-events-none transition-all duration-700 ${
          isReady ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4'
        }`}
        style={{
          right: '2.1vw',
          bottom: '18vh',
          top: '30vh',
          zIndex: 20,
          transitionDelay: '0.52s',
        }}
      >
        <div className="relative h-full w-12 flex justify-end">
          {/* Vertical line */}
          <div className="w-[1px] h-full bg-white/55 relative">
            {[0, 60, 120, 180, 240].map((m) => (
              <div
                key={m}
                className="absolute right-0 flex items-center"
                style={{ bottom: `${(m / 240) * 100}%`, transform: 'translateY(50%)' }}
              >
                <span className="text-[10px] font-medium text-white/80 mr-2.5 whitespace-nowrap tabular-nums">
                  {m} m
                </span>
                <span className="w-2.5 h-[1px] bg-white/75" />
              </div>
            ))}

            {/* Glowing height indicator dot */}
            <div
              className="absolute right-[-5px] w-[11px] h-[11px] rounded-full bg-white transition-all duration-100"
              style={{
                bottom: `calc(${rulerPct}% - 5.5px)`,
                boxShadow: '0 0 14px 4px rgba(255, 224, 166, 0.85)',
              }}
            />
          </div>
        </div>
      </div>

      {/* BOTTOM-CENTER SCROLL HINT (hidden < 980px or after first interact) */}
      <div
        className={`hidden lg:flex fixed left-1/2 -translate-x-1/2 flex-col items-center gap-2 pointer-events-none transition-opacity duration-700 ${
          isReady && !hasInteracted ? 'opacity-100' : 'opacity-0'
        }`}
        style={{ bottom: '28px', zIndex: 20 }}
      >
        <div className="w-5 h-8 rounded-full border border-white/75 flex justify-center pt-1.5">
          <div className="w-1 h-1.5 rounded-full bg-white animate-mouse-dot" />
        </div>
        <span className="text-[11px] font-semibold uppercase tracking-[0.3em] text-white/90">
          SCROLL TO DIVE IN
        </span>
      </div>

      {/* INTERACTIVE DRAWER FOR NOTES / LIBRARY / QUESTION BANK */}
      {activeDrawer && (
        <div
          className="fixed inset-0 bg-[#080D1B]/75 backdrop-blur-md flex items-center justify-center p-4"
          style={{ zIndex: 40 }}
          onClick={() => setActiveDrawer(null)}
        >
          <div
            className="w-full max-w-2xl glass-card p-6 sm:p-8 shadow-2xl border-white/15"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-4 border-b border-white/10">
              <div className="flex items-center gap-3">
                {activeDrawer === 'notes' ? (
                  <BookOpen className="w-6 h-6 text-[#22D3EE]" />
                ) : (
                  <FileQuestion className="w-6 h-6 text-[#8B5CF6]" />
                )}
                <div>
                  <h3 className="text-lg font-bold text-white">
                    {activeDrawer === 'notes'
                      ? 'SNPSU Digital Library & Lecture Notes'
                      : 'AI Syllabus-Grounded Question Bank Preview'}
                  </h3>
                  <p className="text-xs text-[#94A3B8]">
                    3-Block Campus Repository · Real-time synced with EXAMNEXUS AI
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setActiveDrawer(null)}
                className="p-2 rounded-lg text-[#94A3B8] hover:text-white hover:bg-white/10"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="mt-5 space-y-3 max-h-[55vh] overflow-y-auto pr-1">
              {activeDrawer === 'notes'
                ? DEMO_QUICK_RESOURCES.notes.map((n) => (
                    <div
                      key={n.code}
                      className="p-4 rounded-xl bg-[#10182B] border border-white/10 flex items-center justify-between gap-4"
                    >
                      <div>
                        <span className="text-[11px] font-mono text-[#22D3EE]">{n.code} · {n.block}</span>
                        <h4 className="text-sm font-semibold text-white mt-0.5">{n.title}</h4>
                        <p className="text-xs text-[#94A3B8] mt-0.5">{n.unit}</p>
                      </div>
                      <button
                        type="button"
                        onClick={() => navigate('/portal/student')}
                        className="btn-secondary text-xs py-2 px-3 shrink-0"
                      >
                        Open in Portal
                      </button>
                    </div>
                  ))
                : DEMO_QUICK_RESOURCES.questions.map((q) => (
                    <div
                      key={q.stem}
                      className="p-4 rounded-xl bg-[#10182B] border border-white/10 space-y-2"
                    >
                      <div className="flex items-center gap-2 text-[11px]">
                        <span className="px-2 py-0.5 rounded bg-[#3B82F6]/20 text-[#3B82F6] font-semibold">
                          {q.topic}
                        </span>
                        <span className="px-2 py-0.5 rounded bg-[#8B5CF6]/20 text-[#8B5CF6] font-semibold">
                          Bloom: {q.bloom}
                        </span>
                        <span className="px-2 py-0.5 rounded bg-amber-500/20 text-amber-300 font-semibold">
                          {q.diff}
                        </span>
                      </div>
                      <p className="text-sm text-white font-medium">{q.stem}</p>
                    </div>
                  ))}
            </div>

            <div className="mt-6 pt-4 border-t border-white/10 flex flex-wrap items-center justify-between gap-3">
              <span className="text-xs text-[#94A3B8]">
                Sign in with 1-click Demo Accounts for full real-time exams &amp; AI recovery
              </span>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => navigate('/portal/student')}
                  className="btn-secondary text-xs"
                >
                  <MonitorPlay className="w-4 h-4 text-[#22D3EE]" />
                  Live Exam Arena
                </button>
                <button
                  type="button"
                  onClick={() => navigate('/overview')}
                  className="btn-secondary text-xs"
                >
                  <Sparkles className="w-4 h-4 text-[#22D3EE]" />
                  Platform Overview &amp; Demo
                </button>
                <button
                  type="button"
                  onClick={() => navigate('/login')}
                  className="btn-primary text-xs"
                >
                  <ShieldCheck className="w-4 h-4" />
                  Portal Sign In
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* FULL-SCREEN LOADER */}
      {!loaderGone && (
        <div
          className={`fixed inset-0 bg-[#0d1420] flex flex-col items-center justify-center transition-opacity duration-1000 ${
            isReady ? 'opacity-0 pointer-events-none' : 'opacity-100'
          }`}
          style={{ zIndex: 50 }}
        >
          <div className="font-marcellus text-[40px] tracking-[0.22em] text-white">SNPSU</div>
          <div className="text-[10px] tracking-[0.4em] text-white/60 mt-1 mb-6">
            EXAMNEXUS AI · LOADING CAMPUS RING
          </div>
          <div className="w-[160px] h-[2px] bg-white/15 overflow-hidden rounded-full">
            <div
              className="h-full bg-white transition-all duration-150"
              style={{ width: `${loadPct}%` }}
            />
          </div>
          <div className="text-[11px] font-mono text-white/50 mt-2 tabular-nums">{loadPct}%</div>
        </div>
      )}
    </div>
  );
}
