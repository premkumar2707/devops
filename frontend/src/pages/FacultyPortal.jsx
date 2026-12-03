import React, { useEffect, useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Sparkles, CheckCircle, XCircle, Radio, ArrowLeft, LogOut, BookOpen,
  Users, Clock, BarChart2, Layers, ChevronDown, ChevronUp, Filter,
  FileQuestion, TrendingUp, Award, AlertTriangle, Edit3, Plus, Save,
} from 'lucide-react';
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell, CartesianGrid,
  PieChart, Pie, Legend,
} from 'recharts';
import api, { getSocket } from '../services/api';
import { useAuth } from '../context/AuthContext';
import ThemeToggle from '../components/ThemeToggle';

const DIFF_COLOR = { Easy: '#10B981', Medium: '#F59E0B', Hard: '#F43F5E' };
const BLOOM_COLOR = {
  Remember: '#6366F1', Understand: '#8B5CF6', Apply: '#3B82F6',
  Analyze: '#22D3EE', Evaluate: '#F59E0B', Create: '#F43F5E',
};

export default function FacultyPortal() {
  const navigate = useNavigate();
  const { user, login, logout } = useAuth();
  const [overview, setOverview] = useState(null);
  const [liveFeed, setLiveFeed] = useState([]);
  const [aiForm, setAiForm] = useState({
    fileName: '',
    semester: 6,
    subject: 'Distributed Systems',
    topic: 'Raft Consensus',
    content: '',
    difficulty: 'Medium',
    count: 20,
    focusMode: 'MIXED',
  });
  const [selectedIds, setSelectedIds] = useState([]);
  const [generating, setGenerating] = useState(false);
  const [activeTab, setActiveTab] = useState('overview');
  const [filterStatus, setFilterStatus] = useState('ALL');
  const [expandedQ, setExpandedQ] = useState(null);
  const [editingQ, setEditingQ] = useState(null);
  const [savingQ, setSavingQ] = useState(false);
  const [subjectForm, setSubjectForm] = useState({ code: '', name: '', department: 'CSE', semester: 6 });
  const [addingSubject, setAddingSubject] = useState(false);
  const [selectedSubject, setSelectedSubject] = useState(null);
  const [studentsList, setStudentsList] = useState([]);
  const [awardForm, setAwardForm] = useState({ studentEmail: 'student@snpsu.edu.in', milestoneType: '1_WEEK', title: '1 Week Completed — Consistent Learner', desc: 'Completed 7 consecutive days of study & practice' });
  const [actionMsg, setActionMsg] = useState('');

  useEffect(() => {
    const init = async () => {
      if (!localStorage.getItem('examnexus_token')) {
        await login('faculty@snpsu.edu.in', 'Faculty@2026');
      }
      const [res, stuRes] = await Promise.all([
        api.get('/faculty/overview'),
        api.get('/faculty/students'),
      ]);
      setOverview(res.data);
      setLiveFeed(res.data.telemetryFeed || []);
      setStudentsList(stuRes.data.students || []);
    };
    init();

    const socket = getSocket();
    socket.on('faculty:live-update', (evt) => {
      setLiveFeed((prev) => [{ ...evt, occurredAt: new Date().toISOString() }, ...prev.slice(0, 24)]);
    });
    socket.on('faculty:telemetry', (evt) => {
      setLiveFeed((prev) => [evt, ...prev.slice(0, 24)]);
    });

    return () => {
      socket.off('faculty:live-update');
      socket.off('faculty:telemetry');
    };
  }, [login]);

  const handleGenerate = useCallback(async (e) => {
    e.preventDefault();
    setGenerating(true);
    try {
      const res = await api.post('/faculty/ai-generate', aiForm);
      setOverview((prev) => ({
        ...prev,
        questions: [...res.data.generated, ...prev.questions],
      }));
      setActiveTab('questions');
      setFilterStatus('PENDING');
    } finally {
      setGenerating(false);
    }
  }, [aiForm]);

  const handleApproval = useCallback(async (id, status) => {
    const res = await api.patch(`/faculty/questions/${id}/approval`, { status });
    setOverview((prev) => ({
      ...prev,
      questions: prev.questions.map((q) => (q.id === id ? res.data.question : q)),
    }));
  }, []);

  const handleBulkApproval = async (status) => {
    if (selectedIds.length === 0) return;
    const res = await api.patch('/faculty/questions/bulk-approval', { ids: selectedIds, status });
    const updatedMap = new Map(res.data.questions.map((q) => [q.id, q]));
    setOverview((prev) => ({
      ...prev,
      questions: prev.questions.map((q) => updatedMap.get(q.id) || q),
    }));
    setSelectedIds([]);
    setActionMsg(`${res.data.updatedCount} questions marked ${status}`);
    setTimeout(() => setActionMsg(''), 3000);
  };

  const handleTeacherFile = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    let text = '';
    if (!file.name.toLowerCase().endsWith('.pdf')) {
      text = await file.text().catch(() => '');
    } else {
      text = `Uploaded PDF: ${file.name} (${Math.round(file.size / 1024)} KB)`;
    }
    setAiForm((p) => ({
      ...p,
      fileName: file.name,
      content: text.slice(0, 4000) || p.content,
    }));
  };

  const handleAddSubject = async (e) => {
    e.preventDefault();
    if (!subjectForm.code.trim() || !subjectForm.name.trim()) return;
    setAddingSubject(true);
    try {
      const res = await api.post('/faculty/subjects', subjectForm);
      setOverview((prev) => ({ ...prev, subjects: res.data.subjects }));
      setSubjectForm({ code: '', name: '', department: 'CSE', semester: 6 });
      setActionMsg(`Added subject ${res.data.subject.code} — ${res.data.subject.name}`);
      setTimeout(() => setActionMsg(''), 3000);
    } finally {
      setAddingSubject(false);
    }
  };

  const handleAwardAchievement = async (e) => {
    e.preventDefault();
    const res = await api.post('/achievements/award', awardForm);
    setActionMsg(`Awarded "${res.data.achievement.title}" to ${res.data.achievement.studentName}`);
    setTimeout(() => setActionMsg(''), 3000);
  };

  const downloadQuestionPaperPdf = (sub) => {
    const subQs = questions.filter((q) => q.subject === sub.name);
    const win = window.open('', '_blank', 'width=900,height=700');
    if (!win) return;
    win.document.write(`
      <html><head><title>${sub.code} - ${sub.name} Question Paper</title>
      <style>body{font-family:Arial,sans-serif;padding:32px;color:#111}h1,h2{margin:4px 0}hr{margin:16px 0}.q{margin-bottom:16px}</style></head>
      <body>
        <h1>SNPSU — EXAMNEXUS AI</h1>
        <h2>${sub.code}: ${sub.name} (Semester ${sub.semester})</h2>
        <p>Max Marks: ${subQs.length * 2} | Time: 90 Mins</p><hr/>
        ${subQs.map((q, i) => `<div class="q"><b>Q${i + 1}. ${q.stem}</b> (${q.marks || 2} Marks)<br/>${(q.options || []).map((o) => `${o.key}) ${o.text}`).join(' &nbsp;&nbsp; ')}</div>`).join('')}
      </body></html>
    `);
    win.document.close();
    win.print();
  };

  const handleSaveEdit = async (e) => {
    e.preventDefault();
    if (!editingQ) return;
    setSavingQ(true);
    try {
      const res = await api.put(`/faculty/questions/${editingQ.id}`, {
        stem: editingQ.stem,
        subject: editingQ.subject,
        topic: editingQ.topic,
        difficulty: editingQ.difficulty,
        correctKey: editingQ.correctKey,
        explanation: editingQ.explanation,
        options: editingQ.options,
        isImportant: editingQ.isImportant,
      });
      setOverview((prev) => ({
        ...prev,
        questions: prev.questions.map((q) => (q.id === editingQ.id ? res.data.question : q)),
      }));
      setEditingQ(null);
      setActionMsg(`Saved changes to ${res.data.question.id}`);
      setTimeout(() => setActionMsg(''), 3000);
    } finally {
      setSavingQ(false);
    }
  };

  const questions = overview?.questions || [];
  const filteredQs = filterStatus === 'ALL' ? questions : questions.filter((q) => q.approvalStatus === filterStatus);
  const pendingCount = questions.filter((q) => q.approvalStatus === 'PENDING').length;
  const approvedCount = questions.filter((q) => q.approvalStatus === 'APPROVED').length;
  const rejectedCount = questions.filter((q) => q.approvalStatus === 'REJECTED').length;

  const diffData = ['Easy', 'Medium', 'Hard'].map((d) => ({
    name: d,
    count: questions.filter((q) => q.difficulty === d).length,
  }));

  const bloomData = Object.keys(BLOOM_COLOR).map((b) => ({
    name: b,
    count: questions.filter((q) => q.bloomLevel === b).length,
  })).filter((b) => b.count > 0);

  const TABS = [
    { id: 'overview', label: 'Overview', icon: BarChart2 },
    { id: 'subjects', label: `Subjects (${(overview?.subjects || []).length})`, icon: BookOpen },
    { id: 'ai', label: 'AI Generator', icon: Sparkles },
    { id: 'questions', label: `Question Bank${pendingCount > 0 ? ` (${pendingCount}↑)` : ''}`, icon: FileQuestion },
    { id: 'live', label: 'Live Telemetry', icon: Radio },
  ];

  return (
    <div className="min-h-screen bg-[#080D1B] text-[#F8FAFC]">
      <header className="sticky top-0 z-40 bg-[#080D1B]/95 backdrop-blur-xl border-b border-white/8">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <button type="button" onClick={() => navigate('/')}
              className="p-2 rounded-xl bg-white/5 hover:bg-white/10 text-[#94A3B8] hover:text-white transition-colors">
              <ArrowLeft className="w-4 h-4" />
            </button>
            <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-[#8B5CF6] to-[#22D3EE] flex items-center justify-center text-xs font-bold text-white">
              F
            </div>
            <div>
              <span className="font-bold text-sm sm:text-base">Faculty AI Studio</span>
              <p className="text-[11px] text-[#94A3B8]">{user?.name || 'Dr. Preetham Jain M'} · HOD CSE</p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <ThemeToggle />
            {pendingCount > 0 && (
              <span className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-500/10 border border-amber-500/25 text-[11px] text-amber-300">
                <span className="w-1.5 h-1.5 rounded-full bg-amber-400 animate-pulse" />
                {pendingCount} pending approval
              </span>
            )}
            <button type="button" onClick={() => { logout(); navigate('/login'); }}
              className="btn-secondary py-1.5 px-3 text-xs">
              <LogOut className="w-3.5 h-3.5" /> Sign Out
            </button>
          </div>
        </div>
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <div className="flex gap-1 overflow-x-auto scrollbar-hide">
            {TABS.map(({ id, label, icon: Icon }) => (
              <button key={id} type="button" onClick={() => setActiveTab(id)}
                className={`flex items-center gap-1.5 px-3 py-2.5 text-xs font-medium border-b-2 whitespace-nowrap transition-all
                  ${activeTab === id ? 'border-[#8B5CF6] text-[#8B5CF6]' : 'border-transparent text-[#94A3B8] hover:text-white'}`}>
                <Icon className="w-3.5 h-3.5" />
                {label}
              </button>
            ))}
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 py-6 space-y-6">

        {/* ══ OVERVIEW TAB ══ */}
        {activeTab === 'overview' && (
          <>
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              {[
                { label: 'Total Questions', val: questions.length, icon: FileQuestion, color: 'text-[#22D3EE]', bg: 'bg-[#22D3EE]/10' },
                { label: 'Approved', val: approvedCount, icon: CheckCircle, color: 'text-emerald-400', bg: 'bg-emerald-500/10' },
                { label: 'Pending Review', val: pendingCount, icon: Clock, color: 'text-amber-400', bg: 'bg-amber-500/10' },
                { label: 'Active Exams', val: overview?.activeAttemptsCount || 0, icon: Users, color: 'text-[#8B5CF6]', bg: 'bg-[#8B5CF6]/10' },
              ].map(({ label, val, icon: Icon, color, bg }) => (
                <div key={label} className="glass-card p-5 relative overflow-hidden">
                  <div className={`absolute top-3 right-3 p-2 rounded-xl ${bg}`}>
                    <Icon className={`w-4 h-4 ${color}`} />
                  </div>
                  <p className="text-xs text-[#94A3B8]">{label}</p>
                  <p className="text-2xl font-bold mt-2">{val}</p>
                </div>
              ))}
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div className="glass-card p-6">
                <h3 className="text-sm font-bold mb-4 flex items-center gap-2">
                  <Layers className="w-4 h-4 text-[#22D3EE]" /> Difficulty Distribution
                </h3>
                <div className="h-48">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={diffData} barSize={36}>
                      <CartesianGrid stroke="rgba(255,255,255,0.05)" vertical={false} />
                      <XAxis dataKey="name" tick={{ fill: '#94A3B8', fontSize: 12 }} axisLine={false} tickLine={false} />
                      <YAxis tick={{ fill: '#94A3B8', fontSize: 10 }} axisLine={false} tickLine={false} />
                      <Tooltip contentStyle={{ backgroundColor: '#10182B', border: '1px solid rgba(255,255,255,0.15)', borderRadius: 10 }} itemStyle={{ color: '#F8FAFC' }} labelStyle={{ color: '#94A3B8' }} />
                      <Bar dataKey="count" radius={[6, 6, 0, 0]}>
                        {diffData.map((d) => <Cell key={d.name} fill={DIFF_COLOR[d.name]} />)}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>

              <div className="glass-card p-6">
                <h3 className="text-sm font-bold mb-4 flex items-center gap-2">
                  <TrendingUp className="w-4 h-4 text-[#8B5CF6]" /> Bloom's Taxonomy Coverage
                </h3>
                <div className="h-48">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie data={bloomData} dataKey="count" nameKey="name" cx="50%" cy="50%" outerRadius={70} paddingAngle={3}>
                        {bloomData.map((b) => <Cell key={b.name} fill={BLOOM_COLOR[b.name] || '#6366F1'} />)}
                      </Pie>
                      <Tooltip contentStyle={{ backgroundColor: '#10182B', border: '1px solid rgba(255,255,255,0.15)', borderRadius: 10 }} itemStyle={{ color: '#F8FAFC' }} labelStyle={{ color: '#94A3B8' }} />
                      <Legend wrapperStyle={{ fontSize: 10, color: '#94A3B8' }} />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </div>

            {pendingCount > 0 && (
              <div className="glass-card p-5 border border-amber-500/25">
                <div className="flex items-center justify-between">
                  <p className="text-amber-300 font-semibold flex items-center gap-2">
                    <AlertTriangle className="w-4 h-4" /> {pendingCount} question{pendingCount > 1 ? 's' : ''} awaiting your approval
                  </p>
                  <button type="button" onClick={() => { setActiveTab('questions'); setFilterStatus('PENDING'); }}
                    className="px-3 py-1.5 rounded-lg bg-amber-500/15 hover:bg-amber-500/25 text-amber-300 text-xs font-semibold transition-colors">
                    Review Now →
                  </button>
                </div>
              </div>
            )}
          </>
        )}

        {/* ══ SUBJECTS TAB ══ */}
        {activeTab === 'subjects' && (
          <div className="space-y-6">
            <div className="flex items-center justify-between">
              <h2 className="text-xl font-bold">Academic Subjects</h2>
              {actionMsg && <span className="text-xs text-emerald-300 font-semibold">{actionMsg}</span>}
            </div>
            <form onSubmit={handleAddSubject} className="glass-card p-6 grid grid-cols-1 md:grid-cols-5 gap-3 items-end">
              <div>
                <label className="text-xs text-[#94A3B8] mb-1.5 block">Subject Code</label>
                <input value={subjectForm.code} onChange={(e) => setSubjectForm({ ...subjectForm, code: e.target.value })}
                  placeholder="CS701" required
                  className="w-full px-3 py-2.5 rounded-xl bg-[#10182B] border border-white/10 text-sm text-white focus:outline-none focus:border-[#8B5CF6]/50" />
              </div>
              <div className="md:col-span-2">
                <label className="text-xs text-[#94A3B8] mb-1.5 block">Subject Name</label>
                <input value={subjectForm.name} onChange={(e) => setSubjectForm({ ...subjectForm, name: e.target.value })}
                  placeholder="Cloud & DevOps Engineering" required
                  className="w-full px-3 py-2.5 rounded-xl bg-[#10182B] border border-white/10 text-sm text-white focus:outline-none focus:border-[#8B5CF6]/50" />
              </div>
              <div>
                <label className="text-xs text-[#94A3B8] mb-1.5 block">Semester</label>
                <input type="number" min={1} max={8} value={subjectForm.semester}
                  onChange={(e) => setSubjectForm({ ...subjectForm, semester: Number(e.target.value) })}
                  className="w-full px-3 py-2.5 rounded-xl bg-[#10182B] border border-white/10 text-sm text-white focus:outline-none focus:border-[#8B5CF6]/50" />
              </div>
              <button type="submit" disabled={addingSubject} className="btn-primary py-2.5 text-sm">
                <Plus className="w-4 h-4" /> {addingSubject ? 'Adding...' : 'Add Subject'}
              </button>
            </form>

            <div className="space-y-6">
              {Array.from(new Set((overview?.subjects || []).map((s) => Number(s.semester) || 6))).sort((a, b) => a - b).map((sem) => (
                <div key={sem} className="space-y-3">
                  <h3 className="text-sm font-bold text-[#22D3EE] uppercase tracking-wider">Semester {sem} Subjects</h3>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    {(overview?.subjects || []).filter((s) => Number(s.semester) === sem).map((s) => {
                      const subQs = questions.filter((q) => q.subject === s.name);
                      const isSel = selectedSubject?.id === s.id;
                      return (
                        <div key={s.id} onClick={() => setSelectedSubject(isSel ? null : s)}
                          className={`glass-card p-5 space-y-2 cursor-pointer transition-all ${isSel ? 'border-[#22D3EE]/70 ring-1 ring-[#22D3EE]/40' : 'hover:border-white/25'}`}>
                          <div className="flex items-center justify-between">
                            <span className="font-mono text-xs text-[#22D3EE] bg-[#22D3EE]/10 px-2 py-0.5 rounded">{s.code}</span>
                            <span className="text-[11px] text-[#64748B]">Sem {s.semester} · {s.department}</span>
                          </div>
                          <h4 className="font-bold text-sm text-white">{s.name}</h4>
                          <p className="text-xs text-[#94A3B8]">{subQs.length} questions · Click to view &amp; export</p>
                        </div>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>

            {selectedSubject && (
              <div className="glass-card p-6 space-y-4 border border-[#22D3EE]/30">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h3 className="font-bold text-base text-white">{selectedSubject.code} — {selectedSubject.name} (Sem {selectedSubject.semester})</h3>
                    <p className="text-xs text-[#94A3B8]">Showing all {questions.filter((q) => q.subject === selectedSubject.name).length} questions for this subject</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button type="button" onClick={() => { setAiForm((p) => ({ ...p, subject: selectedSubject.name, semester: selectedSubject.semester })); setActiveTab('ai'); }}
                      className="btn-secondary text-xs py-2 px-3">
                      <Sparkles className="w-3.5 h-3.5" /> Generate Quiz
                    </button>
                    <button type="button" onClick={() => downloadQuestionPaperPdf(selectedSubject)}
                      className="btn-primary text-xs py-2 px-3">
                      Download Question Paper (PDF)
                    </button>
                  </div>
                </div>
                <div className="space-y-2 max-h-72 overflow-y-auto">
                  {questions.filter((q) => q.subject === selectedSubject.name).map((q, idx) => (
                    <div key={q.id} className="p-3 rounded-xl bg-[#10182B] border border-white/8 text-xs flex items-start justify-between gap-3">
                      <div>
                        <p className="font-semibold text-white">Q{idx + 1}. {q.stem}</p>
                        <p className="text-[11px] text-[#64748B] mt-0.5">{q.topic} · {q.difficulty} · {q.approvalStatus}</p>
                      </div>
                      <button type="button" onClick={() => setEditingQ({ ...q, options: q.options.map((o) => ({ ...o })) })}
                        className="p-1.5 rounded-lg bg-[#3B82F6]/15 text-[#60A5FA] shrink-0" title="Edit">
                        <Edit3 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Award Achievement to Student */}
            <form onSubmit={handleAwardAchievement} className="glass-card p-6 space-y-4">
              <h3 className="font-bold text-sm text-white flex items-center gap-2">
                <Award className="w-4 h-4 text-amber-400" /> Award Achievement to Student (Real-Time)
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
                <select value={awardForm.studentEmail} onChange={(e) => setAwardForm({ ...awardForm, studentEmail: e.target.value })}
                  className="px-3 py-2 rounded-xl bg-[#10182B] border border-white/10 text-xs text-white">
                  {(studentsList.length ? studentsList : [{ email: 'student@snpsu.edu.in', name: 'Aarav Sharma' }]).map((st) => (
                    <option key={st.email} value={st.email}>{st.name} ({st.email})</option>
                  ))}
                </select>
                <select value={awardForm.milestoneType} onChange={(e) => {
                  const m = e.target.value;
                  const preset = m === '1_WEEK' ? '1 Week Completed — Consistent Learner' : m === '1_MONTH' ? '1 Month Completed — Dedicated Scholar' : m === '100_DAYS' ? '100 Days Completed — Centurion Master' : awardForm.title;
                  setAwardForm({ ...awardForm, milestoneType: m, title: preset });
                }} className="px-3 py-2 rounded-xl bg-[#10182B] border border-white/10 text-xs text-white">
                  <option value="1_WEEK">1 Week Completed</option>
                  <option value="1_MONTH">1 Month Completed</option>
                  <option value="100_DAYS">100 Days Completed</option>
                  <option value="CUSTOM">Custom Achievement</option>
                </select>
                <input value={awardForm.title} onChange={(e) => setAwardForm({ ...awardForm, title: e.target.value })}
                  placeholder="Achievement Title" required
                  className="px-3 py-2 rounded-xl bg-[#10182B] border border-white/10 text-xs text-white" />
                <button type="submit" className="btn-primary text-xs py-2 px-4">Award Badge</button>
              </div>
            </form>
          </div>
        )}

        {/* ══ AI GENERATOR TAB ══ */}
        {activeTab === 'ai' && (
          <div className="space-y-6">
            <div>
              <h2 className="text-xl font-bold">AI Question Synthesis Engine</h2>
              <p className="text-sm text-[#94A3B8] mt-1">Generate syllabus-grounded questions from uploaded course material. All questions require faculty approval before entering live exams.</p>
            </div>

            <form onSubmit={handleGenerate} className="glass-card p-6 space-y-6">
              <div className="flex items-center gap-2 text-[#8B5CF6] font-bold">
                <Sparkles className="w-5 h-5" /> Synthesis Parameters
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                <div>
                  <label className="text-xs text-[#94A3B8] mb-2 block font-medium">Semester</label>
                  <select value={aiForm.semester} onChange={(e) => setAiForm({ ...aiForm, semester: Number(e.target.value) })}
                    className="w-full px-3 py-2.5 rounded-xl bg-[#10182B] border border-white/10 text-sm focus:outline-none focus:border-[#8B5CF6]/50 transition-colors">
                    {[1, 2, 3, 4, 5, 6, 7, 8].map((s) => <option key={s} value={s}>Semester {s}</option>)}
                  </select>
                </div>
                <div>
                  <label className="text-xs text-[#94A3B8] mb-2 block font-medium">Subject</label>
                  <select value={aiForm.subject} onChange={(e) => setAiForm({ ...aiForm, subject: e.target.value })}
                    className="w-full px-3 py-2.5 rounded-xl bg-[#10182B] border border-white/10 text-sm focus:outline-none focus:border-[#8B5CF6]/50 transition-colors">
                    {(overview?.subjects || [
                      { name: 'Distributed Systems' },
                      { name: 'Database Internals' },
                      { name: 'Machine Learning' },
                      { name: 'Computer Networks' },
                      { name: 'Operating Systems' },
                    ]).map((s) => <option key={s.name} value={s.name}>{s.name}</option>)}
                  </select>
                </div>
                <div>
                  <label className="text-xs text-[#94A3B8] mb-2 block font-medium">Topic / Concept</label>
                  <input value={aiForm.topic}
                    onChange={(e) => setAiForm({ ...aiForm, topic: e.target.value })}
                    placeholder="e.g. Raft Consensus"
                    className="w-full px-3 py-2.5 rounded-xl bg-[#10182B] border border-white/10 text-sm focus:outline-none focus:border-[#8B5CF6]/50 transition-colors" />
                </div>
                <div>
                  <label className="text-xs text-[#94A3B8] mb-2 block font-medium">Upload Notes / PDF</label>
                  <input type="file" accept=".pdf,.txt,.md" onChange={handleTeacherFile}
                    className="w-full text-xs text-[#94A3B8] file:mr-2 file:py-2 file:px-3 file:rounded-lg file:border-0 file:text-xs file:font-semibold file:bg-[#8B5CF6]/20 file:text-[#A78BFA]" />
                  {aiForm.fileName && <p className="text-[10px] text-emerald-400 mt-1">Attached: {aiForm.fileName}</p>}
                </div>
                <div>
                  <label className="text-xs text-[#94A3B8] mb-2 block font-medium">Question Focus</label>
                  <select value={aiForm.focusMode} onChange={(e) => setAiForm({ ...aiForm, focusMode: e.target.value })}
                    className="w-full px-3 py-2.5 rounded-xl bg-[#10182B] border border-white/10 text-sm focus:outline-none focus:border-[#8B5CF6]/50 transition-colors">
                    <option value="MIXED">Mixed (★ Fixed Important + Topic-Wise)</option>
                    <option value="IMPORTANT_ONLY">★ Fixed Important Questions Only</option>
                    <option value="TOPIC_WISE">Topic-Wise Coverage</option>
                  </select>
                </div>
                <div>
                  <label className="text-xs text-[#94A3B8] mb-2 block font-medium">Questions to Generate (15–25)</label>
                  <select value={aiForm.count} onChange={(e) => setAiForm({ ...aiForm, count: Number(e.target.value) })}
                    className="w-full px-3 py-2.5 rounded-xl bg-[#10182B] border border-white/10 text-sm focus:outline-none focus:border-[#8B5CF6]/50 transition-colors">
                    <option value={15}>15 Questions</option>
                    <option value={20}>20 Questions (Recommended)</option>
                    <option value={25}>25 Questions</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="text-xs text-[#94A3B8] mb-2 block font-medium">Notes / Syllabus Excerpt (for grounded question extraction)</label>
                <textarea rows={3} value={aiForm.content} onChange={(e) => setAiForm({ ...aiForm, content: e.target.value })}
                  placeholder="Paste key concepts, definitions, or syllabus points from your uploaded PDF/notes..."
                  className="w-full px-3 py-2.5 rounded-xl bg-[#10182B] border border-white/10 text-sm focus:outline-none focus:border-[#8B5CF6]/50 transition-colors" />
              </div>

              <div className="p-4 rounded-xl bg-[#8B5CF6]/5 border border-[#8B5CF6]/20 text-xs text-[#94A3B8] space-y-1">
                <p className="text-[#8B5CF6] font-semibold">ℹ AI Synthesis Process</p>
                <p>1. AI retrieves syllabus chunks from the uploaded module PDF.</p>
                <p>2. Generates MCQ stems grounded in cited source pages.</p>
                <p>3. All generated questions enter PENDING status for your review.</p>
                <p>4. Only APPROVED questions enter live examination pools.</p>
              </div>

              <button type="submit" disabled={generating}
                className="btn-primary w-full py-3 text-sm font-bold disabled:opacity-60">
                {generating ? (
                  <span className="flex items-center justify-center gap-2">
                    <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                    Synthesizing with AI...
                  </span>
                ) : (
                  <span className="flex items-center justify-center gap-2">
                    <Sparkles className="w-4 h-4" /> Generate {aiForm.count} Question{aiForm.count > 1 ? 's' : ''} for Review
                  </span>
                )}
              </button>
            </form>
          </div>
        )}

        {/* ══ QUESTIONS TAB ══ */}
        {activeTab === 'questions' && (
          <div className="space-y-5">
            <div className="flex items-center justify-between gap-4 flex-wrap">
              <h2 className="text-xl font-bold">Question Bank & Approval Gate</h2>
              <div className="flex flex-wrap items-center gap-2">
                <button type="button" onClick={() => setSelectedIds(selectedIds.length === filteredQs.length ? [] : filteredQs.map((q) => q.id))}
                  className="px-3 py-1 rounded-lg text-xs font-semibold bg-white/5 text-[#94A3B8] hover:text-white">
                  {selectedIds.length === filteredQs.length && filteredQs.length > 0 ? 'Unselect All' : 'Select All'}
                </button>
                {selectedIds.length > 0 && (
                  <>
                    <button type="button" onClick={() => handleBulkApproval('APPROVED')}
                      className="px-3 py-1 rounded-lg text-xs font-semibold bg-emerald-500/20 text-emerald-300 border border-emerald-500/35">
                      Approve Selected ({selectedIds.length})
                    </button>
                    <button type="button" onClick={() => handleBulkApproval('REJECTED')}
                      className="px-3 py-1 rounded-lg text-xs font-semibold bg-rose-500/20 text-rose-300 border border-rose-500/35">
                      Reject Selected
                    </button>
                  </>
                )}
                <Filter className="w-4 h-4 text-[#94A3B8]" />
                {['ALL', 'PENDING', 'APPROVED', 'REJECTED'].map((s) => (
                  <button key={s} type="button" onClick={() => setFilterStatus(s)}
                    className={`px-3 py-1 rounded-lg text-xs font-semibold transition-all ${
                      filterStatus === s
                        ? 'bg-[#8B5CF6]/20 text-[#8B5CF6] border border-[#8B5CF6]/40'
                        : 'bg-white/5 text-[#94A3B8] hover:text-white'
                    }`}>
                    {s} {s !== 'ALL' && `(${questions.filter(q => q.approvalStatus === s).length})`}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-3">
              {filteredQs.map((q) => {
                const isExpanded = expandedQ === q.id;
                return (
                  <div key={q.id} className={`rounded-xl bg-[#10182B] border transition-all ${
                    q.approvalStatus === 'PENDING' ? 'border-amber-500/25' :
                    q.approvalStatus === 'APPROVED' ? 'border-emerald-500/20' : 'border-rose-500/20'
                  }`}>
                    <div className="p-4">
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex-1 space-y-2">
                          <div className="flex flex-wrap items-center gap-2 text-[11px]">
                            <input type="checkbox" checked={selectedIds.includes(q.id)}
                              onChange={(e) => setSelectedIds((prev) => e.target.checked ? [...prev, q.id] : prev.filter((id) => id !== q.id))}
                              className="rounded accent-[#8B5CF6] cursor-pointer" />
                            <span className="font-mono text-[#22D3EE]">{q.id}</span>
                            {q.isImportant && <span className="px-2 py-0.5 rounded bg-rose-500/20 text-rose-300 font-bold">★ VERY IMPORTANT</span>}
                            <span className="px-2 py-0.5 rounded bg-white/8 text-[#94A3B8]">{q.subject}</span>
                            <span className="px-2 py-0.5 rounded bg-white/8 text-[#94A3B8]">{q.topic}</span>
                            <span className="px-2 py-0.5 rounded font-semibold" style={{ backgroundColor: `${DIFF_COLOR[q.difficulty]}20`, color: DIFF_COLOR[q.difficulty] }}>{q.difficulty}</span>
                            <span className="px-2 py-0.5 rounded font-semibold" style={{ backgroundColor: `${BLOOM_COLOR[q.bloomLevel] || '#6366F1'}20`, color: BLOOM_COLOR[q.bloomLevel] || '#6366F1' }}>{q.bloomLevel}</span>
                            <span className={`px-2 py-0.5 rounded font-bold ${
                              q.approvalStatus === 'APPROVED' ? 'bg-emerald-500/15 text-emerald-300' :
                              q.approvalStatus === 'REJECTED' ? 'bg-rose-500/15 text-rose-300' : 'bg-amber-500/15 text-amber-300'
                            }`}>{q.approvalStatus}</span>
                          </div>
                          <p className="text-sm font-medium text-white leading-relaxed">{q.stem}</p>
                          <p className="text-[11px] text-[#64748B]">Source: {q.sourceRef} · Quality: {Math.round(q.qualityScore * 100)}%</p>
                        </div>

                        <div className="flex items-center gap-2 shrink-0">
                          <button type="button" onClick={() => setEditingQ({ ...q, options: q.options.map((o) => ({ ...o })) })}
                            className="p-1.5 rounded-lg bg-[#3B82F6]/15 hover:bg-[#3B82F6]/25 text-[#60A5FA] transition-colors" title="Edit Question">
                            <Edit3 className="w-4 h-4" />
                          </button>
                          <button type="button" onClick={() => handleApproval(q.id, 'APPROVED')}
                            className="p-1.5 rounded-lg bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-300 transition-colors" title="Approve">
                            <CheckCircle className="w-4 h-4" />
                          </button>
                          <button type="button" onClick={() => handleApproval(q.id, 'REJECTED')}
                            className="p-1.5 rounded-lg bg-rose-500/15 hover:bg-rose-500/25 text-rose-300 transition-colors" title="Reject">
                            <XCircle className="w-4 h-4" />
                          </button>
                          <button type="button" onClick={() => setExpandedQ(isExpanded ? null : q.id)}
                            className="p-1.5 rounded-lg bg-white/5 hover:bg-white/10 text-[#94A3B8] transition-colors">
                            {isExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                          </button>
                        </div>
                      </div>
                    </div>

                    {isExpanded && (
                      <div className="px-4 pb-4 space-y-3 border-t border-white/5 pt-3">
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                          {q.options.map((opt) => (
                            <div key={opt.key} className={`flex items-start gap-2 p-2.5 rounded-lg text-xs ${
                              opt.key === q.correctKey ? 'bg-emerald-500/10 border border-emerald-500/25 text-emerald-200' : 'bg-white/3 text-[#94A3B8]'
                            }`}>
                              <span className={`font-bold shrink-0 ${opt.key === q.correctKey ? 'text-emerald-400' : 'text-[#64748B]'}`}>{opt.key}.</span>
                              <span>{opt.text}</span>
                            </div>
                          ))}
                        </div>
                        <div className="p-3 rounded-xl bg-[#8B5CF6]/5 border border-[#8B5CF6]/15 text-xs text-[#94A3B8]">
                          <span className="text-[#8B5CF6] font-semibold">Explanation: </span>{q.explanation}
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
              {filteredQs.length === 0 && (
                <div className="text-center py-16 text-[#94A3B8] text-sm">
                  No {filterStatus !== 'ALL' ? filterStatus.toLowerCase() : ''} questions found.
                </div>
              )}
            </div>

            {editingQ && (
              <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4" onClick={() => setEditingQ(null)}>
                <form onSubmit={handleSaveEdit} onClick={(e) => e.stopPropagation()}
                  className="glass-card w-full max-w-2xl p-6 space-y-4 max-h-[90vh] overflow-y-auto">
                  <div className="flex items-center justify-between">
                    <h3 className="font-bold text-base text-white">Edit Subject Question ({editingQ.id})</h3>
                    <button type="button" onClick={() => setEditingQ(null)} className="text-xs text-[#94A3B8] hover:text-white">Close</button>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div>
                      <label className="text-xs text-[#94A3B8] block mb-1">Subject</label>
                      <input value={editingQ.subject} onChange={(e) => setEditingQ({ ...editingQ, subject: e.target.value })}
                        className="w-full px-3 py-2 rounded-lg bg-[#10182B] border border-white/10 text-xs text-white" />
                    </div>
                    <div>
                      <label className="text-xs text-[#94A3B8] block mb-1">Topic</label>
                      <input value={editingQ.topic} onChange={(e) => setEditingQ({ ...editingQ, topic: e.target.value })}
                        className="w-full px-3 py-2 rounded-lg bg-[#10182B] border border-white/10 text-xs text-white" />
                    </div>
                    <div>
                      <label className="text-xs text-[#94A3B8] block mb-1">Difficulty</label>
                      <select value={editingQ.difficulty} onChange={(e) => setEditingQ({ ...editingQ, difficulty: e.target.value })}
                        className="w-full px-3 py-2 rounded-lg bg-[#10182B] border border-white/10 text-xs text-white">
                        <option>Easy</option><option>Medium</option><option>Hard</option>
                      </select>
                    </div>
                  </div>
                  <div>
                    <label className="text-xs text-[#94A3B8] block mb-1">Question Stem</label>
                    <textarea rows={3} value={editingQ.stem} onChange={(e) => setEditingQ({ ...editingQ, stem: e.target.value })}
                      className="w-full px-3 py-2 rounded-lg bg-[#10182B] border border-white/10 text-xs text-white" />
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {editingQ.options.map((opt, idx) => (
                      <div key={opt.key}>
                        <label className="text-[11px] text-[#94A3B8] block mb-1">Option {opt.key}</label>
                        <input value={opt.text} onChange={(e) => {
                          const next = editingQ.options.map((o, i) => (i === idx ? { ...o, text: e.target.value } : o));
                          setEditingQ({ ...editingQ, options: next });
                        }} className="w-full px-3 py-2 rounded-lg bg-[#10182B] border border-white/10 text-xs text-white" />
                      </div>
                    ))}
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-center">
                    <div>
                      <label className="text-xs text-[#94A3B8] block mb-1">Correct Option</label>
                      <select value={editingQ.correctKey} onChange={(e) => setEditingQ({ ...editingQ, correctKey: e.target.value })}
                        className="w-full px-3 py-2 rounded-lg bg-[#10182B] border border-white/10 text-xs text-white">
                        {editingQ.options.map((o) => <option key={o.key} value={o.key}>{o.key}</option>)}
                      </select>
                    </div>
                    <label className="flex items-center gap-2 text-xs text-amber-300 pt-4 cursor-pointer">
                      <input type="checkbox" checked={Boolean(editingQ.isImportant)}
                        onChange={(e) => setEditingQ({ ...editingQ, isImportant: e.target.checked })} />
                      Mark as Very Important Reference Question
                    </label>
                  </div>
                  <div>
                    <label className="text-xs text-[#94A3B8] block mb-1">Explanation</label>
                    <textarea rows={2} value={editingQ.explanation} onChange={(e) => setEditingQ({ ...editingQ, explanation: e.target.value })}
                      className="w-full px-3 py-2 rounded-lg bg-[#10182B] border border-white/10 text-xs text-white" />
                  </div>
                  <div className="flex justify-end gap-2">
                    <button type="button" onClick={() => setEditingQ(null)} className="btn-secondary text-xs py-2 px-4">Cancel</button>
                    <button type="submit" disabled={savingQ} className="btn-primary text-xs py-2 px-4">
                      <Save className="w-3.5 h-3.5" /> {savingQ ? 'Saving...' : 'Save Question'}
                    </button>
                  </div>
                </form>
              </div>
            )}
          </div>
        )}

        {/* ══ LIVE TELEMETRY TAB ══ */}
        {activeTab === 'live' && (
          <div className="space-y-5">
            <div className="flex items-center gap-3">
              <div className="flex items-center gap-2 text-emerald-300 font-bold">
                <Radio className="w-4 h-4 animate-pulse" /> Real-Time Exam Telemetry
              </div>
              <span className="text-xs text-[#94A3B8]">{overview?.activeAttemptsCount || 0} active attempts</span>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
              {[
                { label: 'Students Active', val: overview?.activeAttemptsCount || 0, color: 'text-emerald-400' },
                { label: 'Submissions Today', val: overview?.results?.length || 0, color: 'text-[#22D3EE]' },
                { label: 'Avg Score', val: overview?.results?.length ? `${Math.round(overview.results.reduce((a, r) => a + r.percentage, 0) / overview.results.length)}%` : 'N/A', color: 'text-[#8B5CF6]' },
              ].map(({ label, val, color }) => (
                <div key={label} className="glass-card p-4 text-center">
                  <p className="text-xs text-[#94A3B8]">{label}</p>
                  <p className={`text-2xl font-bold mt-1 ${color}`}>{val}</p>
                </div>
              ))}
            </div>

            <div className="glass-card p-5 space-y-3 max-h-[32rem] overflow-y-auto">
              {liveFeed.length === 0 ? (
                <div className="text-center py-16 text-[#94A3B8] text-sm space-y-2">
                  <Radio className="w-8 h-8 mx-auto opacity-20" />
                  <p>Waiting for live student exam events...</p>
                  <p className="text-xs">Start an exam from the Student portal to see events here in real-time.</p>
                </div>
              ) : (
                liveFeed.map((e, i) => (
                  <div key={i} className={`flex items-start gap-3 p-3 rounded-xl border text-xs ${
                    e.eventType === 'TAB_SWITCH' ? 'bg-amber-500/5 border-amber-500/15' :
                    e.type === 'ATTEMPT_SUBMITTED' ? 'bg-emerald-500/5 border-emerald-500/15' :
                    'bg-white/3 border-white/8'
                  }`}>
                    <div className={`w-2 h-2 rounded-full mt-1 shrink-0 ${
                      e.eventType === 'TAB_SWITCH' ? 'bg-amber-400' :
                      e.type === 'ATTEMPT_SUBMITTED' ? 'bg-emerald-400' : 'bg-[#22D3EE]'
                    }`} />
                    <div>
                      <p className="font-semibold text-white">{e.studentName || 'Candidate'}</p>
                      <p className="text-[#94A3B8]">
                        {e.eventType || e.type}{e.percentage !== undefined ? ` — ${e.percentage}%` : ''}
                      </p>
                      <p className="text-[#64748B] mt-0.5">{e.occurredAt ? new Date(e.occurredAt).toLocaleTimeString() : ''}</p>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
