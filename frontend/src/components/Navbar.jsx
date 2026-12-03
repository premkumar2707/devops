import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { BrainCircuit, Menu, X, ArrowRight, ShieldCheck } from 'lucide-react';
import ThemeToggle from './ThemeToggle';

const navLinks = [
  { label: 'AI Engine', href: '#ai-intelligence' },
  { label: 'Exam Engine', href: '#exam-engine' },
  { label: 'Recovery Cycle', href: '#recovery-workflow' },
  { label: 'Architecture', href: '#architecture' },
  { label: 'Comparison', href: '#comparison' },
  { label: 'FAQ', href: '#faq' },
];

export default function Navbar() {
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <header className="sticky top-0 z-50 bg-[#080D1B]/80 backdrop-blur-xl border-b border-white/10">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
        <Link to="/" className="flex items-center gap-3 group">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#3B82F6] to-[#8B5CF6] flex items-center justify-center shadow-glow">
            <BrainCircuit className="w-5 h-5 text-white" />
          </div>
          <div>
            <span className="text-lg font-extrabold tracking-tight text-[#F8FAFC] group-hover:text-[#22D3EE] transition-colors">
              EXAMNEXUS <span className="text-[#22D3EE]">AI</span>
            </span>
            <p className="text-[10px] uppercase tracking-widest text-[#94A3B8] hidden sm:block">
              Assessment Intelligence Ecosystem
            </p>
          </div>
        </Link>

        <nav className="hidden lg:flex items-center gap-6">
          {navLinks.map((item) => (
            <a
              key={item.href}
              href={item.href}
              className="text-sm font-medium text-[#94A3B8] hover:text-[#F8FAFC] transition-colors"
            >
              {item.label}
            </a>
          ))}
        </nav>

        <div className="hidden lg:flex items-center gap-3">
          <ThemeToggle />
          <Link to="/login" className="btn-secondary py-2 px-4 text-xs">
            <ShieldCheck className="w-4 h-4 text-[#22D3EE]" />
            Portal Sign In
          </Link>
          <a href="#cta" className="btn-primary py-2 px-4 text-xs">
            Launch Platform
            <ArrowRight className="w-4 h-4" />
          </a>
        </div>

        <button
          type="button"
          aria-label="Toggle Menu"
          onClick={() => setMobileOpen((prev) => !prev)}
          className="lg:hidden p-2 rounded-lg text-[#94A3B8] hover:text-white hover:bg-white/5"
        >
          {mobileOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
        </button>
      </div>

      {mobileOpen && (
        <div className="lg:hidden bg-[#10182B] border-b border-white/10 px-4 py-4 space-y-3">
          {navLinks.map((item) => (
            <a
              key={item.href}
              href={item.href}
              onClick={() => setMobileOpen(false)}
              className="block text-sm font-medium text-[#94A3B8] hover:text-white py-1.5"
            >
              {item.label}
            </a>
          ))}
          <div className="pt-2 flex flex-col gap-2">
            <Link to="/login" onClick={() => setMobileOpen(false)} className="btn-secondary w-full">
              Portal Sign In
            </Link>
            <a href="#cta" onClick={() => setMobileOpen(false)} className="btn-primary w-full">
              Launch Platform
            </a>
          </div>
        </div>
      )}
    </header>
  );
}
