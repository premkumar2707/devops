import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Lock, Mail, AlertCircle, Sparkles, Eye, EyeOff, GraduationCap, Brain, Users, Shield } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

const loginSchema = z.object({
  email: z.string().email('Enter a valid SNPSU institutional email'),
  password: z.string().min(8, 'Password must be at least 8 characters'),
});

const DEMO_CREDS = [
  {
    role: 'STUDENT',
    label: 'Student Demo',
    name: 'Aarav Sharma',
    email: 'student@snpsu.edu.in',
    pass: 'Student@2026',
    path: '/portal/student',
    icon: GraduationCap,
    color: 'from-blue-600/30 to-indigo-600/20',
    border: 'border-blue-500/30 hover:border-blue-400/60',
    iconColor: 'text-blue-400',
    badge: 'bg-blue-500/20 text-blue-300',
  },
  {
    role: 'FACULTY',
    label: 'Faculty Demo',
    name: 'Dr. Preetham R.',
    email: 'faculty@snpsu.edu.in',
    pass: 'Faculty@2026',
    path: '/portal/faculty',
    icon: Brain,
    color: 'from-purple-600/30 to-violet-600/20',
    border: 'border-purple-500/30 hover:border-purple-400/60',
    iconColor: 'text-purple-400',
    badge: 'bg-purple-500/20 text-purple-300',
  },
  {
    role: 'ADMIN',
    label: 'Admin Demo',
    name: 'Purushotham K.',
    email: 'admin@snpsu.edu.in',
    pass: 'Admin@2026',
    path: '/portal/admin',
    icon: Shield,
    color: 'from-emerald-600/30 to-teal-600/20',
    border: 'border-emerald-500/30 hover:border-emerald-400/60',
    iconColor: 'text-emerald-400',
    badge: 'bg-emerald-500/20 text-emerald-300',
  },
];

function AiRobotMascot({ className = 'w-16 h-16' }) {
  return (
    <svg viewBox="0 0 100 100" className={`${className} animate-float-slow`}
      style={{ filter: 'drop-shadow(0 0 20px rgba(34,211,238,0.5))' }} fill="none">
      <defs>
        <linearGradient id="lbodyG" x1="20" y1="15" x2="80" y2="85" gradientUnits="userSpaceOnUse">
          <stop stopColor="#C7D9FF" /><stop offset="0.5" stopColor="#A5B4FC" /><stop offset="1" stopColor="#818CF8" />
        </linearGradient>
        <linearGradient id="lvisorG" x1="28" y1="30" x2="72" y2="52" gradientUnits="userSpaceOnUse">
          <stop stopColor="#020617" /><stop offset="1" stopColor="#0F172A" />
        </linearGradient>
      </defs>
      <line x1="50" y1="10" x2="50" y2="22" stroke="#67E8F9" strokeWidth="2.5" strokeLinecap="round"/>
      <circle cx="50" cy="8" r="4" fill="#22D3EE"/>
      <circle cx="50" cy="8" r="7" fill="rgba(34,211,238,0.20)"/>
      <rect x="22" y="22" width="56" height="40" rx="16" fill="url(#lbodyG)"/>
      <rect x="30" y="30" width="40" height="22" rx="10" fill="url(#lvisorG)"/>
      <circle cx="41" cy="41" r="4.5" fill="#22D3EE"/>
      <circle cx="59" cy="41" r="4.5" fill="#22D3EE"/>
      <circle cx="41" cy="41" r="6.5" fill="rgba(34,211,238,0.18)"/>
      <circle cx="59" cy="41" r="6.5" fill="rgba(34,211,238,0.18)"/>
      <circle cx="43" cy="39" r="1.5" fill="white" opacity="0.8"/>
      <circle cx="61" cy="39" r="1.5" fill="white" opacity="0.8"/>
      <path d="M42 48.5C45 51 55 51 58 48.5" stroke="#22D3EE" strokeWidth="2.2" strokeLinecap="round"/>
      <rect x="30" y="64" width="40" height="24" rx="11" fill="url(#lbodyG)"/>
      <circle cx="50" cy="76" r="5" fill="#3B82F6"/>
      <circle cx="50" cy="76" r="8" fill="rgba(59,130,246,0.22)"/>
      <rect x="13" y="34" width="8" height="16" rx="4" fill="#93C5FD"/>
      <rect x="79" y="34" width="8" height="16" rx="4" fill="#93C5FD"/>
    </svg>
  );
}

export default function LoginPage() {
  const navigate = useNavigate();
  const { login } = useAuth();
  const [authError, setAuthError] = useState(null);
  const [demoLoading, setDemoLoading] = useState(null);
  const [showPassword, setShowPassword] = useState(false);

  const { register, handleSubmit, setValue, formState: { errors, isSubmitting } } = useForm({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: '', password: '' },
  });

  const routeForRole = (role) => {
    if (role === 'FACULTY') return '/portal/faculty';
    if (role === 'ADMIN') return '/portal/admin';
    return '/portal/student';
  };

  const onSubmit = async ({ email, password }) => {
    setAuthError(null);
    try {
      const user = await login(email, password);
      navigate(routeForRole(user.role));
    } catch (err) {
      setAuthError(err?.response?.data?.message || 'Invalid credentials. Try a demo account below.');
    }
  };

  const demoLogin = async (cred) => {
    setDemoLoading(cred.role);
    setAuthError(null);
    try {
      await login(cred.email, cred.pass);
      navigate(cred.path);
    } catch (err) {
      setAuthError(err?.response?.data?.message || 'Demo login failed. Ensure the backend is running on port 4000.');
    } finally {
      setDemoLoading(null);
    }
  };

  return (
    <div className="min-h-screen cosmic-bg flex items-center justify-center p-4 relative overflow-hidden">
      {/* Ambient orbs */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden z-0">
        <div className="absolute -top-32 left-1/4 w-96 h-96 rounded-full"
          style={{ background: 'radial-gradient(circle, rgba(37,99,235,0.25) 0%, transparent 70%)' }} />
        <div className="absolute bottom-0 right-1/4 w-80 h-80 rounded-full"
          style={{ background: 'radial-gradient(circle, rgba(109,40,217,0.20) 0%, transparent 70%)' }} />
        <div className="absolute top-1/2 left-0 w-72 h-72 rounded-full"
          style={{ background: 'radial-gradient(circle, rgba(14,165,233,0.14) 0%, transparent 70%)' }} />
      </div>

      <div className="w-full max-w-sm relative z-10">
        {/* Header */}
        <div className="text-center mb-8">
          {/* Logo */}
          <div className="flex justify-center mb-4">
            <div className="relative">
              <div className="w-16 h-16 rounded-2xl flex items-center justify-center shadow-2xl"
                style={{ background: 'linear-gradient(135deg, #3B82F6, #6366F1, #22D3EE)', boxShadow: '0 12px 40px rgba(59,130,246,0.50)' }}>
                <span className="font-black text-white text-2xl">A</span>
              </div>
              <AiRobotMascot className="w-10 h-10 absolute -right-4 -bottom-2" />
            </div>
          </div>
          <h1 className="text-2xl font-black text-white mb-1">EXAMNEXUS AI</h1>
          <p className="text-sm text-[#64748B]">Smarter Learning. Brighter Future.</p>
        </div>

        {/* Login Card */}
        <div className="liquid-glass p-6 rounded-2xl mb-5">
          <h2 className="text-base font-bold text-white mb-5 text-center">Sign In to Your Portal</h2>

          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            {/* Email */}
            <div>
              <label className="block text-xs font-semibold text-[#94A3B8] mb-1.5">Institutional Email</label>
              <div className="relative">
                <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#475569]" />
                <input {...register('email')} type="email" placeholder="you@snpsu.edu.in"
                  className="w-full pl-9 pr-4 py-3 rounded-xl text-sm bg-[#0A1228]/70 border border-white/8 text-white placeholder-[#334155] focus:outline-none focus:border-[#3B82F6]/50 transition-colors" />
              </div>
              {errors.email && <p className="text-rose-400 text-xs mt-1 flex items-center gap-1"><AlertCircle className="w-3 h-3" />{errors.email.message}</p>}
            </div>

            {/* Password */}
            <div>
              <label className="block text-xs font-semibold text-[#94A3B8] mb-1.5">Password</label>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#475569]" />
                <input {...register('password')} type={showPassword ? 'text' : 'password'} placeholder="Min 8 characters"
                  className="w-full pl-9 pr-10 py-3 rounded-xl text-sm bg-[#0A1228]/70 border border-white/8 text-white placeholder-[#334155] focus:outline-none focus:border-[#3B82F6]/50 transition-colors" />
                <button type="button" onClick={() => setShowPassword(v => !v)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-[#475569] hover:text-[#94A3B8] transition-colors">
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
              {errors.password && <p className="text-rose-400 text-xs mt-1 flex items-center gap-1"><AlertCircle className="w-3 h-3" />{errors.password.message}</p>}
            </div>

            {authError && (
              <div className="flex items-start gap-2 p-3 rounded-xl bg-rose-500/10 border border-rose-500/25">
                <AlertCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
                <p className="text-xs text-rose-300">{authError}</p>
              </div>
            )}

            <button type="submit" disabled={isSubmitting} className="btn-primary w-full py-3 text-sm disabled:opacity-50">
              {isSubmitting ? (
                <span className="flex items-center gap-2">
                  <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  Signing In...
                </span>
              ) : (
                <span className="flex items-center gap-2">
                  <Lock className="w-4 h-4" /> Sign In Securely
                </span>
              )}
            </button>
          </form>
        </div>

        {/* Demo Accounts */}
        <div className="mb-4">
          <div className="flex items-center gap-3 mb-3">
            <div className="flex-1 h-px bg-white/8" />
            <span className="text-[11px] text-[#334155] font-medium flex items-center gap-1.5">
              <Sparkles className="w-3 h-3 text-[#475569]" /> DEMO ACCOUNTS
            </span>
            <div className="flex-1 h-px bg-white/8" />
          </div>
          <div className="space-y-2">
            {DEMO_CREDS.map((cred) => {
              const Icon = cred.icon;
              const isLoading = demoLoading === cred.role;
              return (
                <button key={cred.role} type="button" onClick={() => demoLogin(cred)}
                  disabled={!!demoLoading}
                  className={`w-full flex items-center gap-3 p-3.5 rounded-xl text-left transition-all border ${cred.border} disabled:opacity-60`}
                  style={{ background: `linear-gradient(135deg, ${cred.color.replace('from-', '').replace('/30', '').split(' ')[0]}20, ${cred.color.split(' ')[1]?.replace('/20', '') || 'transparent'}15)` }}>
                  <div className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 bg-gradient-to-br ${cred.color}`}>
                    {isLoading
                      ? <span className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                      : <Icon className={`w-4 h-4 ${cred.iconColor}`} />}
                  </div>
                  <div className="flex-1">
                    <p className="text-xs font-bold text-white">{cred.label}</p>
                    <p className="text-[10px] text-[#475569]">{cred.name} · {cred.email}</p>
                  </div>
                  <span className={`text-[9px] font-bold px-2 py-0.5 rounded-full ${cred.badge}`}>
                    {isLoading ? 'Loading...' : '1-Click'}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Back to home */}
        <div className="text-center">
          <Link to="/" className="text-[11px] text-[#334155] hover:text-[#64748B] transition-colors">
            ← Back to EXAMNEXUS AI Home
          </Link>
        </div>
      </div>
    </div>
  );
}
