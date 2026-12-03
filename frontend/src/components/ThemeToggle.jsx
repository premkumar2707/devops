import React, { useEffect, useRef, useState } from 'react';
import { Sun, Moon, Palette, Check } from 'lucide-react';
import { THEMES, useTheme } from '../context/ThemeContext';

export default function ThemeToggle({ className = '' }) {
  const { theme, mode, setTheme, toggleTheme } = useTheme();
  const [open, setOpen] = useState(false);
  const ref = useRef(null);
  const isLight = mode === 'light';

  useEffect(() => {
    const handleClick = (e) => {
      if (ref.current && !ref.current.contains(e.target)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClick);
    return () => document.removeEventListener('mousedown', handleClick);
  }, []);

  return (
    <div ref={ref} className={`relative inline-flex items-center gap-1.5 ${className}`}>
      {/* Quick Dark / Light Toggle */}
      <button
        type="button"
        onClick={toggleTheme}
        aria-label={isLight ? 'Switch to Dark Mode' : 'Switch to Light Mode'}
        title={isLight ? 'Switch to Dark Mode' : 'Switch to Light Mode'}
        className={`inline-flex items-center gap-1.5 px-2.5 py-2 rounded-xl text-xs font-semibold border transition-all duration-200 hover:scale-105 active:scale-95 ${
          isLight
            ? 'bg-white/90 border-slate-300 text-slate-800 hover:border-blue-500 shadow-sm'
            : 'bg-white/5 border-white/15 text-[#F8FAFC] hover:bg-white/10 hover:border-[#22D3EE]/50'
        }`}
      >
        {isLight ? (
          <>
            <Moon className="w-3.5 h-3.5 text-indigo-600" />
            <span className="hidden sm:inline">Dark</span>
          </>
        ) : (
          <>
            <Sun className="w-3.5 h-3.5 text-amber-400" />
            <span className="hidden sm:inline">Light</span>
          </>
        )}
      </button>

      {/* Color Palette Picker */}
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-label="Choose Color Theme"
        title="Choose Color Theme"
        className={`inline-flex items-center gap-1.5 px-2.5 py-2 rounded-xl text-xs font-semibold border transition-all duration-200 hover:scale-105 active:scale-95 ${
          isLight
            ? 'bg-white/90 border-slate-300 text-slate-800 hover:border-blue-500 shadow-sm'
            : 'bg-white/5 border-white/15 text-[#F8FAFC] hover:bg-white/10 hover:border-[#22D3EE]/50'
        }`}
      >
        <Palette className="w-3.5 h-3.5" style={{ color: 'var(--accent-cyan, #22D3EE)' }} />
        <span className="hidden md:inline">Themes</span>
      </button>

      {open && (
        <div
          className={`absolute right-0 top-full mt-2 w-52 p-2 rounded-2xl border shadow-2xl z-50 backdrop-blur-xl animate-fade-in-up ${
            isLight
              ? 'bg-white/95 border-slate-200 text-slate-900'
              : 'bg-[#0B1228]/95 border-white/15 text-slate-100'
          }`}
        >
          <p className="px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider opacity-60">
            Select Theme
          </p>
          <div className="space-y-1 mt-1">
            {THEMES.map((t) => {
              const active = theme === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => {
                    setTheme(t.id);
                    setOpen(false);
                  }}
                  className={`w-full flex items-center justify-between px-2.5 py-2 rounded-xl text-xs font-medium transition-all ${
                    active
                      ? isLight
                        ? 'bg-blue-50 text-blue-700 font-semibold'
                        : 'bg-white/10 text-white font-semibold'
                      : isLight
                      ? 'hover:bg-slate-100 text-slate-700'
                      : 'hover:bg-white/5 text-slate-300'
                  }`}
                >
                  <span className="flex items-center gap-2.5">
                    <span className="flex -space-x-1">
                      {t.swatch.map((hex, i) => (
                        <span
                          key={i}
                          className="w-3.5 h-3.5 rounded-full border border-white/30 shadow-sm"
                          style={{ backgroundColor: hex }}
                        />
                      ))}
                    </span>
                    {t.name}
                  </span>
                  {active && <Check className="w-3.5 h-3.5 text-emerald-400" />}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
