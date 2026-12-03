/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx,ts,tsx}'],
  theme: {
    extend: {
      colors: {
        navy: {
          950: '#04060F',
          900: '#060A1A',
          800: '#0A1228',
          700: '#0F1A3A',
          600: '#152044',
          500: '#1E2F5A',
        },
        cosmic: {
          blue: '#3B82F6',
          violet: '#8B5CF6',
          indigo: '#6366F1',
          cyan: '#22D3EE',
          sky: '#67E8F9',
        },
      },
      fontFamily: {
        sans: ['Inter', 'Poppins', 'system-ui', 'sans-serif'],
        mono: ['JetBrains Mono', 'Fira Code', 'monospace'],
      },
      boxShadow: {
        glow: '0 0 40px -10px rgba(59,130,246,0.40)',
        'glow-cyan': '0 0 32px -8px rgba(34,211,238,0.35)',
        'glow-violet': '0 0 40px -10px rgba(139,92,246,0.40)',
        glass: '0 8px 32px rgba(0,0,0,0.5), 0 1px 0 rgba(255,255,255,0.08) inset',
        'glass-lg': '0 20px 60px rgba(0,0,0,0.6), 0 1px 0 rgba(255,255,255,0.10) inset',
      },
      backgroundImage: {
        'gradient-cosmic': 'linear-gradient(135deg, #3B82F6 0%, #8B5CF6 50%, #22D3EE 100%)',
        'gradient-dark': 'linear-gradient(180deg, #060A1A 0%, #04060F 100%)',
      },
      animation: {
        'float-slow': 'floatSlow 5s ease-in-out infinite',
        'pulse-glow': 'pulseGlow 2.5s ease-in-out infinite',
        'wave-orb': 'waveOrb 8s ease-in-out infinite',
        'gradient-shift': 'gradientShift 4s ease infinite',
        'shimmer': 'shimmer 2s linear infinite',
      },
      keyframes: {
        floatSlow: {
          '0%, 100%': { transform: 'translateY(0px) rotate(0deg)' },
          '33%': { transform: 'translateY(-8px) rotate(1deg)' },
          '66%': { transform: 'translateY(-4px) rotate(-1deg)' },
        },
        pulseGlow: {
          '0%, 100%': { boxShadow: '0 0 10px rgba(59,130,246,0.3)' },
          '50%': { boxShadow: '0 0 25px rgba(59,130,246,0.6), 0 0 50px rgba(99,102,241,0.3)' },
        },
        waveOrb: {
          '0%, 100%': { transform: 'scale(1) translateX(0)', opacity: '0.6' },
          '50%': { transform: 'scale(1.08) translateX(20px)', opacity: '0.8' },
        },
        gradientShift: {
          '0%, 100%': { backgroundPosition: '0% 50%' },
          '50%': { backgroundPosition: '100% 50%' },
        },
        shimmer: {
          '0%': { backgroundPosition: '-200% center' },
          '100%': { backgroundPosition: '200% center' },
        },
      },
    },
  },
  plugins: [],
};
