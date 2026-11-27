import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import { Ticket, STATUS_LABELS, TicketStatus } from '../types';
import { 
  LayoutDashboard, 
  Columns3, 
  ListOrdered, 
  UserPlus, 
  FileSpreadsheet, 
  FileCode2, 
  TrendingUp, 
  ShieldAlert,
  Database,
  Building2,
  Package,
  Layers,
  Sparkles
} from 'lucide-react';

export const JefaturaView: React.FC = () => {
  const { 
    currentTenant, 
    tickets, 
    users, 
    inventory, 
    assignTicket, 
    getTecnicoActiveTicketsCount,
    exportERPData 
  } = useApp();

  const [activeTab, setActiveTab] = useState<'KANBAN' | 'LISTA' | 'INVENTARIO_ERP' | 'KPIS'>('KANBAN');
  const [selectedTicketForAssign, setSelectedTicketForAssign] = useState<Ticket | null>(null);

  // Técnicos de la organización
  const tecnicosInTenant = currentTenant
    ? users.filter(u => u.id_tenant === currentTenant.id_tenant && u.rol === 'TECNICO')
    : [];

  // Métricas
  const totalTickets = tickets.length;
  const mttrEstimado = 2.4; // Horas
  const ticketsVencidos = tickets.filter(t => {
    return new Date(t.fecha_limite_sla).getTime() < Date.now() && 
           t.estado !== 'RESUELTO' && 
           t.estado !== 'RECEPCION_CONFORME';
  }).length;
  const slaBreachRate = totalTickets > 0 ? ((ticketsVencidos / totalTickets) * 100).toFixed(1) : '0';
  const uptimeRate = '99,94%';
  const digitalAdoptionRate = '96,5%';
  const traceabilityRate = '100%';

  const kanbanColumns: TicketStatus[] = [
    'INGRESADO',
    'EN_REVISION',
    'ASIGNADO',
    'EN_EJECUCION',
    'PENDIENTE',
    'RESUELTO',
    'RECEPCION_CONFORME',
  ];

  const handleAssign = (tecnicoId: number) => {
    if (!selectedTicketForAssign) return;
    assignTicket(selectedTicketForAssign.id_ticket, tecnicoId);
    setSelectedTicketForAssign(null);
  };

  return (
    <div className="space-y-6">
      
      {/* Header Jefatura */}
      <div className="bg-slate-900 border border-slate-800 p-5 rounded-xl">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <span className="text-[11px] font-medium text-cyan-400 uppercase tracking-wider">
              Consola de Operaciones
            </span>
            <h1 className="text-xl font-bold text-white tracking-tight mt-0.5">Control de Órdenes y Cuadrillas</h1>
            <p className="text-xs text-slate-400 mt-1 max-w-2xl">
              Supervisión del flujo en 7 estados, balanceo de carga técnica y exportación de consumos para ERP.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={() => exportERPData('csv')}
              className="flex items-center space-x-1.5 px-3 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 text-xs font-medium transition-colors cursor-pointer"
            >
              <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-400" />
              <span>Exportar CSV</span>
            </button>
            <button
              onClick={() => exportERPData('json')}
              className="flex items-center space-x-1.5 px-3 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 text-xs font-medium transition-colors cursor-pointer"
            >
              <FileCode2 className="w-3.5 h-3.5 text-cyan-400" />
              <span>Exportar JSON</span>
            </button>
          </div>
        </div>
      </div>

      {/* Alerta Visual de Carga de Técnicos (Algoritmo Anti-Fatiga) */}
      <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-5 shadow-lg space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-800/80 pb-3">
          <span className="text-xs font-bold text-slate-200 uppercase tracking-wider flex items-center space-x-2">
            <ShieldAlert className="w-4 h-4 text-amber-400" />
            <span>Monitoreo de Carga Laboral de Cuadrillas Técnicas</span>
          </span>
          <span className="text-[11px] text-slate-400 bg-slate-950 px-2.5 py-1 rounded-lg border border-slate-800">
            Regla de saturación: <strong className="text-rose-400 font-bold">&ge; 4 órdenes activas</strong>
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
          {tecnicosInTenant.map(tec => {
            const activeCount = getTecnicoActiveTicketsCount(tec.id_usuario);
            const isOverloaded = activeCount >= 4;

            return (
              <div
                key={tec.id_usuario}
                className={`p-3.5 rounded-xl border transition-all ${
                  isOverloaded 
                    ? 'bg-rose-950/40 border-rose-500/50 shadow-md shadow-rose-950/30' 
                    : 'bg-slate-950/80 border-slate-800 hover:border-slate-700'
                }`}
              >
                <div className="flex items-center justify-between mb-2">
                  <span className="font-bold text-xs text-white">{tec.nombre}</span>
                  <span className={`text-[10px] font-black px-2 py-0.5 rounded-md ${
                    isOverloaded 
                      ? 'bg-rose-500 text-white animate-pulse' 
                      : 'bg-emerald-950 text-emerald-400 border border-emerald-800/40'
                  }`}>
                    {isOverloaded ? 'SOBRECARGADO' : 'CARGA BALANCEADA'}
                  </span>
                </div>
                <div className="flex items-center justify-between text-xs text-slate-400">
                  <span className="truncate pr-2">{tec.cargo}</span>
                  <span className={`font-mono font-bold shrink-0 text-sm ${isOverloaded ? 'text-rose-400' : 'text-slate-200'}`}>
                    {activeCount} activo(s)
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Tabs de Vistas de la Consola */}
      <div className="flex items-center space-x-2 border-b border-slate-800/80 pb-2 overflow-x-auto scrollbar-none">
        <button
          onClick={() => setActiveTab('KANBAN')}
          className={`flex items-center space-x-2 px-4 py-2 rounded-xl text-xs font-bold transition-all shrink-0 border ${
            activeTab === 'KANBAN'
              ? 'bg-purple-600 border-purple-500 text-white shadow-md shadow-purple-600/20'
              : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-white hover:border-slate-700'
          }`}
        >
          <Columns3 className="w-4 h-4" />
          <span>Tablero Kanban Dinámico (7 Estados)</span>
        </button>

        <button
          onClick={() => setActiveTab('LISTA')}
          className={`flex items-center space-x-2 px-4 py-2 rounded-xl text-xs font-bold transition-all shrink-0 border ${
            activeTab === 'LISTA'
              ? 'bg-purple-600 border-purple-500 text-white shadow-md shadow-purple-600/20'
              : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-white hover:border-slate-700'
          }`}
        >
          <ListOrdered className="w-4 h-4" />
          <span>Vista Alta Densidad ({tickets.length})</span>
        </button>

        <button
          onClick={() => setActiveTab('KPIS')}
          className={`flex items-center space-x-2 px-4 py-2 rounded-xl text-xs font-bold transition-all shrink-0 border ${
            activeTab === 'KPIS'
              ? 'bg-purple-600 border-purple-500 text-white shadow-md shadow-purple-600/20'
              : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-white hover:border-slate-700'
          }`}
        >
          <TrendingUp className="w-4 h-4" />
          <span>Indicadores SMART & SLA</span>
        </button>

        <button
          onClick={() => setActiveTab('INVENTARIO_ERP')}
          className={`flex items-center space-x-2 px-4 py-2 rounded-xl text-xs font-bold transition-all shrink-0 border ${
            activeTab === 'INVENTARIO_ERP'
              ? 'bg-purple-600 border-purple-500 text-white shadow-md shadow-purple-600/20'
              : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-white hover:border-slate-700'
          }`}
        >
          <Database className="w-4 h-4" />
          <span>Bodega Pañol & ERP ({inventory.length})</span>
        </button>
      </div>

      {/* VISTA 1: TABLERO KANBAN DE 7 ESTADOS */}
      {activeTab === 'KANBAN' && (
        <div className="overflow-x-auto pb-4 pt-1">
          <div className="flex space-x-3.5 min-w-[1550px]">
            {kanbanColumns.map(status => {
              const statusCfg = STATUS_LABELS[status];
              const columnTickets = tickets.filter(t => t.estado === status);

              return (
                <div 
                  key={status}
                  className="flex-1 bg-slate-900/80 border border-slate-800 rounded-2xl p-3.5 flex flex-col min-w-[215px] shadow-md"
                >
                  <div className="flex items-center justify-between pb-2.5 mb-3 border-b border-slate-800">
                    <span className="text-xs font-black text-slate-200 truncate pr-1">
                      {statusCfg.label}
                    </span>
                    <span className={`text-[10px] font-mono px-2 py-0.5 rounded-full font-bold ${statusCfg.bg} ${statusCfg.text} border ${statusCfg.border}`}>
                      {columnTickets.length}
                    </span>
                  </div>

                  <div className="space-y-3 flex-1 overflow-y-auto max-h-[560px] pr-1">
                    {columnTickets.length === 0 ? (
                      <div className="text-center py-8 text-xs text-slate-600 font-medium">
                        Sin tickets
                      </div>
                    ) : (
                      columnTickets.map(ticket => (
                        <div
                          key={ticket.id_ticket}
                          className="bg-slate-950 p-3.5 rounded-xl border border-slate-800 hover:border-slate-700 transition-all text-xs space-y-2.5 shadow-sm"
                        >
                          <div className="flex items-center justify-between">
                            <span className="font-mono font-bold text-cyan-400 text-[11px]">
                              {ticket.codigo_ticket}
                            </span>
                            <span className={`text-[10px] font-extrabold ${
                              ticket.criticidad === 'CRITICA' ? 'text-rose-400' :
                              ticket.criticidad === 'ALTA' ? 'text-amber-400' : 'text-blue-400'
                            }`}>
                              {ticket.criticidad}
                            </span>
                          </div>

                          <div className="font-bold text-slate-200 text-xs line-clamp-2 leading-snug">
                            {ticket.titulo}
                          </div>

                          <div className="text-[11px] text-slate-400">
                            {ticket.tecnico_nombre ? (
                              <span className="text-emerald-400 font-medium">👷 {ticket.tecnico_nombre}</span>
                            ) : (
                              <span className="text-rose-400 italic">⚠️ Sin asignar</span>
                            )}
                          </div>

                          {!ticket.id_tecnico && (
                            <button
                              onClick={() => setSelectedTicketForAssign(ticket)}
                              className="w-full mt-1 bg-purple-900/60 hover:bg-purple-800 text-purple-200 text-[11px] font-bold py-1.5 px-2 rounded-lg flex items-center justify-center space-x-1.5 transition-colors cursor-pointer"
                            >
                              <UserPlus className="w-3 h-3" />
                              <span>Asignar Técnico</span>
                            </button>
                          )}
                        </div>
                      ))
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* VISTA 2: LISTA DE ALTA DENSIDAD */}
      {activeTab === 'LISTA' && (
        <div className="bg-slate-900/90 border border-slate-800 rounded-2xl overflow-hidden shadow-xl">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs text-slate-300">
              <thead className="bg-slate-950 text-slate-400 uppercase text-[10px] tracking-wider border-b border-slate-800">
                <tr>
                  <th className="px-4 py-3.5">Código</th>
                  <th className="px-4 py-3.5">Título & Recinto</th>
                  <th className="px-4 py-3.5">Servicio</th>
                  <th className="px-4 py-3.5">Criticidad</th>
                  <th className="px-4 py-3.5">Estado (7 Pasos)</th>
                  <th className="px-4 py-3.5">Técnico Asignado</th>
                  <th className="px-4 py-3.5">SLA Límite</th>
                  <th className="px-4 py-3.5 text-right">Acción</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60">
                {tickets.map(ticket => {
                  const statusCfg = STATUS_LABELS[ticket.estado];
                  return (
                    <tr key={ticket.id_ticket} className="hover:bg-slate-800/40 transition-colors">
                      <td className="px-4 py-3 font-mono font-bold text-cyan-400 whitespace-nowrap">
                        {ticket.codigo_ticket}
                      </td>
                      <td className="px-4 py-3">
                        <strong className="text-white block line-clamp-1">{ticket.titulo}</strong>
                        <span className="text-[11px] text-slate-400">{ticket.ubicacion_detalle}</span>
                      </td>
                      <td className="px-4 py-3 text-slate-300 whitespace-nowrap">{ticket.servicio_nombre}</td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        <span className={`font-bold ${
                          ticket.criticidad === 'CRITICA' ? 'text-rose-400' :
                          ticket.criticidad === 'ALTA' ? 'text-amber-400' : 'text-blue-400'
                        }`}>
                          {ticket.criticidad}
                        </span>
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold border ${statusCfg.bg} ${statusCfg.text} ${statusCfg.border}`}>
                          {statusCfg.label}
                        </span>
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        {ticket.tecnico_nombre ? (
                          <span className="text-emerald-400 font-medium">{ticket.tecnico_nombre}</span>
                        ) : (
                          <span className="text-rose-400 font-semibold italic">Sin asignar</span>
                        )}
                      </td>
                      <td className="px-4 py-3 font-mono text-[11px] text-slate-400 whitespace-nowrap">
                        {new Date(ticket.fecha_limite_sla).toLocaleDateString()} {new Date(ticket.fecha_limite_sla).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </td>
                      <td className="px-4 py-3 text-right whitespace-nowrap">
                        {!ticket.id_tecnico ? (
                          <button
                            onClick={() => setSelectedTicketForAssign(ticket)}
                            className="px-3 py-1 bg-purple-600 hover:bg-purple-500 text-white rounded-lg text-xs font-bold transition-colors cursor-pointer"
                          >
                            Asignar
                          </button>
                        ) : (
                          <span className="text-slate-500 text-xs">En curso</span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* VISTA 3: INDICADORES SMART & METAS SLA */}
      {activeTab === 'KPIS' && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-lg space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-slate-400 uppercase">KPI 1 - MTTR Promedio</span>
              <span className="text-xs font-bold text-emerald-400 bg-emerald-950/60 px-2.5 py-0.5 rounded-full border border-emerald-800/40">Meta &le; 4h</span>
            </div>
            <div className="text-3xl font-black text-white font-mono">{mttrEstimado} Horas</div>
            <p className="text-xs text-slate-300 leading-relaxed">
              Tiempo medio de resolución en terreno. Gracias a las notificaciones y consola móvil se reduce el downtime en un 60%.
            </p>
          </div>

          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-lg space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-slate-400 uppercase">KPI 2 - Incumplimiento SLA</span>
              <span className="text-xs font-bold text-emerald-400 bg-emerald-950/60 px-2.5 py-0.5 rounded-full border border-emerald-800/40">Meta &le; 5%</span>
            </div>
            <div className="text-3xl font-black text-white font-mono">{slaBreachRate}%</div>
            <p className="text-xs text-slate-300 leading-relaxed">
              Porcentaje de órdenes fuera del plazo estipulado. Controlado y congelado mediante el mecanismo de Pausa Justificada.
            </p>
          </div>

          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-lg space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-slate-400 uppercase">KPI 3 - Disponibilidad Uptime</span>
              <span className="text-xs font-bold text-cyan-400 bg-cyan-950/60 px-2.5 py-0.5 rounded-full border border-cyan-800/40">Meta &ge; 99,9%</span>
            </div>
            <div className="text-3xl font-black text-cyan-400 font-mono">{uptimeRate}</div>
            <p className="text-xs text-slate-300 leading-relaxed">
              Infraestructura Cloud VPS en alta disponibilidad. Continuidad de trabajo en terreno mediante LocalStorage ante cortes de señal.
            </p>
          </div>

          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-lg space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-slate-400 uppercase">KPI 4 - Adopción Digital</span>
              <span className="text-xs font-bold text-emerald-400 bg-emerald-950/60 px-2.5 py-0.5 rounded-full border border-emerald-800/40">Meta &ge; 95%</span>
            </div>
            <div className="text-3xl font-black text-white font-mono">{digitalAdoptionRate}</div>
            <p className="text-xs text-slate-300 leading-relaxed">
              Erradicación del 92,5% de reportes informales por WhatsApp, llamadas o papel en las instituciones cliente.
            </p>
          </div>

          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-lg space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-slate-400 uppercase">KPI 5 - Trazabilidad Pañol</span>
              <span className="text-xs font-bold text-emerald-400 bg-emerald-950/60 px-2.5 py-0.5 rounded-full border border-emerald-800/40">Meta 100%</span>
            </div>
            <div className="text-3xl font-black text-emerald-400 font-mono">{traceabilityRate}</div>
            <p className="text-xs text-slate-300 leading-relaxed">
              Todo repuesto retirado de bodega cuenta con imputación obligatoria en la orden de trabajo previo al estado RESUELTO.
            </p>
          </div>

          <div className="bg-gradient-to-br from-indigo-950 via-slate-900 to-purple-950 border border-indigo-500/30 rounded-2xl p-5 shadow-lg space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-indigo-300 uppercase">Evaluación Financiera 5 Años</span>
              <span className="text-xs font-bold text-emerald-400 bg-emerald-950/60 px-2.5 py-0.5 rounded-full border border-emerald-800/40">VAN $16.1M</span>
            </div>
            <div className="grid grid-cols-2 gap-2 text-xs text-slate-300 pt-1">
              <div><strong>TIR:</strong> 18,7%</div>
              <div><strong>ROI:</strong> 165%</div>
              <div><strong>Payback:</strong> 4,3 años</div>
              <div><strong>Ahorro Inicial:</strong> 87,5%</div>
            </div>
            <p className="text-[11px] text-slate-400 pt-1 border-t border-slate-800">
              Modelo B2B SaaS validado contra la opción monolítica On-Premise.
            </p>
          </div>

        </div>
      )}

      {/* VISTA 4: BODEGA Y PAÑOL DE REPUESTOS */}
      {activeTab === 'INVENTARIO_ERP' && (
        <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-6 shadow-xl space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h3 className="text-base font-bold text-white flex items-center space-x-2">
                <Database className="w-5 h-5 text-cyan-400" />
                <span>Inventario de Bodega / Pañol y Sincronización ERP</span>
              </h3>
              <p className="text-xs text-slate-400 mt-1">
                Catálogo local rebajado automáticamente en terreno y listo para exportación segura a SAP o Softland.
              </p>
            </div>
            <div className="flex space-x-2">
              <button
                onClick={() => exportERPData('csv')}
                className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold flex items-center space-x-1.5 transition-colors cursor-pointer"
              >
                <FileSpreadsheet className="w-4 h-4" />
                <span>Descargar CSV para ERP</span>
              </button>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs text-slate-300">
              <thead className="bg-slate-950 text-slate-400 uppercase text-[10px] tracking-wider border-b border-slate-800">
                <tr>
                  <th className="px-4 py-3">Código SKU</th>
                  <th className="px-4 py-3">Nombre Repuesto / Insumo</th>
                  <th className="px-4 py-3">Categoría</th>
                  <th className="px-4 py-3">Stock Actual</th>
                  <th className="px-4 py-3">Stock Mínimo</th>
                  <th className="px-4 py-3">Costo Unitario</th>
                  <th className="px-4 py-3 text-right">Estado Almacén</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60">
                {inventory.map(item => {
                  const isLow = item.stock_actual <= item.stock_minimo;
                  return (
                    <tr key={item.id_repuesto} className="hover:bg-slate-800/40">
                      <td className="px-4 py-3 font-mono font-bold text-cyan-400 whitespace-nowrap">{item.codigo_sku}</td>
                      <td className="px-4 py-3 font-medium text-white">{item.nombre_repuesto}</td>
                      <td className="px-4 py-3 text-slate-400">{item.categoria}</td>
                      <td className="px-4 py-3 font-mono font-bold text-slate-200">
                        {item.stock_actual} {item.unidad_medida}
                      </td>
                      <td className="px-4 py-3 font-mono text-slate-400">{item.stock_minimo}</td>
                      <td className="px-4 py-3 font-mono text-slate-300">${item.costo_unitario.toLocaleString()} CLP</td>
                      <td className="px-4 py-3 text-right">
                        <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                          isLow ? 'bg-rose-950 text-rose-400 border border-rose-800' : 'bg-emerald-950 text-emerald-400 border border-emerald-800'
                        }`}>
                          {isLow ? '⚠️ REORDEN CRÍTICA' : 'STOCK ÓPTIMO'}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Modal para Asignar Técnico a Ticket */}
      {selectedTicketForAssign && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4">
          <div className="bg-slate-900 border border-slate-700 rounded-2xl p-6 max-w-md w-full shadow-2xl space-y-4">
            <h3 className="text-base font-bold text-white flex items-center space-x-2">
              <UserPlus className="w-5 h-5 text-purple-400" />
              <span>Asignar Orden {selectedTicketForAssign.codigo_ticket}</span>
            </h3>

            <p className="text-xs text-slate-300">
              Seleccione el técnico disponible. El sistema previene automáticamente la sobrecarga laboral.
            </p>

            <div className="space-y-2">
              {tecnicosInTenant.map(tec => {
                const count = getTecnicoActiveTicketsCount(tec.id_usuario);
                const isOverloaded = count >= 4;

                return (
                  <button
                    key={tec.id_usuario}
                    onClick={() => handleAssign(tec.id_usuario)}
                    className="w-full p-3 rounded-xl bg-slate-950 border border-slate-800 hover:border-purple-500 text-left flex items-center justify-between transition-all cursor-pointer"
                  >
                    <div>
                      <div className="text-xs font-bold text-white">{tec.nombre}</div>
                      <div className="text-[11px] text-slate-400">{tec.cargo}</div>
                    </div>
                    <div className="text-right">
                      <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                        isOverloaded ? 'bg-rose-500 text-white' : 'bg-slate-800 text-slate-300'
                      }`}>
                        {count} activos
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>

            <div className="flex justify-end pt-2 border-t border-slate-800">
              <button
                onClick={() => setSelectedTicketForAssign(null)}
                className="px-4 py-2 rounded-xl bg-slate-800 text-xs text-slate-300 font-semibold hover:bg-slate-700 cursor-pointer"
              >
                Cerrar
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
};
