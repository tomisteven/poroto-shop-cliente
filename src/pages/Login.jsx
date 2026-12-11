import React, { useState, useContext } from 'react';
import { AuthContext } from '../context/AuthContext';
import { Store, Mail, Lock, Eye, EyeOff, PawPrint, ShoppingCart, BarChart3 } from 'lucide-react';
import { Navigate } from 'react-router-dom';

const Login = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);

  const { login, user } = useContext(AuthContext);

  if (user) {
    return <Navigate to="/dashboard" replace />;
  }

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    await login(email, password);
    setLoading(false);
  };

  return (
    <div className="min-h-screen bg-background flex items-stretch p-0 md:p-6 lg:p-8">
      <div className="w-full max-w-6xl mx-auto grid md:grid-cols-2 gap-6 items-stretch">

        {/* Panel de marca */}
        <div className="hidden md:flex relative overflow-hidden rounded-3xl border border-line bg-gradient-to-br from-[#1b1512] via-surface to-[#0d0b0a] p-10 flex-col justify-between">
          <div className="absolute -top-24 -right-20 w-72 h-72 rounded-full bg-primary/20 blur-[110px] pointer-events-none" />
          <div className="absolute -bottom-28 -left-16 w-72 h-72 rounded-full bg-primary/10 blur-[120px] pointer-events-none" />

          <div className="relative">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-primary to-primaryDark flex items-center justify-center shadow-glow">
                <PawPrint size={24} className="text-white" />
              </div>
              <div>
                <p className="font-display font-extrabold text-xl text-textLight tracking-tight">POROTO PETSHOP</p>
                <p className="text-xs text-textMuted">Sistema de gestión</p>
              </div>
            </div>

            <h1 className="font-display font-extrabold text-4xl lg:text-5xl leading-[1.05] text-textLight mt-14 tracking-tight">
              Todo tu negocio,<br />
              <span className="text-gradient">en un solo lugar.</span>
            </h1>
            <p className="text-sm text-textMuted mt-4 max-w-sm leading-relaxed">
              Punto de venta, stock, ventas, clientes y reportes en tiempo real. Diseñado para trabajar rápido y sin vueltas.
            </p>
          </div>

          <div className="relative space-y-3">
            {[
              { icon: ShoppingCart, text: 'Punto de venta ágil con lector y venta suelta' },
              { icon: BarChart3, text: 'Reportes, ganancias y estadísticas del día' },
              { icon: Store, text: 'Catálogo online y pedidos desde el celular' },
            ].map(({ icon: Icon, text }, i) => (
              <div key={i} className="flex items-center gap-3 text-sm text-textMuted">
                <div className="w-8 h-8 rounded-lg bg-white/[0.05] border border-white/[0.06] flex items-center justify-center shrink-0">
                  <Icon size={15} className="text-primarySoft" />
                </div>
                {text}
              </div>
            ))}
          </div>
        </div>

        {/* Panel de login */}
        <div className="flex items-center justify-center md:justify-end p-4 sm:p-6">
          <div className="w-full max-w-md bg-surface border border-line rounded-3xl shadow-card p-6 sm:p-9 animate-fade-in">
            <div className="flex flex-col items-center mb-8 md:hidden">
              <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-primary to-primaryDark flex items-center justify-center shadow-glow mb-4">
                <PawPrint size={26} className="text-white" />
              </div>
            </div>
            <div className="hidden md:flex flex-col items-center mb-8">
              <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-primary to-primaryDark flex items-center justify-center shadow-glow mb-4">
                <PawPrint size={26} className="text-white" />
              </div>
            </div>

            <div className="text-center mb-8">
              <h2 className="font-display font-bold text-2xl text-textLight">Bienvenido de nuevo</h2>
              <p className="text-sm text-textMuted mt-1">Ingresá tus credenciales para continuar</p>
            </div>

            <form onSubmit={handleSubmit} className="space-y-5">
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wide text-textMuted mb-2">Correo electrónico</label>
                <div className="relative">
                  <Mail size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-stone-500 pointer-events-none" />
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full bg-background border border-line rounded-xl pl-10 pr-4 py-3 text-sm text-textLight placeholder:text-stone-500 focus:outline-none focus:ring-2 focus:ring-primary/25 focus:border-primary/60 transition-all"
                    placeholder="admin@kiosco.com"
                    autoComplete="email"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wide text-textMuted mb-2">Contraseña</label>
                <div className="relative">
                  <Lock size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-stone-500 pointer-events-none" />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full bg-background border border-line rounded-xl pl-10 pr-11 py-3 text-sm text-textLight placeholder:text-stone-500 focus:outline-none focus:ring-2 focus:ring-primary/25 focus:border-primary/60 transition-all"
                    placeholder="••••••••"
                    autoComplete="current-password"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-stone-500 hover:text-textLight transition-colors"
                    title={showPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'}
                  >
                    {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full bg-gradient-to-b from-primary to-primaryDark hover:brightness-110 text-white font-bold py-3 px-4 rounded-xl transition-all shadow-glow focus:outline-none focus:ring-2 focus:ring-primary/40 disabled:opacity-50 flex justify-center items-center mt-2"
              >
                {loading ? (
                  <div className="w-5 h-5 border-2 border-white/40 border-t-white rounded-full animate-spin"></div>
                ) : (
                  'Ingresar al sistema'
                )}
              </button>
            </form>

            <p className="text-center text-[11px] text-stone-500 mt-8">
              Poroto Petshop · Acceso privado
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Login;
