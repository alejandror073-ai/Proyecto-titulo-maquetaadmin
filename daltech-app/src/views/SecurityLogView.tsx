import React, { useState, useEffect } from 'react';
import {
  Shield, FileSpreadsheet, Trash2, RefreshCw,
  CheckCircle, XCircle,
  Globe, MapPin, ExternalLink, ShieldAlert, Ban, Search
} from 'lucide-react';
import {
  getLoginAttempts,
  clearSecurityLog,
  exportSecurityLogExcel,
  getSecurityState,
  setForeignIPBlocking,
  simulateForeignAttack,
  traceCustomIP
} from '../services/securityService';
import type { LoginAttempt, ThreatLevel } from '../types/security';
import { AppleStyleMap } from '../components/AppleStyleMap';
import { useApp } from '../context/AppContext';

const THREAT_CONFIG: Record<ThreatLevel, { label: string; dot: string; row: string; badge: string }> = {
  LOW: {
    label: 'Seguro',
    dot: 'bg-emerald-500',
    row: 'hover:bg-slate-50 dark:hover:bg-slate-800/60',
    badge: 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950 dark:text-emerald-400 dark:border-emerald-800/50',
  },
  MEDIUM: {
    label: 'Sospechoso',
    dot: 'bg-amber-500',
    row: 'hover:bg-amber-50/40 dark:hover:bg-amber-950/10',
    badge: 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950 dark:text-amber-400 dark:border-amber-800/50',
  },
  HIGH: {
    label: 'Peligro',
    dot: 'bg-red-500',
    row: 'hover:bg-red-50/40 dark:hover:bg-red-950/10',
    badge: 'bg-red-50 text-red-700 border-red-200 dark:bg-red-950 dark:text-red-400 dark:border-red-800/50',
  },
  CRITICAL: {
    label: 'Peligro / Bloqueado',
    dot: 'bg-red-600 animate-pulse',
    row: 'bg-red-50/30 hover:bg-red-50/60 dark:bg-red-950/10 dark:hover:bg-red-950/20',
    badge: 'bg-red-100 text-red-800 border-red-300 dark:bg-red-900 dark:text-red-200 dark:border-red-700/50',
  },
};

type FilterType = 'ALL' | 'SAFE' | 'DANGER' | 'FOREIGN';

export const SecurityLogView: React.FC = () => {
  const { theme } = useApp();
  const [attempts, setAttempts] = useState<LoginAttempt[]>([]);
  const [filter, setFilter] = useState<FilterType>('ALL');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [confirmClear, setConfirmClear] = useState(false);
  const [autoBlockForeign, setAutoBlockForeign] = useState<boolean>(() => getSecurityState().autoBlockForeignIP);
  const [traceInput, setTraceInput] = useState('');
  const [tracing, setTracing] = useState(false);

  const reload = () => {
    const data = getLoginAttempts();
    setAttempts(data);
    if (data.length > 0 && !selectedId) {
      setSelectedId(data[0].id);
    }
  };

  useEffect(() => {
    reload();
  }, []);

  const handleToggleForeignBlock = () => {
    const next = !autoBlockForeign;
    setAutoBlockForeign(next);
    setForeignIPBlocking(next, 'CL');
  };

  const handleSimulateForeign = () => {
    const sim = simulateForeignAttack();
    setAttempts(getLoginAttempts());
    setSelectedId(sim.id);
  };

  const handleTraceIP = async (e?: React.FormEvent, overrideIp?: string) => {
    if (e) e.preventDefault();
    if (tracing) return;
    setTracing(true);
    try {
      const result = await traceCustomIP(overrideIp !== undefined ? overrideIp : traceInput);
      setAttempts(getLoginAttempts());
      setSelectedId(result.id);
      if (overrideIp === undefined) setTraceInput('');
    } finally {
      setTracing(false);
    }
  };

  const filtered = attempts.filter(a => {
    if (filter === 'SAFE') return a.success && a.threatLevel === 'LOW';
    if (filter === 'DANGER') return a.threatLevel === 'HIGH' || a.threatLevel === 'CRITICAL' || !a.success;
    if (filter === 'FOREIGN') return Boolean(a.isForeign);
    return true;
  });

  const selectedAttempt =
    attempts.find(a => a.id === selectedId) || filtered[0] || attempts[0] || null;

  const stats = {
    total: attempts.length,
    safe: attempts.filter(a => a.success && a.threatLevel === 'LOW').length,
    danger: attempts.filter(a => a.threatLevel === 'HIGH' || a.threatLevel === 'CRITICAL' || a.blocked).length,
    foreignBlocked: attempts.filter(a => a.isForeign && a.blocked).length,
  };

  const fmtDate = (iso: string) =>
    new Date(iso).toLocaleString('es-CL', {
      day: '2-digit', month: '2-digit', year: 'numeric',
      hour: '2-digit', minute: '2-digit', second: '2-digit',
    });

  const handleClear = () => {
    if (!confirmClear) { setConfirmClear(true); return; }
    clearSecurityLog();
    setAttempts([]);
    setSelectedId(null);
    setConfirmClear(false);
  };

  const mapLat = selectedAttempt?.latitude ?? -33.4489;
  const mapLon = selectedAttempt?.longitude ?? -70.6693;
  const googleMapsUrl = `https://www.google.com/maps?q=${mapLat},${mapLon}`;

  return (
    <div className="space-y-6">

      {/* Header */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-bold text-slate-900 dark:text-white flex items-center space-x-2">
            <Shield className="w-5 h-5 text-cyan-600 dark:text-cyan-400" />
            <span>IP y Localización de Conexiones</span>
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Solo se registra la IP, la localización y el nivel de peligro. Sin datos personales de usuarios.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() => exportSecurityLogExcel(attempts, true)}
            disabled={attempts.length === 0}
            className="flex items-center space-x-1.5 px-3 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-medium transition disabled:opacity-40 cursor-pointer"
          >
            <FileSpreadsheet className="w-3.5 h-3.5" />
            <span>Descargar Excel</span>
          </button>

          <button
            onClick={reload}
            className="flex items-center space-x-1.5 px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-xs text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:border-slate-700 transition cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Actualizar</span>
          </button>

          <button
            onClick={handleClear}
            disabled={attempts.length === 0}
            className={`flex items-center space-x-1.5 px-3 py-2 rounded-xl border text-xs transition disabled:opacity-40 cursor-pointer ${
              confirmClear
                ? 'bg-red-100 border-red-300 text-red-700 dark:bg-red-900/40 dark:border-red-700/50 dark:text-red-300'
                : 'bg-slate-50 dark:bg-slate-950 border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400 hover:text-red-600 dark:hover:text-red-400'
            }`}
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>{confirmClear ? '¿Confirmar?' : 'Limpiar'}</span>
          </button>
        </div>
      </div>

      {/* Bloqueo Automático de IPs del Exterior */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-start sm:items-center space-x-3">
          <div className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
            autoBlockForeign
              ? 'bg-emerald-50 text-emerald-600 dark:bg-emerald-950/60 dark:text-emerald-400'
              : 'bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400'
          }`}>
            <Ban className="w-4 h-4" />
          </div>
          <div>
            <div className="flex items-center space-x-2">
              <span className="text-xs font-semibold text-slate-900 dark:text-white">
                Bloqueo automático de IPs del exterior
              </span>
              <span className={`text-[10px] px-2 py-0.5 rounded-full font-medium ${
                autoBlockForeign
                  ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-400'
                  : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400'
              }`}>
                {autoBlockForeign ? 'Activo (Solo Chile - CL)' : 'Desactivado'}
              </span>
            </div>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
              Cualquier IP fuera de Chile es bloqueada automáticamente y marcada en el mapa.
            </p>
          </div>
        </div>

        <div className="flex items-center space-x-2 shrink-0">
          <button
            onClick={handleSimulateForeign}
            className="px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 transition cursor-pointer"
          >
            Probar bloqueo exterior
          </button>
          <button
            onClick={handleToggleForeignBlock}
            className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition cursor-pointer ${
              autoBlockForeign
                ? 'bg-emerald-600 hover:bg-emerald-500 text-white'
                : 'bg-slate-200 hover:bg-slate-300 text-slate-800 dark:bg-slate-800 dark:text-slate-300'
            }`}
          >
            {autoBlockForeign ? 'Activado' : 'Activar'}
          </button>
        </div>
      </div>

      {/* Rastreador de IP */}
      <form
        onSubmit={e => handleTraceIP(e)}
        className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5"
      >
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={traceInput}
            onChange={e => setTraceInput(e.target.value)}
            placeholder="Rastrear una IP (ej: 8.8.8.8 o 185.220.101.45)..."
            className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl pl-9 pr-4 py-2 text-xs text-slate-900 dark:text-white font-mono placeholder-slate-400 focus:outline-none focus:border-cyan-500"
          />
        </div>
        <div className="flex items-center space-x-2 shrink-0">
          <button
            type="submit"
            disabled={tracing || !traceInput.trim()}
            className="px-3.5 py-2 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-semibold transition disabled:opacity-40 cursor-pointer"
          >
            {tracing ? 'Rastreando...' : 'Rastrear IP'}
          </button>
          <button
            type="button"
            disabled={tracing}
            onClick={() => handleTraceIP(undefined, '')}
            className="px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300 text-xs font-medium transition disabled:opacity-40 cursor-pointer"
          >
            Rastrear mi IP
          </button>
        </div>
      </form>

      {/* Stats */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {[
          { label: 'Total IPs', value: stats.total, color: 'text-slate-900 dark:text-slate-100', dot: 'bg-slate-400' },
          { label: 'Seguras', value: stats.safe, color: 'text-emerald-600 dark:text-emerald-400', dot: 'bg-emerald-500' },
          { label: 'Peligro / Fallidas', value: stats.danger, color: 'text-red-600 dark:text-red-400', dot: 'bg-red-500' },
          { label: 'Exterior bloqueadas', value: stats.foreignBlocked, color: 'text-amber-600 dark:text-amber-400', dot: 'bg-amber-500' },
        ].map(s => (
          <div key={s.label} className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4">
            <div className="flex items-center space-x-2 mb-1">
              <div className={`w-2 h-2 rounded-full ${s.dot}`} />
              <span className="text-xs text-slate-500 dark:text-slate-400">{s.label}</span>
            </div>
            <span className={`text-2xl font-bold ${s.color}`}>{s.value}</span>
          </div>
        ))}
      </div>

      {/* Mapa de Ubicación (Solo IP y Localización) */}
      {selectedAttempt && (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden">
          <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div className="flex items-center space-x-2.5">
              <MapPin className="w-4 h-4 text-cyan-600 dark:text-cyan-400 shrink-0" />
              <span className="text-xs font-semibold text-slate-900 dark:text-white">
                IP <span className="font-mono">{selectedAttempt.ip}</span> · {selectedAttempt.city}, {selectedAttempt.country}
              </span>
            </div>

            <a
              href={googleMapsUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center space-x-1.5 text-xs text-cyan-600 dark:text-cyan-400 hover:underline font-medium shrink-0"
            >
              <span>Abrir en Google Maps</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3">
            <div className="lg:col-span-2 border-b lg:border-b-0 lg:border-r border-slate-200 dark:border-slate-800">
              <AppleStyleMap
                lat={mapLat}
                lon={mapLon}
                city={selectedAttempt.city}
                country={selectedAttempt.country}
                theme={theme}
                isDanger={selectedAttempt.threatLevel === 'HIGH' || selectedAttempt.threatLevel === 'CRITICAL' || selectedAttempt.blocked}
                accuracyMeters={selectedAttempt.accuracyMeters}
                locationSource={selectedAttempt.locationSource}
              />
            </div>

            <div className="p-4 space-y-3 text-xs bg-slate-50/70 dark:bg-slate-950/40">
              <div className="flex items-center justify-between">
                <span className="text-slate-500">IP</span>
                <span className="text-slate-900 dark:text-white font-semibold font-mono">
                  {selectedAttempt.ip}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-500">Localización</span>
                <span className="text-slate-800 dark:text-slate-200 text-right">
                  {selectedAttempt.city}, {selectedAttempt.region ? `${selectedAttempt.region}, ` : ''}{selectedAttempt.country}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-500">Coordenadas</span>
                <span className="text-slate-700 dark:text-slate-300 font-mono">
                  {mapLat.toFixed(4)}, {mapLon.toFixed(4)}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-500">Evaluación</span>
                <span className={`px-2 py-0.5 rounded-lg border font-medium text-[11px] ${THREAT_CONFIG[selectedAttempt.threatLevel].badge}`}>
                  {THREAT_CONFIG[selectedAttempt.threatLevel].label}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-500">Fecha</span>
                <span className="text-slate-500 font-mono text-[11px]">{fmtDate(selectedAttempt.timestamp)}</span>
              </div>

              {selectedAttempt.flagReason && (
                <div className="mt-2 p-2.5 bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800/40 rounded-xl flex items-start space-x-2">
                  <ShieldAlert className="w-4 h-4 text-red-600 dark:text-red-400 shrink-0 mt-0.5" />
                  <span className="text-[11px] text-red-700 dark:text-red-300">{selectedAttempt.flagReason}</span>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Filtros */}
      <div className="flex items-center space-x-2 overflow-x-auto pb-1">
        {(['ALL', 'SAFE', 'DANGER', 'FOREIGN'] as FilterType[]).map(f => (
          <button
            key={f}
            onClick={() => setFilter(f)}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-medium transition shrink-0 border cursor-pointer ${
              filter === f
                ? 'bg-cyan-50 border-cyan-300 text-cyan-700 dark:bg-cyan-500/10 dark:border-cyan-600/40 dark:text-cyan-400'
                : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50 dark:bg-slate-900 dark:border-slate-800 dark:text-slate-400 dark:hover:text-slate-200'
            }`}
          >
            {{ ALL: 'Todos', SAFE: 'Seguros', DANGER: 'Peligro / Fallidos', FOREIGN: 'IPs del exterior' }[f]}
          </button>
        ))}
      </div>

      {/* Tabla Simplificada: Solo IP, Localización y Peligro */}
      {filtered.length === 0 ? (
        <div className="bg-white dark:bg-slate-900 border border-dashed border-slate-300 dark:border-slate-700 rounded-2xl p-12 text-center">
          <Shield className="w-10 h-10 text-slate-300 dark:text-slate-700 mx-auto mb-3" />
          <p className="text-slate-600 dark:text-slate-400 text-sm font-medium">Sin registros en esta vista</p>
          <p className="text-slate-400 dark:text-slate-500 text-xs mt-1">
            Cada conexión mostrará su IP y su localización en el mapa.
          </p>
        </div>
      ) : (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden">
          <div className="grid grid-cols-12 gap-2 px-4 py-2.5 border-b border-slate-200 dark:border-slate-800 text-[11px] font-medium text-slate-500 uppercase tracking-wide">
            <div className="col-span-4">IP</div>
            <div className="col-span-5">Localización</div>
            <div className="col-span-3 text-right">Estado / Peligro</div>
          </div>

          <div className="divide-y divide-slate-200/70 dark:divide-slate-800/60">
            {filtered.map(a => {
              const cfg = THREAT_CONFIG[a.threatLevel];
              const isSelected = selectedAttempt?.id === a.id;
              return (
                <button
                  key={a.id}
                  onClick={() => setSelectedId(a.id)}
                  className={`w-full grid grid-cols-12 gap-2 px-4 py-3 text-left transition cursor-pointer ${
                    isSelected ? 'bg-slate-100/80 dark:bg-slate-800/70' : cfg.row
                  }`}
                >
                  <div className="col-span-4 min-w-0">
                    <div className="flex items-center space-x-2">
                      <div className={`w-2 h-2 rounded-full shrink-0 ${cfg.dot}`} />
                      <span className="text-xs text-slate-900 dark:text-white font-semibold truncate font-mono">
                        {a.ip}
                      </span>
                    </div>
                    <span className="text-[11px] text-slate-500 ml-4 block">{fmtDate(a.timestamp)}</span>
                  </div>

                  <div className="col-span-5 min-w-0 flex items-center space-x-1.5">
                    <Globe className="w-3.5 h-3.5 text-cyan-600 dark:text-cyan-400 shrink-0" />
                    <span className="text-xs text-slate-700 dark:text-slate-300 truncate">
                      {a.city}, {a.country}
                    </span>
                  </div>

                  <div className="col-span-3 flex flex-col items-end space-y-1">
                    <div className={`flex items-center space-x-1 ${a.success ? 'text-emerald-600 dark:text-emerald-400' : 'text-red-600 dark:text-red-400'}`}>
                      {a.success ? <CheckCircle className="w-3.5 h-3.5" /> : <XCircle className="w-3.5 h-3.5" />}
                      <span className="text-[11px] font-medium">
                        {a.blocked ? 'Bloqueado' : a.success ? 'Permitido' : 'Fallido'}
                      </span>
                    </div>
                    <span className={`text-[10px] px-2 py-0.5 rounded-lg border font-medium ${cfg.badge}`}>
                      {cfg.label}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}

    </div>
  );
};
