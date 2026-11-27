import React from 'react';
import { useApp } from '../context/AppContext';
import {
  Building2,
  Shield,
  LogOut,
  Sun,
  Moon
} from 'lucide-react';

export const Navbar: React.FC = () => {
  const {
    theme,
    toggleTheme,
    currentTenant,
    tenants,
    setCurrentTenant,
    logout
  } = useApp();

  return (
    <header className="sticky top-0 z-50 bg-white/95 dark:bg-slate-950/90 backdrop-blur border-b border-slate-200 dark:border-slate-800/80 transition-colors">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-14 gap-3">

          {/* Logo */}
          <div className="flex items-center space-x-3 shrink-0">
            <div className="w-8 h-8 rounded-xl bg-cyan-50 dark:bg-slate-900 border border-cyan-200 dark:border-slate-800 flex items-center justify-center">
              <Shield className="w-4 h-4 text-cyan-600 dark:text-cyan-400" />
            </div>
            <div className="flex items-baseline space-x-2">
              <span className="font-bold text-sm text-slate-900 dark:text-white tracking-tight">
                D.A.L. Tech
              </span>
              <span className="hidden sm:inline text-xs text-slate-500">
                {currentTenant ? `/ ${currentTenant.nombre_empresa}` : '/ Sin clientes conectados'}
              </span>
            </div>
          </div>

          {/* Controles derechos */}
          <div className="flex items-center space-x-2">

            {/* Selector de Cliente solo si existen organizaciones */}
            {tenants.length > 0 && currentTenant && (
              <div className="hidden md:flex items-center bg-slate-50 dark:bg-slate-900 px-2.5 py-1.5 rounded-xl border border-slate-200 dark:border-slate-800 space-x-1.5">
                <Building2 className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                <select
                  aria-label="Seleccionar Organización"
                  value={currentTenant.id_tenant}
                  onChange={(e) => {
                    const selected = tenants.find(t => t.id_tenant === Number(e.target.value));
                    if (selected) setCurrentTenant(selected);
                  }}
                  className="bg-transparent text-xs text-slate-700 dark:text-slate-200 font-medium focus:outline-none cursor-pointer max-w-[180px] truncate"
                >
                  {tenants.map(t => (
                    <option key={t.id_tenant} value={t.id_tenant} className="bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-200">
                      {t.nombre_empresa}
                    </option>
                  ))}
                </select>
              </div>
            )}

            {/* Toggle Modo Claro / Oscuro */}
            <button
              onClick={toggleTheme}
              title="Cambiar entre modo blanco y modo oscuro"
              className="flex items-center space-x-1.5 px-2.5 py-1.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:border-slate-700 transition cursor-pointer"
            >
              {theme === 'dark' ? (
                <>
                  <Sun className="w-3.5 h-3.5 text-amber-400" />
                  <span className="hidden sm:inline">Blanco</span>
                </>
              ) : (
                <>
                  <Moon className="w-3.5 h-3.5 text-slate-600" />
                  <span className="hidden sm:inline">Oscuro</span>
                </>
              )}
            </button>

            {/* Cerrar sesión */}
            <button
              onClick={logout}
              className="flex items-center space-x-1.5 px-2.5 py-1.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs text-slate-600 dark:text-slate-400 hover:text-red-600 dark:hover:text-red-400 transition cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Salir</span>
            </button>

          </div>
        </div>
      </div>
    </header>
  );
};
