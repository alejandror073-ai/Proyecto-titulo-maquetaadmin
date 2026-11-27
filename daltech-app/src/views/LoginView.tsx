import React, { useState, useEffect, useCallback } from 'react';
import { Shield, Eye, EyeOff, AlertTriangle, Lock, Mail, Clock, ChevronRight, Sun, Moon } from 'lucide-react';
import { attemptLogin, checkIsBlocked } from '../services/securityService';
import { useApp } from '../context/AppContext';
import type { LoginAttempt } from '../types/security';

interface LoginViewProps {
  onLoginSuccess: (email: string, attempt: LoginAttempt) => void;
}

export const LoginView: React.FC<LoginViewProps> = ({ onLoginSuccess }) => {
  const { theme, toggleTheme } = useApp();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [blocked, setBlocked] = useState(false);
  const [remainingSecs, setRemainingSecs] = useState(0);
  const [shake, setShake] = useState(false);
  const [successAttempt, setSuccessAttempt] = useState<LoginAttempt | null>(null);

  useEffect(() => {
    const { blocked: b, remainingMs } = checkIsBlocked();
    if (b) {
      setBlocked(true);
      setRemainingSecs(Math.ceil(remainingMs / 1000));
    }
  }, []);

  useEffect(() => {
    if (!blocked || remainingSecs <= 0) return;
    const interval = setInterval(() => {
      setRemainingSecs(s => {
        if (s <= 1) {
          setBlocked(false);
          setError('');
          clearInterval(interval);
          return 0;
        }
        return s - 1;
      });
    }, 1000);
    return () => clearInterval(interval);
  }, [blocked, remainingSecs]);

  const handleSubmit = useCallback(async (e: React.FormEvent) => {
    e.preventDefault();
    if (loading || blocked) return;
    if (!email.trim() || !password) {
      setError('Ingresa tu correo y contraseña.');
      return;
    }

    setLoading(true);
    setError('');

    try {
      const result = await attemptLogin(email, password);

      if (result.foreignBlocked) {
        setError(`Acceso denegado: tu conexión proviene del exterior (${result.attempt.country}) y fue bloqueada automáticamente.`);
        return;
      }

      if (result.blocked) {
        setBlocked(true);
        setRemainingSecs(Math.ceil((result.remainingMs || 900000) / 1000));
        setError(`Acceso bloqueado por ${Math.ceil((result.remainingMs || 900000) / 60000)} min por múltiples intentos fallidos.`);
        return;
      }

      if (result.success) {
        setSuccessAttempt(result.attempt);
        setTimeout(() => {
          onLoginSuccess(email, result.attempt);
        }, 900);
      } else {
        setShake(true);
        setTimeout(() => setShake(false), 600);
        const { blocked: nowBlocked, remainingMs } = checkIsBlocked();
        if (nowBlocked) {
          setBlocked(true);
          setRemainingSecs(Math.ceil(remainingMs / 1000));
          setError(`Demasiados intentos. Acceso bloqueado por ${Math.ceil(remainingMs / 60000)} minutos.`);
        } else {
          setError('Correo o contraseña incorrectos.');
        }
      }
    } catch {
      setError('Error de conexión. Intenta nuevamente.');
    } finally {
      setLoading(false);
    }
  }, [email, password, loading, blocked, onLoginSuccess]);

  const fmtTime = (secs: number) => {
    const m = Math.floor(secs / 60);
    const s = secs % 60;
    return `${m}:${s.toString().padStart(2, '0')}`;
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 flex flex-col items-center justify-center px-4 relative transition-colors">

      {/* Toggle Tema Claro / Oscuro */}
      <button
        onClick={toggleTheme}
        title="Cambiar entre modo claro y oscuro"
        className="absolute top-5 right-5 flex items-center space-x-1.5 px-3 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs font-medium text-slate-700 dark:text-slate-300 shadow-sm cursor-pointer"
      >
        {theme === 'dark' ? <Sun className="w-3.5 h-3.5 text-amber-400" /> : <Moon className="w-3.5 h-3.5 text-slate-600" />}
        <span>{theme === 'dark' ? 'Modo Blanco' : 'Modo Oscuro'}</span>
      </button>

      {/* Logo / Brand */}
      <div className="mb-8 text-center">
        <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-cyan-50 dark:bg-cyan-500/10 border border-cyan-200 dark:border-cyan-500/20 mb-4">
          <Shield className="w-7 h-7 text-cyan-600 dark:text-cyan-400" />
        </div>
        <h1 className="text-2xl font-bold text-slate-900 dark:text-white tracking-tight">D.A.L. Tech</h1>
        <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
          Hub de Servidores, Organizaciones y Seguridad
        </p>
      </div>

      {/* Card principal */}
      <div
        className={`w-full max-w-sm bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-8 shadow-sm transition-transform duration-150 ${shake ? 'animate-pulse' : ''}`}
      >
        <div className="mb-6">
          <h2 className="text-lg font-semibold text-slate-900 dark:text-white">Iniciar sesión</h2>
          <p className="text-xs text-slate-500 mt-0.5">Acceso protegido con bloqueo de IPs del exterior</p>
        </div>

        {successAttempt && (
          <div className="mb-4 p-3 bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800/50 rounded-xl flex items-start space-x-2.5">
            <div className="w-2 h-2 rounded-full bg-emerald-500 mt-1 shrink-0" />
            <div className="text-xs text-emerald-800 dark:text-emerald-300">
              <span className="font-medium">Acceso autorizado</span>
              <p className="text-emerald-700/80 dark:text-emerald-400/70 mt-0.5">
                {successAttempt.city}, {successAttempt.country}
              </p>
            </div>
          </div>
        )}

        {error && !successAttempt && (
          <div className="mb-4 p-3 bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-800/40 rounded-xl flex items-start space-x-2.5">
            <AlertTriangle className="w-4 h-4 text-red-600 dark:text-red-400 shrink-0 mt-0.5" />
            <p className="text-xs text-red-700 dark:text-red-300">{error}</p>
          </div>
        )}

        {blocked && remainingSecs > 0 && (
          <div className="mb-4 p-3 bg-red-50 dark:bg-red-950/60 border border-red-200 dark:border-red-700/50 rounded-xl flex items-center justify-between">
            <div className="flex items-center space-x-2">
              <Lock className="w-4 h-4 text-red-600 dark:text-red-400" />
              <span className="text-xs text-red-700 dark:text-red-300 font-medium">Acceso bloqueado</span>
            </div>
            <div className="flex items-center space-x-1.5 bg-red-100 dark:bg-red-900/60 px-2.5 py-1 rounded-lg">
              <Clock className="w-3.5 h-3.5 text-red-600 dark:text-red-400" />
              <span className="text-sm font-mono text-red-700 dark:text-red-300 font-bold">{fmtTime(remainingSecs)}</span>
            </div>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1.5">Correo</label>
            <div className="relative">
              <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
              <input
                type="email"
                value={email}
                onChange={e => setEmail(e.target.value)}
                disabled={blocked || !!successAttempt}
                placeholder="diego@daltech.cl"
                className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl pl-9 pr-4 py-2.5 text-sm text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:border-cyan-500 transition disabled:opacity-50"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1.5">Contraseña</label>
            <div className="relative">
              <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
              <input
                type={showPass ? 'text' : 'password'}
                value={password}
                onChange={e => setPassword(e.target.value)}
                disabled={blocked || !!successAttempt}
                placeholder="••••••••"
                className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl pl-9 pr-10 py-2.5 text-sm text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:border-cyan-500 transition disabled:opacity-50"
              />
              <button
                type="button"
                onClick={() => setShowPass(s => !s)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-300"
                tabIndex={-1}
              >
                {showPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={blocked || loading || !!successAttempt}
            className="w-full flex items-center justify-center space-x-2 bg-cyan-600 hover:bg-cyan-500 text-white font-semibold py-2.5 rounded-xl text-sm transition disabled:opacity-40 cursor-pointer"
          >
            {loading ? (
              <span>Verificando...</span>
            ) : successAttempt ? (
              <span>Ingresando...</span>
            ) : (
              <span className="flex items-center space-x-2">
                <span>Ingresar</span>
                <ChevronRight className="w-4 h-4" />
              </span>
            )}
          </button>
        </form>

        <details className="mt-5">
          <summary className="text-xs text-slate-400 cursor-pointer hover:text-slate-600 dark:hover:text-slate-300 select-none">
            Credenciales de los 3 operadores
          </summary>
          <div className="mt-2 p-2.5 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl space-y-1">
            {[
              { email: 'diego@daltech.cl', pass: 'Diego2026!', role: 'Operador 1 · Diego Flores' },
              { email: 'alejandro@daltech.cl', pass: 'Alejandro2026!', role: 'Operador 2 · Alejandro Román' },
              { email: 'leandro@daltech.cl', pass: 'Leandro2026!', role: 'Operador 3 · Leandro Riquelme' },
            ].map(cred => (
              <button
                key={cred.email}
                type="button"
                onClick={() => { setEmail(cred.email); setPassword(cred.pass); }}
                className="w-full text-left px-2.5 py-1.5 rounded-lg hover:bg-slate-200/60 dark:hover:bg-slate-800 transition cursor-pointer"
              >
                <span className="text-[11px] text-cyan-600 dark:text-cyan-400 font-mono">{cred.email}</span>
                <span className="text-[10px] text-slate-500 ml-2">· {cred.role}</span>
              </button>
            ))}
          </div>
        </details>
      </div>

      <p className="mt-6 text-xs text-slate-400 dark:text-slate-600">
        D.A.L. Tech © 2026 · Monitoreo de conexiones y seguridad
      </p>
    </div>
  );
};
