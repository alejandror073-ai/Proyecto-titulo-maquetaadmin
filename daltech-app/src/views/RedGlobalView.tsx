import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import type { ServerRole, ConnectionProtocol } from '../types/network';
import { checkServer } from '../services/monitorService';
import type { MonitorResult } from '../services/monitorService';
import {
  Server,
  Building2,
  Network,
  Plus,
  RefreshCw,
  Power,
  Lock,
  ArrowLeftRight,
  X
} from 'lucide-react';

export const RedGlobalView: React.FC = () => {
  const {
    tenants,
    servers,
    orgConnections,
    currentTenant,
    setCurrentTenant,
    addOrganization,
    addServerNode,
    toggleServerStatus,
    pingAllServers,
    addOrgConnection,
    toggleOrgConnection,
  } = useApp();

  const [filterTenantId, setFilterTenantId] = useState<number | 'ALL'>('ALL');
  const [filterStatus, setFilterStatus] = useState<string>('ALL');
  const [isPinging, setIsPinging] = useState(false);

  const [showOrgModal, setShowOrgModal] = useState(false);
  const [showServerModal, setShowServerModal] = useState(false);
  const [showLinkModal, setShowLinkModal] = useState(false);

  const [orgName, setOrgName] = useState('');
  const [orgRut, setOrgRut] = useState('');
  const [orgPlan, setOrgPlan] = useState('SaaS Enterprise');
  const [orgIp, setOrgIp] = useState('10.50.1.10');
  const [orgRegion, setOrgRegion] = useState('Santiago · Datacenter');
  const [orgMonitorUrl, setOrgMonitorUrl] = useState('');
  const [orgMonitorKey, setOrgMonitorKey] = useState('');
  const [isTesting, setIsTesting] = useState(false);
  const [testResult, setTestResult] = useState<MonitorResult | null>(null);

  const [srvTenantId, setSrvTenantId] = useState<number>(tenants[0]?.id_tenant || 1);
  const [srvName, setSrvName] = useState('');
  const [srvRole, setSrvRole] = useState<ServerRole>('CORE');
  const [srvRegion, setSrvRegion] = useState('');
  const [srvIp, setSrvIp] = useState('');
  const [srvEndpoint, setSrvEndpoint] = useState('');

  const [linkSource, setLinkSource] = useState<number>(tenants[0]?.id_tenant || 1);
  const [linkTarget, setLinkTarget] = useState<number>(tenants[1]?.id_tenant || 2);
  const [linkProtocol, setLinkProtocol] = useState<ConnectionProtocol>('REST_TLS');
  const [linkBw, setLinkBw] = useState<number>(500);

  const onlineServers = servers.filter(s => s.status === 'ONLINE').length;
  const activeConns = orgConnections.filter(c => c.status === 'ACTIVE').length;
  const avgLatency = (() => {
    const active = servers.filter(s => s.status !== 'OFFLINE' && s.latencyMs > 0);
    if (active.length === 0) return 0;
    return Math.round(active.reduce((acc, s) => acc + s.latencyMs, 0) / active.length);
  })();

  const filteredServers = servers.filter(s => {
    if (filterTenantId !== 'ALL' && s.id_tenant !== filterTenantId) return false;
    if (filterStatus !== 'ALL' && s.status !== filterStatus) return false;
    return true;
  });

  const handleGlobalPing = () => {
    setIsPinging(true);
    setTimeout(() => {
      pingAllServers();
      setIsPinging(false);
    }, 400);
  };

  const handleCreateOrg = (e: React.FormEvent) => {
    e.preventDefault();
    if (!orgName.trim()) return;
    addOrganization(orgName, orgRut, orgPlan, orgIp, orgRegion, orgMonitorUrl, orgMonitorKey);
    setOrgName('');
    setOrgRut('');
    setOrgMonitorUrl('');
    setOrgMonitorKey('');
    setTestResult(null);
    setShowOrgModal(false);
  };

  const handleTestConnection = async () => {
    if (!orgMonitorUrl.trim() || !orgMonitorKey.trim()) return;
    setIsTesting(true);
    setTestResult(null);
    const result = await checkServer(orgMonitorUrl, orgMonitorKey);
    setTestResult(result);
    setIsTesting(false);
  };

  const handleCreateServer = (e: React.FormEvent) => {
    e.preventDefault();
    if (!srvName.trim() || tenants.length === 0) return;
    addServerNode(srvTenantId || tenants[0].id_tenant, srvName, srvRole, srvRegion, srvIp, srvEndpoint);
    setSrvName('');
    setSrvRegion('');
    setSrvIp('');
    setSrvEndpoint('');
    setShowServerModal(false);
  };

  const handleCreateLink = (e: React.FormEvent) => {
    e.preventDefault();
    if (linkSource === linkTarget) return;
    addOrgConnection(linkSource, linkTarget, linkProtocol, linkBw);
    setShowLinkModal(false);
  };

  const getTenantName = (id: number) => {
    const t = tenants.find(x => x.id_tenant === id);
    return t ? t.nombre_empresa : `Org #${id}`;
  };

  return (
    <div className="space-y-6">

      {/* Header */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 rounded-2xl flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <span className="text-[11px] font-medium text-cyan-600 dark:text-cyan-400 uppercase tracking-wider">
            Centro de Interconexión
          </span>
          <h1 className="text-xl font-bold text-slate-900 dark:text-white tracking-tight mt-0.5">
            Red de Servidores y Organizaciones
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 max-w-2xl">
            Conecta organizaciones reales y sus servidores en un solo lugar para monitorear su estado, latencia y enlaces cifrados.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {servers.length > 0 && (
            <button
              onClick={handleGlobalPing}
              className="flex items-center space-x-1.5 px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-xs text-slate-700 dark:text-slate-200 font-medium transition cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 text-cyan-600 dark:text-cyan-400 ${isPinging ? 'animate-spin' : ''}`} />
              <span>Probar Red (Ping)</span>
            </button>
          )}
          {tenants.length > 0 && (
            <button
              onClick={() => {
                setSrvTenantId(tenants[0].id_tenant);
                setShowServerModal(true);
              }}
              className="flex items-center space-x-1.5 px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-xs text-slate-700 dark:text-slate-200 font-medium transition cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
              <span>Nuevo Servidor</span>
            </button>
          )}
          <button
            onClick={() => setShowOrgModal(true)}
            className="flex items-center space-x-1.5 px-3.5 py-2 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-semibold transition cursor-pointer"
          >
            <Building2 className="w-3.5 h-3.5" />
            <span>Conectar Organización</span>
          </button>
        </div>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4">
          <span className="text-xs text-slate-500 dark:text-slate-400">Organizaciones</span>
          <div className="text-2xl font-bold text-slate-900 dark:text-white mt-1">{tenants.length}</div>
        </div>
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4">
          <span className="text-xs text-slate-500 dark:text-slate-400">Servidores Activos</span>
          <div className="text-2xl font-bold text-emerald-600 dark:text-emerald-400 mt-1">
            {onlineServers} <span className="text-xs font-normal text-slate-400">/ {servers.length}</span>
          </div>
        </div>
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4">
          <span className="text-xs text-slate-500 dark:text-slate-400">Latencia Media</span>
          <div className="text-2xl font-bold text-cyan-600 dark:text-cyan-400 mt-1 font-mono">{avgLatency} ms</div>
        </div>
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4">
          <span className="text-xs text-slate-500 dark:text-slate-400">Enlaces Cifrados</span>
          <div className="text-2xl font-bold text-slate-900 dark:text-white mt-1">{activeConns}</div>
        </div>
      </div>

      {/* Estado vacío inicial */}
      {tenants.length === 0 ? (
        <div className="bg-white dark:bg-slate-900 border border-dashed border-slate-300 dark:border-slate-700 rounded-2xl p-12 text-center space-y-3">
          <div className="w-12 h-12 rounded-2xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center mx-auto">
            <Building2 className="w-6 h-6 text-slate-400" />
          </div>
          <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
            Aún no hay organizaciones ni clientes conectados
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 max-w-md mx-auto">
            La plataforma inicia limpia y sin datos de prueba. Cuando incorpores tu primer cliente, haz clic en <strong>Conectar Organización</strong> para registrar su servidor.
          </p>
          <button
            onClick={() => setShowOrgModal(true)}
            className="inline-flex items-center space-x-2 px-4 py-2 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-semibold transition cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Conectar primera organización</span>
          </button>
        </div>
      ) : (
        <>
          {/* Lista de Organizaciones */}
          <div className="space-y-3">
            <h2 className="text-sm font-semibold text-slate-900 dark:text-white flex items-center space-x-2">
              <Building2 className="w-4 h-4 text-cyan-600 dark:text-cyan-400" />
              <span>Organizaciones Conectadas ({tenants.length})</span>
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              {tenants.map(t => {
                const orgServers = servers.filter(s => s.id_tenant === t.id_tenant);
                const orgOnline = orgServers.filter(s => s.status === 'ONLINE').length;
                const isSelected = currentTenant?.id_tenant === t.id_tenant;
                const isFiltered = filterTenantId === t.id_tenant;

                return (
                  <div
                    key={t.id_tenant}
                    onClick={() => {
                      setCurrentTenant(t);
                      setFilterTenantId(isFiltered ? 'ALL' : t.id_tenant);
                    }}
                    className={`bg-white dark:bg-slate-900 border rounded-2xl p-4 cursor-pointer transition ${
                      isFiltered
                        ? 'border-cyan-500'
                        : isSelected
                        ? 'border-slate-300 dark:border-slate-700'
                        : 'border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <h3 className="text-sm font-semibold text-slate-900 dark:text-white truncate">{t.nombre_empresa}</h3>
                        <p className="text-[11px] text-slate-500 font-mono mt-0.5">
                          RUT {t.rut_empresa} · {t.plan_suscripcion}
                        </p>
                      </div>
                      <span className={`w-2 h-2 rounded-full mt-1.5 shrink-0 ${orgOnline > 0 ? 'bg-emerald-500' : 'bg-slate-400'}`} />
                    </div>
                    <div className="mt-3 pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-xs text-slate-500">
                      <span><strong className="text-slate-800 dark:text-slate-200">{orgOnline}/{orgServers.length}</strong> servidores en línea</span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Servidores */}
          <div className="space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <h2 className="text-sm font-semibold text-slate-900 dark:text-white flex items-center space-x-2">
                <Server className="w-4 h-4 text-cyan-600 dark:text-cyan-400" />
                <span>Servidores ({filteredServers.length})</span>
              </h2>
              <div className="flex flex-wrap items-center gap-2">
                {(['ALL', 'ONLINE', 'DEGRADED', 'OFFLINE'] as const).map(st => (
                  <button
                    key={st}
                    onClick={() => setFilterStatus(st)}
                    className={`px-2.5 py-1.5 rounded-xl text-xs font-medium border transition cursor-pointer ${
                      filterStatus === st
                        ? 'bg-slate-900 text-white border-slate-900 dark:bg-slate-800 dark:border-slate-700'
                        : 'bg-white text-slate-600 border-slate-200 dark:bg-slate-900 dark:border-slate-800 dark:text-slate-400'
                    }`}
                  >
                    {{ ALL: 'Todos', ONLINE: 'Online', DEGRADED: 'Lento', OFFLINE: 'Offline' }[st]}
                  </button>
                ))}
              </div>
            </div>

            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden divide-y divide-slate-200 dark:divide-slate-800">
              {filteredServers.map(srv => (
                <div key={srv.id} className="grid grid-cols-1 md:grid-cols-12 gap-3 px-4 py-3 items-center">
                  <div className="md:col-span-4 min-w-0">
                    <div className="flex items-center space-x-2">
                      <span className={`w-2 h-2 rounded-full shrink-0 ${srv.status === 'ONLINE' ? 'bg-emerald-500' : srv.status === 'DEGRADED' || srv.status === 'SYNCING' ? 'bg-amber-500' : 'bg-red-500'}`} />
                      <span className="text-xs font-mono font-semibold text-slate-900 dark:text-white truncate">{srv.name}</span>
                      <span className={`text-[9px] px-1.5 py-0.5 rounded font-semibold shrink-0 ${srv.monitorUrl ? 'bg-cyan-100 text-cyan-700 dark:bg-cyan-950 dark:text-cyan-400' : 'bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400'}`}>
                        {srv.monitorUrl ? 'EN VIVO' : 'SIMULADO'}
                      </span>
                    </div>
                    <div className="text-[11px] text-slate-500 ml-4 truncate">
                      {getTenantName(srv.id_tenant)} · {srv.role}
                    </div>
                  </div>
                  <div className="md:col-span-3 min-w-0">
                    <div className="text-xs font-mono text-slate-700 dark:text-slate-300">{srv.ip}</div>
                    <div className="text-[11px] text-slate-500 truncate">{srv.endpoint}</div>
                  </div>
                  <div className="md:col-span-3 min-w-0">
                    <div className="text-xs text-slate-700 dark:text-slate-300 truncate">{srv.region}</div>
                    <div className="text-[11px] font-mono text-slate-500">
                      {srv.status === 'OFFLINE' ? (srv.lastError || 'Sin respuesta') : srv.status === 'SYNCING' ? 'Conectando…' : `${srv.latencyMs} ms · CPU ${srv.cpuPct}%`}
                      {srv.status === 'DEGRADED' && srv.lastError ? ` · ${srv.lastError}` : ''}
                    </div>
                  </div>
                  <div className="md:col-span-2 flex items-center md:justify-end space-x-2">
                    <span className={`text-[10px] px-2 py-0.5 rounded border font-medium ${
                      srv.status === 'ONLINE'
                        ? 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-400 dark:border-emerald-800/50'
                        : srv.status === 'DEGRADED' || srv.status === 'SYNCING'
                        ? 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/60 dark:text-amber-400 dark:border-amber-800/50'
                        : 'bg-red-50 text-red-700 border-red-200 dark:bg-red-950/60 dark:text-red-400 dark:border-red-800/50'
                    }`}>
                      {srv.status}
                    </span>
                    <button
                      title={srv.monitorUrl ? 'Reintentar conexión' : 'Encender / apagar (simulado)'}
                      onClick={() => toggleServerStatus(srv.id)}
                      className="p-1.5 rounded-lg bg-slate-100 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-slate-500 hover:text-slate-900 dark:hover:text-white cursor-pointer"
                    >
                      <Power className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Enlaces entre organizaciones */}
          {tenants.length >= 2 && (
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-semibold text-slate-900 dark:text-white flex items-center space-x-2">
                  <Network className="w-4 h-4 text-cyan-600 dark:text-cyan-400" />
                  <span>Enlaces entre Organizaciones ({orgConnections.length})</span>
                </h2>
                <button
                  onClick={() => {
                    setLinkSource(tenants[0].id_tenant);
                    setLinkTarget(tenants[1].id_tenant);
                    setShowLinkModal(true);
                  }}
                  className="flex items-center space-x-1.5 px-3 py-1.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs text-slate-700 dark:text-slate-300 cursor-pointer"
                >
                  <ArrowLeftRight className="w-3.5 h-3.5 text-cyan-600 dark:text-cyan-400" />
                  <span>Nuevo Enlace</span>
                </button>
              </div>
              {orgConnections.length > 0 && (
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  {orgConnections.map(conn => (
                    <div key={conn.id} className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 space-y-2">
                      <div className="flex items-center justify-between text-[11px]">
                        <span className="flex items-center space-x-1 text-slate-500 font-mono">
                          <Lock className="w-3 h-3 text-emerald-500" />
                          <span>{conn.protocol}</span>
                        </span>
                        <span className={conn.status === 'ACTIVE' ? 'text-emerald-600 dark:text-emerald-400 font-medium' : 'text-slate-400'}>
                          {conn.status === 'ACTIVE' ? 'Activo' : 'Pausado'}
                        </span>
                      </div>
                      <div className="text-xs font-medium text-slate-900 dark:text-white flex items-center justify-between gap-2">
                        <span className="truncate">{getTenantName(conn.sourceTenantId)}</span>
                        <ArrowLeftRight className="w-3.5 h-3.5 text-cyan-500 shrink-0" />
                        <span className="truncate">{getTenantName(conn.targetTenantId)}</span>
                      </div>
                      <div className="pt-2 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-[11px] text-slate-500">
                        <span className="font-mono">{conn.bandwidthMbps} Mbps</span>
                        <button onClick={() => toggleOrgConnection(conn.id)} className="text-cyan-600 dark:text-cyan-400 font-medium cursor-pointer">
                          {conn.status === 'ACTIVE' ? 'Pausar' : 'Activar'}
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </>
      )}

      {/* Modal: Conectar Organización */}
      {showOrgModal && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl w-full max-w-md p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold text-slate-900 dark:text-white">Conectar Nueva Organización</h3>
              <button onClick={() => setShowOrgModal(false)} className="text-slate-400 hover:text-slate-700 dark:hover:text-white cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleCreateOrg} className="space-y-3 text-xs">
              <div>
                <label className="block text-slate-500 mb-1">Nombre de la empresa / organización *</label>
                <input
                  type="text"
                  required
                  value={orgName}
                  onChange={e => setOrgName(e.target.value)}
                  placeholder="Ej: Empresa Ejemplo SpA"
                  className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl px-3 py-2 text-slate-900 dark:text-white focus:outline-none focus:border-cyan-500"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-500 mb-1">RUT</label>
                  <input
                    type="text"
                    value={orgRut}
                    onChange={e => setOrgRut(e.target.value)}
                    placeholder="76.100.200-3"
                    className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl px-3 py-2 text-slate-900 dark:text-white focus:outline-none focus:border-cyan-500"
                  />
                </div>
                <div>
                  <label className="block text-slate-500 mb-1">IP Servidor Principal</label>
                  <input
                    type="text"
                    value={orgIp}
                    onChange={e => setOrgIp(e.target.value)}
                    className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl px-3 py-2 text-slate-900 dark:text-white font-mono focus:outline-none focus:border-cyan-500"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-500 mb-1">Región</label>
                  <input
                    type="text"
                    value={orgRegion}
                    onChange={e => setOrgRegion(e.target.value)}
                    className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl px-3 py-2 text-slate-900 dark:text-white focus:outline-none focus:border-cyan-500"
                  />
                </div>
                <div>
                  <label className="block text-slate-500 mb-1">Plan</label>
                  <select
                    value={orgPlan}
                    onChange={e => setOrgPlan(e.target.value)}
                    className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl px-3 py-2 text-slate-900 dark:text-white focus:outline-none focus:border-cyan-500"
                  >
                    <option>SaaS Enterprise</option>
                    <option>SaaS Corporate Plus</option>
                    <option>SaaS Standard</option>
                  </select>
                </div>
              </div>
              <div className="pt-3 border-t border-slate-100 dark:border-slate-800 space-y-3">
                <div className="text-[11px] text-slate-500">
                  Conexión real (opcional): si completas estos dos campos, el estado, la latencia y el consumo se leen del servidor en vivo cada 30 segundos.
                </div>
                <div>
                  <label className="block text-slate-500 mb-1">URL del servidor (API)</label>
                  <input
                    type="url"
                    value={orgMonitorUrl}
                    onChange={e => { setOrgMonitorUrl(e.target.value); setTestResult(null); }}
                    placeholder="https://fixia-api.onrender.com"
                    className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl px-3 py-2 text-slate-900 dark:text-white font-mono focus:outline-none focus:border-cyan-500"
                  />
                </div>
                <div>
                  <label className="block text-slate-500 mb-1">Código de conexión</label>
                  <input
                    type="password"
                    value={orgMonitorKey}
                    onChange={e => { setOrgMonitorKey(e.target.value); setTestResult(null); }}
                    placeholder="El código que configuraste en el servidor"
                    autoComplete="off"
                    className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl px-3 py-2 text-slate-900 dark:text-white font-mono focus:outline-none focus:border-cyan-500"
                  />
                </div>
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={handleTestConnection}
                    disabled={isTesting || !orgMonitorUrl.trim() || !orgMonitorKey.trim()}
                    className="px-3 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 font-medium disabled:opacity-50 cursor-pointer"
                  >
                    {isTesting ? 'Probando…' : 'Probar conexión'}
                  </button>
                  {testResult && (
                    <span
                      className={
                        testResult.status === 'OFFLINE'
                          ? 'text-red-600 dark:text-red-400'
                          : testResult.status === 'DEGRADED'
                          ? 'text-amber-600 dark:text-amber-400'
                          : 'text-emerald-600 dark:text-emerald-400'
                      }
                    >
                      {testResult.status === 'OFFLINE'
                        ? `✗ ${testResult.error}`
                        : testResult.status === 'DEGRADED'
                        ? `! ${testResult.error || 'Respuesta lenta'} (${testResult.latencyMs} ms)`
                        : `✓ Conectado · ${testResult.latencyMs} ms`}
                    </span>
                  )}
                </div>
              </div>
              <div className="pt-2 flex justify-end space-x-2">
                <button type="button" onClick={() => setShowOrgModal(false)} className="px-3 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 cursor-pointer">
                  Cancelar
                </button>
                <button type="submit" className="px-4 py-2 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-white font-semibold cursor-pointer">
                  Conectar
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Nuevo Servidor */}
      {showServerModal && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl w-full max-w-md p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold text-slate-900 dark:text-white">Registrar Servidor</h3>
              <button onClick={() => setShowServerModal(false)} className="text-slate-400 hover:text-slate-700 dark:hover:text-white cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleCreateServer} className="space-y-3 text-xs">
              <div>
                <label className="block text-slate-500 mb-1">Organización</label>
                <select
                  value={srvTenantId}
                  onChange={e => setSrvTenantId(Number(e.target.value))}
                  className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl px-3 py-2 text-slate-900 dark:text-white focus:outline-none focus:border-cyan-500"
                >
                  {tenants.map(t => (
                    <option key={t.id_tenant} value={t.id_tenant}>{t.nombre_empresa}</option>
                  ))}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-500 mb-1">Nombre del servidor *</label>
                  <input
                    type="text"
                    required
                    value={srvName}
                    onChange={e => setSrvName(e.target.value)}
                    placeholder="srv-prod-01"
                    className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl px-3 py-2 text-slate-900 dark:text-white font-mono focus:outline-none focus:border-cyan-500"
                  />
                </div>
                <div>
                  <label className="block text-slate-500 mb-1">Rol</label>
                  <select
                    value={srvRole}
                    onChange={e => setSrvRole(e.target.value as ServerRole)}
                    className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl px-3 py-2 text-slate-900 dark:text-white focus:outline-none focus:border-cyan-500"
                  >
                    <option value="CORE">CORE</option>
                    <option value="DATABASE">DATABASE</option>
                    <option value="ERP_BRIDGE">ERP_BRIDGE</option>
                    <option value="EDGE_IOT">EDGE_IOT</option>
                    <option value="AUTH_GATEWAY">AUTH_GATEWAY</option>
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-500 mb-1">IP</label>
                  <input
                    type="text"
                    value={srvIp}
                    onChange={e => setSrvIp(e.target.value)}
                    placeholder="10.20.1.10"
                    className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl px-3 py-2 text-slate-900 dark:text-white font-mono focus:outline-none focus:border-cyan-500"
                  />
                </div>
                <div>
                  <label className="block text-slate-500 mb-1">Región</label>
                  <input
                    type="text"
                    value={srvRegion}
                    onChange={e => setSrvRegion(e.target.value)}
                    placeholder="Santiago · CL"
                    className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl px-3 py-2 text-slate-900 dark:text-white focus:outline-none focus:border-cyan-500"
                  />
                </div>
              </div>
              <div>
                <label className="block text-slate-500 mb-1">Endpoint</label>
                <input
                  type="text"
                  value={srvEndpoint}
                  onChange={e => setSrvEndpoint(e.target.value)}
                  placeholder="https://api.empresa.cl"
                  className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl px-3 py-2 text-slate-900 dark:text-white font-mono focus:outline-none focus:border-cyan-500"
                />
              </div>
              <div className="pt-2 flex justify-end space-x-2">
                <button type="button" onClick={() => setShowServerModal(false)} className="px-3 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 cursor-pointer">
                  Cancelar
                </button>
                <button type="submit" className="px-4 py-2 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-white font-semibold cursor-pointer">
                  Agregar
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Nuevo Enlace */}
      {showLinkModal && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl w-full max-w-md p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold text-slate-900 dark:text-white">Crear Enlace entre Organizaciones</h3>
              <button onClick={() => setShowLinkModal(false)} className="text-slate-400 hover:text-slate-700 dark:hover:text-white cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleCreateLink} className="space-y-3 text-xs">
              <div>
                <label className="block text-slate-500 mb-1">Origen</label>
                <select
                  value={linkSource}
                  onChange={e => setLinkSource(Number(e.target.value))}
                  className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl px-3 py-2 text-slate-900 dark:text-white"
                >
                  {tenants.map(t => <option key={t.id_tenant} value={t.id_tenant}>{t.nombre_empresa}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-slate-500 mb-1">Destino</label>
                <select
                  value={linkTarget}
                  onChange={e => setLinkTarget(Number(e.target.value))}
                  className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl px-3 py-2 text-slate-900 dark:text-white"
                >
                  {tenants.map(t => <option key={t.id_tenant} value={t.id_tenant}>{t.nombre_empresa}</option>)}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-500 mb-1">Protocolo</label>
                  <select
                    value={linkProtocol}
                    onChange={e => setLinkProtocol(e.target.value as ConnectionProtocol)}
                    className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl px-3 py-2 text-slate-900 dark:text-white"
                  >
                    <option value="REST_TLS">REST_TLS</option>
                    <option value="VPN_IPSEC">VPN_IPSEC</option>
                    <option value="ERP_SYNC">ERP_SYNC</option>
                  </select>
                </div>
                <div>
                  <label className="block text-slate-500 mb-1">Ancho de banda (Mbps)</label>
                  <input
                    type="number"
                    min={10}
                    max={10000}
                    value={linkBw}
                    onChange={e => setLinkBw(Number(e.target.value))}
                    className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl px-3 py-2 text-slate-900 dark:text-white font-mono"
                  />
                </div>
              </div>
              <div className="pt-2 flex justify-end space-x-2">
                <button type="button" onClick={() => setShowLinkModal(false)} className="px-3 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 cursor-pointer">
                  Cancelar
                </button>
                <button type="submit" disabled={linkSource === linkTarget} className="px-4 py-2 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-white font-semibold cursor-pointer disabled:opacity-40">
                  Conectar
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
};
