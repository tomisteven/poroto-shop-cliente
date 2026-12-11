/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        background: '#0a0908',    // negro cálido profundo
        surface: '#12100e',       // tarjetas y sidebar
        elevated: '#191614',      // superficie elevada (inputs, chips)
        line: '#2a2521',          // bordes suaves
        primary: '#f97316',       // naranja acento principal
        primaryDark: '#ea580c',   // naranja oscuro
        primarySoft: '#fdba74',   // naranja claro
        textLight: '#f6f1e7',     // beige claro (texto principal)
        textMuted: '#a89e8d',     // beige apagado (texto secundario)
        beige: '#e9dcbf',         // beige acento
        success: '#10b981',       // bg-emerald-500
        danger: '#ef4444',        // bg-red-500
        warning: '#f59e0b',       // bg-amber-500
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'Segoe UI', 'sans-serif'],
        display: ['"Plus Jakarta Sans"', 'Inter', 'system-ui', 'sans-serif'],
      },
      fontSize: {
        xs: ['0.6875rem', { lineHeight: '1rem' }],      // 11px
        sm: ['0.8125rem', { lineHeight: '1.125rem' }],  // 13px
        base: ['0.875rem', { lineHeight: '1.25rem' }],  // 14px
        lg: ['0.9375rem', { lineHeight: '1.375rem' }],  // 15px
        xl: ['1.0625rem', { lineHeight: '1.5rem' }],    // 17px
        '2xl': ['1.25rem', { lineHeight: '1.75rem' }],  // 20px
        '3xl': ['1.5rem', { lineHeight: '1.875rem' }],  // 24px
        '4xl': ['1.875rem', { lineHeight: '2.125rem' }],// 30px
        '5xl': ['2.25rem', { lineHeight: '1.1' }],      // 36px
      },
      boxShadow: {
        card: '0 1px 0 rgba(255,255,255,0.03) inset, 0 18px 40px -24px rgba(0,0,0,0.85)',
        soft: '0 1px 2px rgba(0,0,0,0.4), 0 10px 30px -18px rgba(0,0,0,0.8)',
        glow: '0 0 0 1px rgba(249,115,22,0.25), 0 12px 40px -12px rgba(249,115,22,0.45)',
        inset: 'inset 0 1px 0 0 rgba(255,255,255,0.04)',
      },
      borderRadius: {
        xl: '0.9rem',
        '2xl': '1.25rem',
        '3xl': '1.75rem',
      },
      keyframes: {
        'fade-in': {
          from: { opacity: 0, transform: 'translateY(4px)' },
          to: { opacity: 1, transform: 'translateY(0)' },
        },
        'pop-in': {
          '0%': { opacity: 0, transform: 'scale(0.96)' },
          '100%': { opacity: 1, transform: 'scale(1)' },
        },
      },
      animation: {
        'fade-in': 'fade-in 0.25s ease-out',
        'pop-in': 'pop-in 0.18s ease-out',
      },
    },
  },
  plugins: [],
}
