import React, { createContext, useContext, useEffect, useState } from 'react';

export const THEMES = [
  {
    id: 'cosmic',
    name: 'Cosmic Cyber',
    mode: 'dark',
    swatch: ['#060B1A', '#3B82F6', '#22D3EE'],
  },
  {
    id: 'light',
    name: 'Daylight Sky',
    mode: 'light',
    swatch: ['#F1F5F9', '#2563EB', '#0EA5E9'],
  },
  {
    id: 'emerald',
    name: 'Emerald Matrix',
    mode: 'dark',
    swatch: ['#03120E', '#10B981', '#34D399'],
  },
  {
    id: 'amethyst',
    name: 'Royal Amethyst',
    mode: 'dark',
    swatch: ['#0D061A', '#8B5CF6', '#EC4899'],
  },
  {
    id: 'sunset',
    name: 'Solar Amber',
    mode: 'dark',
    swatch: ['#140B06', '#F59E0B', '#FB7185'],
  },
];

const ThemeContext = createContext({
  theme: 'cosmic',
  mode: 'dark',
  setTheme: () => {},
  toggleTheme: () => {},
});

export function ThemeProvider({ children }) {
  const [theme, setThemeState] = useState(() => {
    try {
      const saved = localStorage.getItem('examnexus_theme');
      if (saved && THEMES.some((t) => t.id === saved)) return saved;
      return 'cosmic';
    } catch {
      return 'cosmic';
    }
  });

  const activeThemeObj = THEMES.find((t) => t.id === theme) || THEMES[0];

  useEffect(() => {
    const root = document.documentElement;
    root.setAttribute('data-theme', theme);
    root.setAttribute('data-mode', activeThemeObj.mode);
    if (activeThemeObj.mode === 'light') {
      root.classList.add('light');
      root.classList.remove('dark');
    } else {
      root.classList.add('dark');
      root.classList.remove('light');
    }
    try {
      localStorage.setItem('examnexus_theme', theme);
    } catch {
      // ignore storage errors
    }
  }, [theme, activeThemeObj.mode]);

  const setTheme = (id) => {
    if (THEMES.some((t) => t.id === id)) {
      setThemeState(id);
    }
  };

  const toggleTheme = () => {
    setThemeState((prev) => (prev === 'light' ? 'cosmic' : 'light'));
  };

  return (
    <ThemeContext.Provider
      value={{
        theme,
        mode: activeThemeObj.mode,
        setTheme,
        toggleTheme,
      }}
    >
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  return useContext(ThemeContext);
}
