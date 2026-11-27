import React from 'react';
import { useApp } from '../context/AppContext';
import { BarChart3, Server, Building2, Activity, Cpu, HardDrive, Clock } from 'lucide-react';

export const EstadisticasView: React.FC = () => {
  const { tenants, servers, orgConnections } = useApp();

  const totalOrgs = tenants.length;
  const totalServers = servers.length;
  const onlineServers = servers.filter(s => s.status === 'ONLINE').length;
  const avgCpu = totalServers > 0
    ? Math.round(servers.reduce((acc, s) => acc + s.cpuPct, 0) / totalServers)
    : 0;
  const avgRam = totalServers > 0
    ? Math.round(servers.reduce((acc, s) => acc + s.ramPct, 0) / totalServers)
    : 0;
  const avgLatency = (() => {
    const active = servers.filter(s => s.status !== 'OFFLINE' && s.latencyMs > 0);
    if (active.length === 0) return 0;
    return Math.round(active.reduce((acc, s) => acc + s.latencyMs, 0) / active.length);
  })();

  return (
    <div className="space-y-6">

      {/* Header */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5">
        <div className="flex items-center space-x-2.5">
          <div className="w-9 h-9 rounded-xl bg-cyan-50 dark:bg-cyan-500/10 border border-cyan-200 dark:border-cyan-500/20 flex items-center justify-center">
            <BarChart3 className="w-4 h-4 text-cyan-600 dark:text-cyan-400" />
          </div>
          <div>
            <h1 className="text-lg font-bold text-slate-900 dark:text-white">
              Estadísticas por Empresa y Servidor
            </h1>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Rendimiento, disponibilidad, latencia y consumo de recursos de cada cliente conectado
            </p>
          </div>
        </div>
      </div>

      {/* Resumen Global */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4">
          <span className="text-xs text-slate-500 dark:text-slate-400">Empresas Activas</span>
          <div className="text-2xl font-bold text-slate-900 dark:text-white mt-1">{totalOrgs}</div>
        </div>
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4">
          <span className="text-xs text-slate-500 dark:text-slate-400">Servidores en Línea</span>
          <div className="text-2xl font-bold text-emerald-600 dark:text-emerald-400 mt-1">
            {onlineServers} <span className="text-xs font-normal text-slate-400">/ {totalServers}</span>
          </div>
        </div>
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4">
          <span className="text-xs text-slate-500 dark:text-slate-400">Latencia Media</span>
          <div className="text-2xl font-bold text-cyan-600 dark:text-cyan-400 mt-1 font-mono">{avgLatency} ms</div>
        </div>
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4">
          <span className="text-xs text-slate-500 dark:text-slate-400">Uso Promedio CPU / RAM</span>
          <div className="text-2xl font-bold text-slate-900 dark:text-white mt-1 font-mono">
            {avgCpu}% <span className="text-xs font-normal text-slate-400">/ {avgRam}%</span>
          </div>
        </div>
      </div>

      {/* Estado vacío si no hay clientes todavía */}
      {totalOrgs === 0 && totalServers === 0 ? (
        <div className="bg-white dark:bg-slate-900 border border-dashed border-slate-300 dark:border-slate-700 rounded-2xl p-12 text-center">
          <BarChart3 className="w-10 h-10 text-slate-300 dark:text-slate-700 mx-auto mb-3" />
          <h3 className="text-sm font-semibold text-slate-800 dark:text-slate-200">
            Aún no hay empresas ni servidores registrados
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 max-w-md mx-auto">
            Cuando conectes tu primer cliente o servidor en la pestaña <strong>Red y Servidores</strong>, aquí aparecerán sus métricas de rendimiento, uso de CPU/RAM y disponibilidad.
          </p>
        </div>
      ) : (
        <div className="space-y-6">
          {/* Estadísticas por Organización */}
          <div className="space-y-3">
            <h2 className="text-sm font-semibold text-slate-900 dark:text-white flex items-center space-x-2">
              <Building2 className="w-4 h-4 text-cyan-600 dark:text-cyan-400" />
              <span>Rendimiento por Empresa</span>
            </h2>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {tenants.map(t => {
                const orgServers = servers.filter(s => s.id_tenant === t.id_tenant);
                const orgOnline = orgServers.filter(s => s.status === 'ONLINE').length;
                const orgAvgCpu = orgServers.length
                  ? Math.round(orgServers.reduce((a, b) => a + b.cpuPct, 0) / orgServers.length)
                  : 0;
                const orgAvgRam = orgServers.length
                  ? Math.round(orgServers.reduce((a, b) => a + b.ramPct, 0) / orgServers.length)
                  : 0;
                const orgConns = orgConnections.filter(
                  c => c.sourceTenantId === t.id_tenant || c.targetTenantId === t.id_tenant
                ).length;

                return (
                  <div
                    key={t.id_tenant}
                    className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-4"
                  >
                    <div>
                      <h3 className="text-sm font-semibold text-slate-900 dark:text-white truncate">
                        {t.nombre_empresa}
                      </h3>
                      <p className="text-[11px] text-slate-500 font-mono mt-0.5">
                        {t.plan_suscripcion} · {orgConns} enlace(s)
                      </p>
                    </div>

                    <div className="grid grid-cols-2 gap-2 text-xs">
                      <div className="bg-slate-50 dark:bg-slate-950 rounded-xl p-2.5 border border-slate-200/70 dark:border-slate-800">
                        <span className="text-[10px] text-slate-500">Servidores</span>
                        <div className="font-semibold text-slate-900 dark:text-white mt-0.5">
                          {orgOnline} / {orgServers.length} online
                        </div>
                      </div>
                      <div className="bg-slate-50 dark:bg-slate-950 rounded-xl p-2.5 border border-slate-200/70 dark:border-slate-800">
                        <span className="text-[10px] text-slate-500">Salud</span>
                        <div className="font-semibold text-emerald-600 dark:text-emerald-400 mt-0.5">
                          {orgServers.length > 0 ? Math.round((orgOnline / orgServers.length) * 100) : 0}%
                        </div>
                      </div>
                    </div>

                    <div className="space-y-2 text-xs">
                      <div>
                        <div className="flex justify-between text-[11px] text-slate-500 mb-1">
                          <span className="flex items-center space-x-1"><Cpu className="w-3 h-3" /><span>CPU promedio</span></span>
                          <span className="font-mono text-slate-700 dark:text-slate-300">{orgAvgCpu}%</span>
                        </div>
                        <div className="w-full h-1.5 bg-slate-100 dark:bg-slate-950 rounded-full overflow-hidden">
                          <div className="h-full bg-cyan-500 rounded-full" style={{ width: `${orgAvgCpu}%` }} />
                        </div>
                      </div>
                      <div>
                        <div className="flex justify-between text-[11px] text-slate-500 mb-1">
                          <span className="flex items-center space-x-1"><HardDrive className="w-3 h-3" /><span>RAM promedio</span></span>
                          <span className="font-mono text-slate-700 dark:text-slate-300">{orgAvgRam}%</span>
                        </div>
                        <div className="w-full h-1.5 bg-slate-100 dark:bg-slate-950 rounded-full overflow-hidden">
                          <div className="h-full bg-indigo-500 rounded-full" style={{ width: `${orgAvgRam}%` }} />
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Detalle por Servidor */}
          <div className="space-y-3">
            <h2 className="text-sm font-semibold text-slate-900 dark:text-white flex items-center space-x-2">
              <Server className="w-4 h-4 text-cyan-600 dark:text-cyan-400" />
              <span>Métricas Individuales por Servidor</span>
            </h2>

            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden">
              <div className="divide-y divide-slate-200 dark:divide-slate-800">
                {servers.map(s => {
                  const org = tenants.find(t => t.id_tenant === s.id_tenant);
                  return (
                    <div key={s.id} className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div>
                        <div className="flex items-center space-x-2">
                          <span
                            className={`w-2 h-2 rounded-full ${
                              s.status === 'ONLINE'
                                ? 'bg-emerald-500'
                                : s.status === 'DEGRADED'
                                ? 'bg-amber-500'
                                : 'bg-red-500'
                            }`}
                          />
                          <span className="text-xs font-mono font-semibold text-slate-900 dark:text-white">
                            {s.name}
                          </span>
                          <span className="text-[11px] text-slate-500">
                            · {org ? org.nombre_empresa : 'Sin empresa'}
                          </span>
                        </div>
                        <p className="text-[11px] text-slate-500 ml-4 mt-0.5">
                          {s.region} · {s.role}
                        </p>
                      </div>

                      <div className="flex items-center space-x-5 text-xs font-mono ml-4 sm:ml-0">
                        <div className="flex items-center space-x-1 text-slate-600 dark:text-slate-300">
                          <Clock className="w-3.5 h-3.5 text-cyan-500" />
                          <span>{s.status === 'OFFLINE' ? '--' : `${s.latencyMs} ms`}</span>
                        </div>
                        <div className="flex items-center space-x-1 text-slate-600 dark:text-slate-300">
                          <Activity className="w-3.5 h-3.5 text-emerald-500" />
                          <span>{s.uptimePct}</span>
                        </div>
                        <div className="text-slate-600 dark:text-slate-300">
                          CPU {s.cpuPct}% · RAM {s.ramPct}%
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      )}

    </div>
  );
};
