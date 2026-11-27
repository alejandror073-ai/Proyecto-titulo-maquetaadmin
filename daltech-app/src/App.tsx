import React, { useState, useEffect } from 'react';
import { useApp } from './context/AppContext';
import { Navbar } from './components/Navbar';
import { LoginView } from './views/LoginView';
import { RedGlobalView } from './views/RedGlobalView';
import { EstadisticasView } from './views/EstadisticasView';
import { SecurityLogView } from './views/SecurityLogView';
import {
  Network,
  BarChart3,
  Shield,
  HelpCircle,
  MapPin,
  X,
  Lock,
  Globe,
  FileSpreadsheet
} from 'lucide-react';

type ViewTab = 'SEGURIDAD' | 'RED_GLOBAL' | 'ESTADISTICAS' | 'INFO';

export const App: React.FC = () => {
  const {
    isAuthenticated,
    loginSuccess,
    lastLoginAttempt,
    clearLoginToast,
  } = useApp();

  const [activeView, setActiveView] = useState<ViewTab>('SEGURIDAD');

  useEffect(() => {
    if (!lastLoginAttempt) return;
    const timer = setTimeout(() => clearLoginToast(), 6000);
    return () => clearTimeout(timer);
  }, [lastLoginAttempt, clearLoginToast]);

  if (!isAuthenticated) {
    return <LoginView onLoginSuccess={loginSuccess} />;
  }

  const navItems: { id: ViewTab; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
    { id: 'SEGURIDAD', label: 'Seguridad y Mapa', icon: Shield },
    { id: 'RED_GLOBAL', label: 'Red y Servidores', icon: Network },
    { id: 'ESTADISTICAS', label: 'Estadísticas', icon: BarChart3 },
    { id: 'INFO', label: 'Sistema', icon: HelpCircle },
  ];

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 flex flex-col text-slate-900 dark:text-slate-100 antialiased transition-colors">

      <Navbar />

      {/* Navegación */}
      <nav className="bg-white dark:bg-slate-950 border-b border-slate-200 dark:border-slate-800/80 transition-colors">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center space-x-1 overflow-x-auto scrollbar-none py-2">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = activeView === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => setActiveView(item.id)}
                  className={`flex items-center space-x-2 px-3.5 py-2 rounded-xl text-xs font-medium transition shrink-0 cursor-pointer ${
                    isActive
                      ? 'bg-cyan-50 text-cyan-700 border border-cyan-200 dark:bg-slate-800/90 dark:text-white dark:border-slate-700/80'
                      : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100 dark:text-slate-400 dark:hover:text-slate-200 dark:hover:bg-slate-900 border border-transparent'
                  }`}
                >
                  <Icon className={`w-3.5 h-3.5 ${isActive ? 'text-cyan-600 dark:text-cyan-400' : 'text-slate-400'}`} />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </div>
        </div>
      </nav>

      {/* Toast de Geolocalización tras Login */}
      {lastLoginAttempt && (
        <div className="max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 pt-4">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl px-4 py-3 flex items-center justify-between text-xs shadow-sm">
            <div className="flex items-center space-x-2.5">
              <div className="w-2 h-2 rounded-full bg-emerald-500 shrink-0" />
              <MapPin className="w-3.5 h-3.5 text-cyan-600 dark:text-cyan-400 shrink-0" />
              <span className="text-slate-600 dark:text-slate-300">
                Conexión verificada en <strong className="text-slate-900 dark:text-white">{lastLoginAttempt.city}, {lastLoginAttempt.country}</strong>
              </span>
            </div>
            <button
              onClick={clearLoginToast}
              className="text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 cursor-pointer"
              aria-label="Cerrar aviso"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* Contenido Principal */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6">
        {activeView === 'SEGURIDAD' && <SecurityLogView />}
        {activeView === 'RED_GLOBAL' && <RedGlobalView />}
        {activeView === 'ESTADISTICAS' && <EstadisticasView />}

        {activeView === 'INFO' && (
          <div className="space-y-6">
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 rounded-2xl">
              <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                Plataforma D.A.L. Tech
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1.5 max-w-3xl leading-relaxed">
                Sistema limpio y listo para operar sin datos ficticios: monitorea conexiones en mapa, protege contra IPs extranjeras o bots, oculta datos personales por defecto y gestiona estadísticas por empresa y servidor.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
              <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-2">
                <h3 className="font-semibold text-slate-900 dark:text-white text-sm flex items-center space-x-2">
                  <Lock className="w-4 h-4 text-cyan-600 dark:text-cyan-400" />
                  <span>Privacidad por Defecto</span>
                </h3>
                <p className="text-slate-500 dark:text-slate-400 leading-relaxed">
                  Los correos e IPs permanecen enmascarados en pantalla hasta que el operador decida revelarlos manualmente.
                </p>
              </div>

              <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-2">
                <h3 className="font-semibold text-slate-900 dark:text-white text-sm flex items-center space-x-2">
                  <Globe className="w-4 h-4 text-cyan-600 dark:text-cyan-400" />
                  <span>Bloqueo Exterior Automático</span>
                </h3>
                <p className="text-slate-500 dark:text-slate-400 leading-relaxed">
                  Las conexiones provenientes de fuera de Chile son bloqueadas automáticamente y registradas con su ubicación aproximada en el mapa.
                </p>
              </div>

              <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-2">
                <h3 className="font-semibold text-slate-900 dark:text-white text-sm flex items-center space-x-2">
                  <FileSpreadsheet className="w-4 h-4 text-cyan-600 dark:text-cyan-400" />
                  <span>Exportación a Excel</span>
                </h3>
                <p className="text-slate-500 dark:text-slate-400 leading-relaxed">
                  Descarga directa en formato Excel (.xls) del historial completo de accesos, evaluaciones de peligro y coordenadas.
                </p>
              </div>
            </div>
          </div>
        )}
      </main>

      {/* Footer */}
      <footer className="bg-white dark:bg-slate-950 border-t border-slate-200 dark:border-slate-800/80 py-3.5 text-xs text-slate-500 mt-auto transition-colors">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-2">
          <span>D.A.L. Tech © 2026</span>
          <span>Monitoreo de Conexiones, Servidores y Seguridad</span>
        </div>
      </footer>

    </div>
  );
};
