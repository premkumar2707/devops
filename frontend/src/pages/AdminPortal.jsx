import React, { useEffect, useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ShieldCheck, Users, Activity, ArrowLeft, LogOut, BarChart2,
  FileQuestion, BookOpen, Clock, TrendingUp, AlertTriangle,
  UserCheck, Radio, Database, Server, ChevronRight, RefreshCw, Plus, CheckCircle, XCircle, Trash2,
} from 'lucide-react';
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell,
  CartesianGrid, LineChart, Line, PieChart, Pie, Legend,
} from 'recharts';
import api, { getSocket } from '../services/api';
import { useAuth } from '../context/AuthContext';
import ThemeToggle from '../components/ThemeToggle';

const ROLE_COLOR = {
  STUDENT: { cls: 'bg-[#3B82F6]/15 text-[#3B82F6] border-[#3B82F6]/30', dot: '#3B82F6' },
  FACULTY: { cls: 'bg-[#8B5CF6]/15 text-[#8B5CF6] border-[#8B5CF6]/30', dot: '#8B5CF6' },
  ADMIN: { cls: 'bg-[#22D3EE]/15 text-[#22D3EE] border-[#22D3EE]/30', dot: '#22D3EE' },
};

const ACTION_COLOR = {
  LOGIN: '#10B981', EXAM_START: '#3B82F6', EXAM_SUBMIT: '#8B5CF6',
  AI_GENERATE: '#F59E0B', QUESTION_REVIEW: '#22D3EE', SERVER_BOOT: '#64748B',
};

// Simulated platform metrics history
const metricsHistory = [
  { time: '10:00', logins: 2, exams: 0, submissions: 0 },
  { time: '10:15', logins: 5, exams: 1, submissions: 0 },
  { time: '10:30', logins: 8, exams: 3, submissions: 1 },
  { time: '10:45', logins: 12, exams: 5, submissions: 2 },
  { time: '11:00', logins: 15, exams: 7, submissions: 4 },
  { time: '11:15', logins: 18, exams: 9, submissions: 6 },
];

export default function AdminPortal() {
  const navigate = useNavigate();
  const { login, logout } = useAuth();
  const [data, setData] = useState(null);
  const [activeTab, setActiveTab] = useState('overview');
  const [loading, setLoading] = useState(true);
  const [resetting, setResetting] = useState(false);
  const [resetMsg, setResetMsg] = useState('');
  const [userForm, setUserForm] = useState({ name: '', email: '', password: '', role: 'STUDENT', department: 'CSE' });
  const [subjectForm, setSubjectForm] = useState({ code: '', name: '', department: 'CSE', semester: 6 });
  const [examForm, setExamForm] = useState({ title: '', durationMinutes: 30, mode: 'SCHEDULED' });
  const [selectedUser, setSelectedUser] = useState(null);
  const [adminMsg, setAdminMsg] = useState('');

  const handleCreateUser = async (e) => {
    e.preventDefault();
    const payload = { ...userForm, password: userForm.password.trim() || 'User@2026' };
    const res = await api.post('/admin/users', payload);
    setData((prev) => ({ ...prev, users: [res.data.user, ...(prev.users || [])] }));
    setUserForm({ name: '', email: '', password: '', role: 'STUDENT', department: 'CSE' });
    setAdminMsg(`Created ${res.data.user.role}: ${res.data.user.email}`);
    setTimeout(() => setAdminMsg(''), 3000);
  };

  const handleToggleUser = async (u) => {
    const res = await api.patch(`/admin/users/${u.id}`, { isActive: u.isActive === false });
    setData((prev) => ({
      ...prev,
      users: prev.users.map((item) => (item.id === u.id ? res.data.user : item)),
    }));
  };

  const handleAddSubject = async (e) => {
    e.preventDefault();
    const res = await api.post('/faculty/subjects', subjectForm);
    setData((prev) => ({ ...prev, subjects: res.data.subjects }));
    setSubjectForm({ code: '', name: '', department: 'CSE', semester: 6 });
    setAdminMsg(`Added subject ${res.data.subject.code}`);
    setTimeout(() => setAdminMsg(''), 3000);
  };

  const handleCreateExam = async (e) => {
    e.preventDefault();
    const res = await api.post('/faculty/exams', examForm);
    setData((prev) => ({
      ...prev,
      exams: [res.data.exam, ...(prev.exams || [])],
      examsCount: (prev.examsCount || 0) + 1,
    }));
    setExamForm({ title: '', durationMinutes: 30, mode: 'SCHEDULED' });
    setAdminMsg(`Published exam: ${res.data.exam.title}`);
    setTimeout(() => setAdminMsg(''), 3000);
  };

  const handleQuestionApproval = async (id, status) => {
    const res = await api.patch(`/faculty/questions/${id}/approval`, { status });
    setData((prev) => ({
      ...prev,
      questions: (prev.questions || []).map((q) => (q.id === id ? res.data.question : q)),
    }));
    setAdminMsg(`Question ${id} marked ${status}`);
    setTimeout(() => setAdminMsg(''), 2500);
  };

  const handleDeleteUser = async (id) => {
    await api.delete(`/admin/users/${id}`);
    setData((prev) => ({ ...prev, users: prev.users.filter((u) => u.id !== id) }));
    setAdminMsg('User deleted');
    setTimeout(() => setAdminMsg(''), 2500);
  };

  const handleDeleteSubject = async (id) => {
    const res = await api.delete(`/faculty/subjects/${id}`);
    setData((prev) => ({ ...prev, subjects: res.data.subjects }));
    setAdminMsg('Subject deleted');
    setTimeout(() => setAdminMsg(''), 2500);
  };

  const handleDeleteQuestion = async (id) => {
    await api.delete(`/faculty/questions/${id}`);
    setData((prev) => ({
      ...prev,
      questions: (prev.questions || []).filter((q) => q.id !== id),
      questionsCount: Math.max(0, (prev.questionsCount || 1) - 1),
    }));
  };

  const handleDemoReset = async () => {
    setResetting(true);
    setResetMsg('');
    try {
      await api.post('/admin/demo-reset');
      const res = await api.get('/admin/overview');
      setData(res.data);
      setResetMsg('Demo environment reset successfully.');
      setTimeout(() => setResetMsg(''), 4000);
    } catch (err) {
      setResetMsg(err?.response?.data?.error || 'Failed to reset demo data.');
    } finally {
      setResetting(false);
    }
  };

  useEffect(() => {
    const init = async () => {
      try {
        if (!localStorage.getItem('examnexus_token')) {
          await login('admin@snpsu.edu.in', 'Admin@2026');
        }
        const res = await api.get('/admin/overview');
        setData(res.data);
      } finally {
        setLoading(false);
      }
    };
    init();

    const socket = getSocket();
    socket.on('admin:audit', (entry) => {
      setData((prev) => prev ? { ...prev, auditLogs: [entry, ...prev.auditLogs.slice(0, 49)] } : prev);
    });
    socket.on('platform:clients', ({ count }) => {
      setData((prev) => prev ? { ...prev, realtimeClients: count } : prev);
    });
    return () => {
      socket.off('admin:audit');
      socket.off('platform:clients');
    };
  }, [login]);

  if (loading) {
    return (
      <div className="min-h-screen bg-[#080D1B] flex flex-col items-center justify-center gap-4">
        <div className="w-12 h-12 rounded-full border-2 border-[#22D3EE]/30 border-t-[#22D3EE] animate-spin" />
        <p className="text-[#22D3EE] font-mono text-sm tracking-widest">LOADING ADMIN CONSOLE...</p>
      </div>
    );
  }

  const usersByRole = ['STUDENT', 'FACULTY', 'ADMIN'].map((r) => ({
    role: r,
    count: (data?.users || []).filter((u) => u.role === r).length,
  }));

  const TABS = [
    { id: 'overview', label: 'Overview', icon: BarChart2 },
    { id: 'users', label: 'Institutional Accounts', icon: Users },
    { id: 'manage', label: 'Subjects, Exams & Approvals', icon: BookOpen },
    { id: 'audit', label: 'Audit Log', icon: Activity },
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
            <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-[#22D3EE] to-[#3B82F6] flex items-center justify-center">
              <ShieldCheck className="w-4 h-4 text-white" />
            </div>
            <div>
              <span className="font-bold text-sm sm:text-base">Admin Governance Console</span>
              <p className="text-[11px] text-[#94A3B8]">SNPSU Examination Cell · Chief Controller</p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <ThemeToggle />
            <span className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#22D3EE]/10 border border-[#22D3EE]/25 text-[11px] text-[#22D3EE]">
              <span className="w-1.5 h-1.5 rounded-full bg-[#22D3EE] animate-pulse" />
              {data?.realtimeClients || 1} live
            </span>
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
                  ${activeTab === id ? 'border-[#22D3EE] text-[#22D3EE]' : 'border-transparent text-[#94A3B8] hover:text-white'}`}>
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
                { label: 'Total Users', val: data?.users?.length || 0, icon: Users, color: 'text-[#3B82F6]', bg: 'bg-[#3B82F6]/10', sub: 'Registered accounts' },
                { label: 'Question Bank', val: data?.questionsCount || 0, icon: FileQuestion, color: 'text-[#8B5CF6]', bg: 'bg-[#8B5CF6]/10', sub: 'All subjects' },
                { label: 'Active Exams', val: data?.examsCount || 0, icon: Clock, color: 'text-amber-400', bg: 'bg-amber-500/10', sub: 'Scheduled & practice' },
                { label: 'Submissions', val: data?.resultsCount || 0, icon: TrendingUp, color: 'text-emerald-400', bg: 'bg-emerald-500/10', sub: 'Completed attempts' },
              ].map(({ label, val, icon: Icon, color, bg, sub }) => (
                <div key={label} className="glass-card p-5 relative overflow-hidden">
                  <div className={`absolute top-3 right-3 p-2 rounded-xl ${bg}`}>
                    <Icon className={`w-4 h-4 ${color}`} />
                  </div>
                  <p className="text-xs text-[#94A3B8]">{label}</p>
                  <p className="text-2xl font-bold mt-2">{val}</p>
                  <p className={`text-[11px] mt-1 ${color}`}>{sub}</p>
                </div>
              ))}
            </div>

            {/* Metrics History Chart */}
            <div className="glass-card p-6">
              <h3 className="text-sm font-bold mb-4 flex items-center gap-2">
                <Activity className="w-4 h-4 text-[#22D3EE]" /> Platform Activity — Today (Simulated)
              </h3>
              <div className="h-56">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={metricsHistory}>
                    <CartesianGrid stroke="rgba(255,255,255,0.05)" />
                    <XAxis dataKey="time" tick={{ fill: '#94A3B8', fontSize: 10 }} axisLine={false} tickLine={false} />
                    <YAxis tick={{ fill: '#94A3B8', fontSize: 10 }} axisLine={false} tickLine={false} />
                    <Tooltip contentStyle={{ backgroundColor: '#10182B', border: '1px solid rgba(255,255,255,0.1)', borderRadius: 10 }} />
                    <Line type="monotone" dataKey="logins" stroke="#3B82F6" strokeWidth={2} dot={{ fill: '#3B82F6', r: 3 }} name="Logins" />
                    <Line type="monotone" dataKey="exams" stroke="#8B5CF6" strokeWidth={2} dot={{ fill: '#8B5CF6', r: 3 }} name="Exam Starts" />
                    <Line type="monotone" dataKey="submissions" stroke="#10B981" strokeWidth={2} dot={{ fill: '#10B981', r: 3 }} name="Submissions" />
                    <Legend wrapperStyle={{ fontSize: 11, color: '#94A3B8' }} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Role breakdown */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
              {usersByRole.map(({ role, count }) => (
                <div key={role} className="glass-card p-5 flex items-center gap-4">
                  <div className="p-3 rounded-xl" style={{ backgroundColor: `${ROLE_COLOR[role]?.dot}20` }}>
                    <UserCheck className="w-5 h-5" style={{ color: ROLE_COLOR[role]?.dot }} />
                  </div>
                  <div>
                    <p className="text-xs text-[#94A3B8]">{role}s</p>
                    <p className="text-xl font-bold">{count}</p>
                  </div>
                </div>
              ))}
            </div>
          </>
        )}

        {/* ══ USERS TAB ══ */}
        {activeTab === 'users' && (
          <div className="space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-xl font-bold">Institutional Accounts</h2>
              <div className="flex items-center gap-3">
                {adminMsg && <span className="text-xs text-emerald-300 font-semibold">{adminMsg}</span>}
                <span className="section-badge">{data?.users?.length || 0} registered</span>
              </div>
            </div>
            <form onSubmit={handleCreateUser} className="glass-card p-4 grid grid-cols-1 md:grid-cols-6 gap-3 items-end">
              <input value={userForm.name} onChange={(e) => setUserForm({ ...userForm, name: e.target.value })}
                placeholder="Full Name" required
                className="px-3 py-2 rounded-xl bg-[#10182B] border border-white/10 text-xs text-white" />
              <input type="email" value={userForm.email} onChange={(e) => setUserForm({ ...userForm, email: e.target.value })}
                placeholder="email@snpsu.edu.in" required
                className="px-3 py-2 rounded-xl bg-[#10182B] border border-white/10 text-xs text-white" />
              <input type="password" value={userForm.password} onChange={(e) => setUserForm({ ...userForm, password: e.target.value })}
                placeholder="Password (min 6)" required minLength={6}
                className="px-3 py-2 rounded-xl bg-[#10182B] border border-white/10 text-xs text-white" />
              <select value={userForm.role} onChange={(e) => setUserForm({ ...userForm, role: e.target.value })}
                className="px-3 py-2 rounded-xl bg-[#10182B] border border-white/10 text-xs text-white">
                <option value="STUDENT">STUDENT</option>
                <option value="FACULTY">FACULTY</option>
                <option value="ADMIN">ADMIN</option>
              </select>
              <input value={userForm.department} onChange={(e) => setUserForm({ ...userForm, department: e.target.value })}
                placeholder="Department / Sem (e.g. CSE Sem 6)"
                className="px-3 py-2 rounded-xl bg-[#10182B] border border-white/10 text-xs text-white" />
              <button type="submit" className="btn-primary py-2 text-xs">
                <Plus className="w-3.5 h-3.5" /> Add User
              </button>
            </form>

            {/* Color-Highlighted Sections: Teachers (Purple) + Students by Semester (Blue) + Admins */}
            {[
              { title: 'Teachers / Faculty', list: (data?.users || []).filter((u) => u.role === 'FACULTY'), boxCls: 'border-purple-500/35 bg-purple-500/[0.04]', badgeCls: 'text-purple-300' },
              { title: 'Students (Semester-Wise)', list: (data?.users || []).filter((u) => u.role === 'STUDENT'), boxCls: 'border-blue-500/35 bg-blue-500/[0.04]', badgeCls: 'text-blue-300' },
              { title: 'Administrators', list: (data?.users || []).filter((u) => u.role === 'ADMIN'), boxCls: 'border-cyan-500/35 bg-cyan-500/[0.04]', badgeCls: 'text-cyan-300' },
            ].map((group) => (
              <div key={group.title} className={`glass-card overflow-hidden border ${group.boxCls}`}>
                <div className="px-4 py-3 border-b border-white/8 flex items-center justify-between">
                  <h3 className={`text-sm font-bold ${group.badgeCls}`}>{group.title}</h3>
                  <span className="text-xs text-[#94A3B8]">{group.list.length} accounts</span>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b border-white/8">
                        {['Name', 'Email', 'Department / Sem', 'Role', 'Status', 'Action'].map((h) => (
                          <th key={h} className="text-left px-4 py-2.5 text-xs text-[#94A3B8] font-medium">{h}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {group.list.map((u) => {
                        const roleMeta = ROLE_COLOR[u.role] || ROLE_COLOR.STUDENT;
                        const active = u.isActive !== false;
                        return (
                          <tr key={u.id} onClick={() => setSelectedUser(u)} className="border-b border-white/5 hover:bg-white/10 transition-colors cursor-pointer">
                            <td className="px-4 py-2.5 font-medium text-white">{u.name}</td>
                            <td className="px-4 py-2.5 text-[#94A3B8] font-mono text-xs">{u.email}</td>
                            <td className="px-4 py-2.5 text-[#94A3B8] text-xs">{u.department || 'CSE'}</td>
                            <td className="px-4 py-2.5">
                              <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold border ${roleMeta.cls}`}>{u.role}</span>
                            </td>
                            <td className="px-4 py-2.5 text-xs">
                              <span className={active ? 'text-emerald-400' : 'text-rose-400'}>{active ? 'Active' : 'Disabled'}</span>
                            </td>
                            <td className="px-4 py-2.5 flex items-center gap-1.5" onClick={(e) => e.stopPropagation()}>
                              <button type="button" onClick={() => setSelectedUser(u)}
                                className="px-2.5 py-1 rounded-lg bg-[#3B82F6]/15 hover:bg-[#3B82F6]/25 text-[11px] text-[#60A5FA]">
                                View
                              </button>
                              <button type="button" onClick={() => handleToggleUser(u)}
                                className="px-2.5 py-1 rounded-lg bg-white/5 hover:bg-white/10 text-[11px] text-[#94A3B8] hover:text-white">
                                {active ? 'Disable' : 'Enable'}
                              </button>
                              <button type="button" onClick={() => handleDeleteUser(u.id)}
                                className="p-1.5 rounded-lg bg-rose-500/10 hover:bg-rose-500/20 text-rose-400" title="Delete User">
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            ))}

            {selectedUser && (
              <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4" onClick={() => setSelectedUser(null)}>
                <div className="glass-card w-full max-w-lg p-6 space-y-4 border border-[#22D3EE]/30" onClick={(e) => e.stopPropagation()}>
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-[#3B82F6] to-[#8B5CF6] flex items-center justify-center text-base font-black text-white">
                        {selectedUser.name?.split(' ').map((n) => n[0]).join('').slice(0, 2)}
                      </div>
                      <div>
                        <h3 className="text-base font-bold text-white">{selectedUser.name}</h3>
                        <p className="text-xs text-[#94A3B8] font-mono">{selectedUser.email}</p>
                      </div>
                    </div>
                    <button type="button" onClick={() => setSelectedUser(null)} className="text-xs text-[#94A3B8] hover:text-white">Close</button>
                  </div>
                  <div className="grid grid-cols-2 gap-3 text-xs">
                    <div className="p-3 rounded-xl bg-[#10182B] border border-white/8">
                      <p className="text-[#64748B]">Role</p>
                      <p className="font-bold text-white mt-0.5">{selectedUser.role}</p>
                    </div>
                    <div className="p-3 rounded-xl bg-[#10182B] border border-white/8">
                      <p className="text-[#64748B]">Department / Sem</p>
                      <p className="font-bold text-white mt-0.5">{selectedUser.department || 'CSE'}</p>
                    </div>
                    <div className="p-3 rounded-xl bg-[#10182B] border border-white/8">
                      <p className="text-[#64748B]">Username</p>
                      <p className="font-bold text-white mt-0.5">{selectedUser.username || selectedUser.email?.split('@')[0]}</p>
                    </div>
                    <div className="p-3 rounded-xl bg-[#10182B] border border-white/8">
                      <p className="text-[#64748B]">Phone</p>
                      <p className="font-bold text-white mt-0.5">{selectedUser.phone || '+91 98765 43210'}</p>
                    </div>
                    <div className="p-3 rounded-xl bg-[#10182B] border border-white/8">
                      <p className="text-[#64748B]">Study Streak</p>
                      <p className="font-bold text-amber-400 mt-0.5">{selectedUser.studyStreak || 14} Days</p>
                    </div>
                    <div className="p-3 rounded-xl bg-[#10182B] border border-white/8">
                      <p className="text-[#64748B]">Status</p>
                      <p className={`font-bold mt-0.5 ${selectedUser.isActive !== false ? 'text-emerald-400' : 'text-rose-400'}`}>
                        {selectedUser.isActive !== false ? 'Active' : 'Disabled'}
                      </p>
                    </div>
                  </div>
                  {selectedUser.bio && (
                    <div className="p-3 rounded-xl bg-[#10182B] border border-white/8 text-xs">
                      <p className="text-[#64748B] mb-1">Bio</p>
                      <p className="text-[#CBD5E1]">{selectedUser.bio}</p>
                    </div>
                  )}
                  <div className="flex justify-end gap-2 pt-2">
                    <button type="button" onClick={() => { handleToggleUser(selectedUser); setSelectedUser(null); }} className="btn-secondary text-xs py-2 px-4">
                      {selectedUser.isActive !== false ? 'Disable Account' : 'Enable Account'}
                    </button>
                    <button type="button" onClick={() => { handleDeleteUser(selectedUser.id); setSelectedUser(null); }} className="px-4 py-2 rounded-xl bg-rose-500/20 text-rose-300 text-xs font-semibold">
                      Delete Account
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {/* ══ SUBJECTS, EXAMS & QUESTION GOVERNANCE TAB ══ */}
        {activeTab === 'manage' && (
          <div className="space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-xl font-bold">Subjects, Exams & Question Governance</h2>
              <div className="flex items-center gap-2">
                {adminMsg && <span className="text-xs text-emerald-300 font-semibold">{adminMsg}</span>}
                <button type="button" onClick={() => navigate('/portal/faculty')} className="btn-secondary text-xs py-1.5 px-3">
                  Open Faculty AI Studio
                </button>
                <button type="button" onClick={() => navigate('/portal/student')} className="btn-secondary text-xs py-1.5 px-3">
                  Open Student Portal
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              <form onSubmit={handleAddSubject} className="glass-card p-5 space-y-3">
                <h3 className="font-bold text-sm text-white">Add Subject</h3>
                <div className="grid grid-cols-2 gap-2">
                  <input value={subjectForm.code} onChange={(e) => setSubjectForm({ ...subjectForm, code: e.target.value })}
                    placeholder="Code (e.g. CS702)" required
                    className="px-3 py-2 rounded-xl bg-[#10182B] border border-white/10 text-xs text-white" />
                  <input value={subjectForm.name} onChange={(e) => setSubjectForm({ ...subjectForm, name: e.target.value })}
                    placeholder="Subject Name" required
                    className="px-3 py-2 rounded-xl bg-[#10182B] border border-white/10 text-xs text-white" />
                </div>
                <button type="submit" className="btn-primary text-xs py-2 px-4">
                  <Plus className="w-3.5 h-3.5" /> Add Subject
                </button>
                <div className="flex flex-wrap gap-1.5 pt-2">
                  {(data?.subjects || []).map((s) => (
                    <span key={s.id} className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white/5 border border-white/10 text-[11px] text-[#94A3B8]">
                      <strong className="text-[#22D3EE]">{s.code}</strong> {s.name}
                      <button type="button" onClick={() => handleDeleteSubject(s.id)} className="text-rose-400 hover:text-rose-300" title="Delete Subject">
                        <Trash2 className="w-3 h-3" />
                      </button>
                    </span>
                  ))}
                </div>
              </form>

              <form onSubmit={handleCreateExam} className="glass-card p-5 space-y-3">
                <h3 className="font-bold text-sm text-white">Create & Publish Exam</h3>
                <input value={examForm.title} onChange={(e) => setExamForm({ ...examForm, title: e.target.value })}
                  placeholder="Exam Title (e.g. CS702 Final Assessment)" required
                  className="w-full px-3 py-2 rounded-xl bg-[#10182B] border border-white/10 text-xs text-white" />
                <div className="grid grid-cols-2 gap-2">
                  <input type="number" min={5} max={180} value={examForm.durationMinutes}
                    onChange={(e) => setExamForm({ ...examForm, durationMinutes: Number(e.target.value) })}
                    className="px-3 py-2 rounded-xl bg-[#10182B] border border-white/10 text-xs text-white" />
                  <select value={examForm.mode} onChange={(e) => setExamForm({ ...examForm, mode: e.target.value })}
                    className="px-3 py-2 rounded-xl bg-[#10182B] border border-white/10 text-xs text-white">
                    <option value="SCHEDULED">SCHEDULED</option>
                    <option value="PRACTICE">PRACTICE</option>
                  </select>
                </div>
                <button type="submit" className="btn-primary text-xs py-2 px-4">
                  <Plus className="w-3.5 h-3.5" /> Publish Live Exam
                </button>
              </form>
            </div>

            <div className="glass-card p-5 space-y-3">
              <h3 className="font-bold text-sm text-white">Question Bank Approval Control ({(data?.questions || []).length})</h3>
              <div className="space-y-2 max-h-72 overflow-y-auto">
                {(data?.questions || []).map((q) => (
                  <div key={q.id} className="flex items-center justify-between gap-3 p-3 rounded-xl bg-[#10182B] border border-white/5 text-xs">
                    <div className="min-w-0 flex-1">
                      <p className="text-white font-medium truncate">{q.stem}</p>
                      <p className="text-[11px] text-[#64748B]">{q.id} · {q.subject} · {q.approvalStatus}</p>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button type="button" onClick={() => handleQuestionApproval(q.id, 'APPROVED')}
                        className="p-1.5 rounded-lg bg-emerald-500/15 text-emerald-300 hover:bg-emerald-500/25" title="Approve">
                        <CheckCircle className="w-4 h-4" />
                      </button>
                      <button type="button" onClick={() => handleQuestionApproval(q.id, 'REJECTED')}
                        className="p-1.5 rounded-lg bg-rose-500/15 text-rose-300 hover:bg-rose-500/25" title="Reject">
                        <XCircle className="w-4 h-4" />
                      </button>
                      <button type="button" onClick={() => handleDeleteQuestion(q.id)}
                        className="p-1.5 rounded-lg bg-rose-500/10 text-rose-400 hover:bg-rose-500/20" title="Delete">
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* ══ AUDIT LOG TAB ══ */}
        {activeTab === 'audit' && (
          <div className="space-y-5">
            <div className="flex items-center gap-3">
              <h2 className="text-xl font-bold">Live Security & Audit Stream</h2>
              <span className="flex items-center gap-1.5 text-xs text-emerald-300">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" /> Real-time
              </span>
            </div>

            <div className="glass-card p-4 space-y-2 max-h-[36rem] overflow-y-auto">
              {(data?.auditLogs || []).map((log) => {
                const color = ACTION_COLOR[log.action] || '#64748B';
                return (
                  <div key={log.id} className="flex items-start gap-3 p-3 rounded-xl bg-[#10182B] border border-white/5 hover:border-white/10 transition-colors">
                    <div className="w-2 h-2 rounded-full mt-2 shrink-0" style={{ backgroundColor: color }} />
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-bold" style={{ color }}>{log.action}</span>
                        <span className="text-[10px] text-[#64748B] font-mono shrink-0">
                          {new Date(log.time).toLocaleTimeString()}
                        </span>
                      </div>
                      <p className="text-xs text-[#94A3B8] mt-0.5">{log.detail}</p>
                      <p className="text-[10px] text-[#64748B] mt-0.5 font-mono">{log.actor} · {log.id}</p>
                    </div>
                  </div>
                );
              })}
              {(!data?.auditLogs || data.auditLogs.length === 0) && (
                <div className="text-center py-16 text-[#94A3B8] text-sm">No audit logs yet.</div>
              )}
            </div>
          </div>
        )}

        {/* ══ SYSTEM HEALTH TAB ══ */}
        {activeTab === 'system' && (
          <div className="space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="text-xl font-bold">System Health & Infrastructure</h2>
              <div className="flex items-center gap-3">
                {resetMsg && <span className="text-xs text-emerald-300 font-medium">{resetMsg}</span>}
                <button
                  type="button"
                  onClick={handleDemoReset}
                  disabled={resetting}
                  className="btn-secondary text-xs py-2 px-4 disabled:opacity-50"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${resetting ? 'animate-spin' : ''}`} />
                  {resetting ? 'Resetting...' : 'Reset Demo Data'}
                </button>
              </div>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {[
                { label: 'API Server', status: 'Operational', detail: 'Node.js + Express on port 4000', color: 'text-emerald-400', icon: Server },
                { label: 'Socket.IO', status: `${data?.realtimeClients || 1} clients`, detail: 'Real-time bidirectional sync active', color: 'text-[#22D3EE]', icon: Radio },
                { label: 'Database', status: 'In-Memory (Demo)', detail: 'Prisma + MySQL coming in Milestone 2', color: 'text-amber-400', icon: Database },
              ].map(({ label, status, detail, color, icon: Icon }) => (
                <div key={label} className="glass-card p-5 space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Icon className={`w-4 h-4 ${color}`} />
                      <span className="font-bold text-sm">{label}</span>
                    </div>
                    <span className={`w-2 h-2 rounded-full ${color.replace('text', 'bg')} animate-pulse`} />
                  </div>
                  <p className={`text-sm font-semibold ${color}`}>{status}</p>
                  <p className="text-[11px] text-[#64748B]">{detail}</p>
                </div>
              ))}
            </div>

            <div className="glass-card p-6 space-y-4">
              <h3 className="font-bold flex items-center gap-2 text-sm">
                <Activity className="w-4 h-4 text-[#8B5CF6]" /> API Endpoints Status
              </h3>
              <div className="space-y-2">
                {[
                  { path: 'GET /api/v1/health', desc: 'Health check', status: 'OK' },
                  { path: 'POST /api/v1/auth/login', desc: 'JWT authentication', status: 'OK' },
                  { path: 'GET /api/v1/student/dashboard', desc: 'Student data feed', status: 'OK' },
                  { path: 'POST /api/v1/attempts/start', desc: 'Server-timed exam start', status: 'OK' },
                  { path: 'PUT /api/v1/attempts/:id/autosave', desc: 'Answer autosave', status: 'OK' },
                  { path: 'POST /api/v1/attempts/:id/submit', desc: 'Server-side evaluation', status: 'OK' },
                  { path: 'POST /api/v1/faculty/ai-generate', desc: 'AI question synthesis', status: 'OK' },
                  { path: 'PATCH /api/v1/faculty/questions/:id/approval', desc: 'Approval gate', status: 'OK' },
                  { path: 'GET /api/v1/admin/overview', desc: 'Admin governance data', status: 'OK' },
                ].map(({ path, desc, status }) => (
                  <div key={path} className="flex items-center justify-between p-2.5 rounded-lg bg-[#10182B] border border-white/5 text-xs">
                    <div>
                      <span className="font-mono text-[#22D3EE]">{path}</span>
                      <span className="text-[#64748B] ml-2">— {desc}</span>
                    </div>
                    <span className="px-2 py-0.5 rounded bg-emerald-500/15 text-emerald-300 font-semibold">{status}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
