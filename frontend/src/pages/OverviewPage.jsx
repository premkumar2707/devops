import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Sparkles, Users, BookOpen, FileQuestion, Award, Play, ArrowRight,
  ArrowLeft, GraduationCap, Brain, ShieldCheck, CheckCircle2, Video,
  TrendingUp, Upload, Clock,
} from 'lucide-react';
import api from '../services/api';

export default function OverviewPage() {
  const navigate = useNavigate();
  const [stats, setStats] = useState({
    usersCount: 5,
    subjectsCount: 6,
    questionsCount: 12,
    approvedQuestionsCount: 10,
    examsCount: 4,
    subjects: [],
  });
  const [playingDemo, setPlayingDemo] = useState(false);

  useEffect(() => {
    api.get('/public/stats')
      .then((res) => setStats(res.data))
      .catch(() => {});
  }, []);

  return (
    <div className="min-h-screen cosmic-bg text-[#F0F4FF] relative overflow-x-hidden">
      {/* Top Bar */}
      <header className="sticky top-0 z-40 px-6 py-4 flex items-center justify-between"
        style={{ background: 'rgba(5,8,22,0.85)', backdropFilter: 'blur(24px)', borderBottom: '1px solid rgba(99,130,255,0.10)' }}>
        <button type="button" onClick={() => navigate('/')} className="flex items-center gap-2 text-xs text-[#94A3B8] hover:text-white transition-colors">
          <ArrowLeft className="w-4 h-4" /> Back to Home
        </button>
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-[#3B82F6] via-[#6366F1] to-[#22D3EE] flex items-center justify-center font-black text-white text-xs">
            A
          </div>
          <span className="font-bold text-sm tracking-wide">EXAMNEXUS AI</span>
        </div>
        <button type="button" onClick={() => navigate('/login')} className="btn-primary text-xs py-2 px-4">
          Login Portal <ArrowRight className="w-3.5 h-3.5" />
        </button>
      </header>

      <main className="max-w-6xl mx-auto px-6 py-10 space-y-12">
        {/* Hero Introduction */}
        <section className="liquid-banner rounded-3xl p-8 md:p-10 text-center space-y-4">
          <span className="section-badge mx-auto"><Sparkles className="w-3 h-3" /> Enterprise AI Examination Ecosystem</span>
          <h1 className="text-3xl md:text-5xl font-black text-white leading-tight">
            Smarter Examinations. <span className="text-gradient-blue">Adaptive Learning.</span>
          </h1>
          <p className="max-w-2xl mx-auto text-sm md:text-base text-[#CBD5E1] leading-relaxed">
            EXAMNEXUS AI connects faculty-uploaded lecture PDFs, AI-synthesized important question banks, server-authoritative online exams,
            knowledge-gap detection, and real-time daily/monthly performance reports in one Liquid Glass platform.
          </p>
          <div className="pt-2 flex flex-wrap items-center justify-center gap-3">
            <button type="button" onClick={() => navigate('/login')} className="btn-primary px-6 py-3 text-sm">
              Next: Go to Login <ArrowRight className="w-4 h-4" />
            </button>
            <button type="button" onClick={() => setPlayingDemo(true)} className="btn-secondary px-6 py-3 text-sm">
              <Play className="w-4 h-4 text-[#22D3EE]" /> Watch Platform Demo
            </button>
          </div>
        </section>

        {/* Live Platform Numbers */}
        <section className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {[
            { label: 'Active Users', value: stats.usersCount, sub: 'Students, Faculty & Admin', icon: Users, color: 'text-blue-400' },
            { label: 'Subjects', value: stats.subjectsCount, sub: 'Semester 4–7 Courses', icon: BookOpen, color: 'text-purple-400' },
            { label: 'Question Bank', value: stats.questionsCount, sub: `${stats.approvedQuestionsCount} Approved`, icon: FileQuestion, color: 'text-cyan-400' },
            { label: 'Live Exams', value: stats.examsCount, sub: 'Server-Timed & Graded', icon: Award, color: 'text-emerald-400' },
          ].map(({ label, value, sub, icon: Icon, color }) => (
            <div key={label} className="kpi-glass p-5 rounded-2xl">
              <Icon className={`w-5 h-5 ${color} mb-2`} />
              <p className="text-2xl font-black text-white">{value}</p>
              <p className="text-xs font-semibold text-[#CBD5E1]">{label}</p>
              <p className="text-[11px] text-[#64748B] mt-0.5">{sub}</p>
            </div>
          ))}
        </section>

        {/* How It Helps Everyone */}
        <section className="space-y-5">
          <div className="text-center">
            <h2 className="text-2xl font-bold text-white">How EXAMNEXUS AI Helps</h2>
            <p className="text-xs text-[#94A3B8] mt-1">Designed for Students, Faculty, and Institutional Administrators</p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {[
              {
                title: 'For Students',
                icon: GraduationCap,
                color: 'text-blue-400',
                points: [
                  'Upload PDF/notes to get ★ Very Important reference questions',
                  'Filter Practice Tests by Semester, Subject & Topic',
                  'Real-time Daily & Monthly accuracy reports via Socket.IO',
                  'AI Learning Hub for instant syllabus-grounded doubt solving',
                ],
              },
              {
                title: 'For Teachers (Faculty)',
                icon: Brain,
                color: 'text-purple-400',
                points: [
                  'Add Subjects & upload PDFs to generate 15–25 questions',
                  'Approve, edit, or mark questions as ★ Very Important',
                  'Create & publish server-timed examinations in seconds',
                  'Monitor live student exam telemetry in real time',
                ],
              },
              {
                title: 'For Administrators',
                icon: ShieldCheck,
                color: 'text-emerald-400',
                points: [
                  'Full control over users, subjects, exams & question bank',
                  'Live Socket.IO audit logs & active client monitoring',
                  'One-click Demo Reset & institutional health dashboard',
                  'Role-based access control with bcrypt + JWT security',
                ],
              },
            ].map(({ title, icon: Icon, color, points }) => (
              <div key={title} className="liquid-glass p-6 rounded-2xl space-y-3">
                <div className="flex items-center gap-2.5">
                  <Icon className={`w-5 h-5 ${color}`} />
                  <h3 className="font-bold text-base text-white">{title}</h3>
                </div>
                <ul className="space-y-2">
                  {points.map((pt) => (
                    <li key={pt} className="flex items-start gap-2 text-xs text-[#CBD5E1]">
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0 mt-0.5" />
                      <span>{pt}</span>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </section>

        {/* Demo Video & Interactive Walkthrough */}
        <section className="liquid-glass p-6 md:p-8 rounded-3xl space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-xl font-bold text-white flex items-center gap-2">
                <Video className="w-5 h-5 text-[#22D3EE]" /> Platform Demo Walkthrough
              </h2>
              <p className="text-xs text-[#94A3B8] mt-1">See how Teacher PDF Upload → Approval → Student Practice Quiz → Real-Time Reports work together.</p>
            </div>
            <button type="button" onClick={() => setPlayingDemo((v) => !v)} className="btn-secondary text-xs py-2 px-4">
              {playingDemo ? 'Hide Walkthrough' : 'Play Walkthrough'}
            </button>
          </div>

          <div className="rounded-2xl overflow-hidden border border-white/10 bg-[#040714] p-6">
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              {[
                { step: '01', title: 'Teacher Uploads PDF', desc: 'Selects Sem, Subject & generates 20 questions', icon: Upload },
                { step: '02', title: 'Teacher Approves', desc: 'Selects & approves ★ Very Important questions', icon: CheckCircle2 },
                { step: '03', title: 'Student Practices', desc: 'Filters Sem/Subject, studies or takes timed quiz', icon: Clock },
                { step: '04', title: 'Live Reports', desc: 'Daily & Monthly analytics update in real time', icon: TrendingUp },
              ].map(({ step, title, desc, icon: Icon }) => (
                <div key={step} className="p-4 rounded-xl bg-[#0A1228]/90 border border-[#3B82F6]/20 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-xs text-[#22D3EE] font-bold">STEP {step}</span>
                    <Icon className="w-4 h-4 text-[#8B5CF6]" />
                  </div>
                  <p className="text-sm font-bold text-white">{title}</p>
                  <p className="text-xs text-[#94A3B8]">{desc}</p>
                </div>
              ))}
            </div>
          </div>

          <div className="flex justify-center pt-2">
            <button type="button" onClick={() => navigate('/login')} className="btn-primary px-8 py-3.5 text-sm font-bold">
              Continue to Login <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </section>
      </main>
    </div>
  );
}
