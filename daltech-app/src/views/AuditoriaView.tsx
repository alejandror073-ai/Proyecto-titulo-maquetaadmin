import React, { useState, useEffect } from 'react';
import { useApp } from '../context/AppContext';
import { Ticket, STATUS_LABELS } from '../types';
import { 
  Clock, 
  AlertTriangle, 
  CheckCircle2, 
  PauseCircle, 
  PlayCircle,
  FileText,
  User,
  Wrench,
  Search,
  Filter,
  Eye,
  History,
  X,
  PackageCheck
} from 'lucide-react';

export const AuditoriaView: React.FC = () => {
  const { tickets, getHistoryForTicket, getRepuestosForTicket } = useApp();
  const [selectedTicket, setSelectedTicket] = useState<Ticket | null>(null);
  const [filterText, setFilterText] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('TODOS');
  const [criticalityFilter, setCriticalityFilter] = useState<string>('TODAS');
  const [currentTime, setCurrentTime] = useState(Date.now());

  // Actualizar temporizadores cada segundo
  useEffect(() => {
    const timer = setInterval(() => setCurrentTime(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);

  const filteredTickets = tickets.filter(t => {
    const matchesText = 
      t.codigo_ticket.toLowerCase().includes(filterText.toLowerCase()) ||
      t.titulo.toLowerCase().includes(filterText.toLowerCase()) ||
      t.ubicacion_detalle.toLowerCase().includes(filterText.toLowerCase()) ||
      (t.tecnico_nombre && t.tecnico_nombre.toLowerCase().includes(filterText.toLowerCase()));
    
    const matchesStatus = statusFilter === 'TODOS' || t.estado === statusFilter;
    const matchesCrit = criticalityFilter === 'TODAS' || t.criticidad === criticalityFilter;

    return matchesText && matchesStatus && matchesCrit;
  });

  const calculateSlaRemaining = (ticket: Ticket) => {
    if (ticket.estado === 'RESUELTO' || ticket.estado === 'RECEPCION_CONFORME') {
      return { text: 'Cumplido / Cerrado', isBreached: false, isPaused: false, percentage: 100, color: 'text-emerald-400' };
    }

    if (ticket.en_pausa_sla) {
      return { text: 'Pausado (Justificación)', isBreached: false, isPaused: true, percentage: 50, color: 'text-amber-400' };
    }

    const limitMs = new Date(ticket.fecha_limite_sla).getTime() + (ticket.tiempo_pausado_ms || 0);
    const diffMs = limitMs - currentTime;

    if (diffMs <= 0) {
      const overHours = Math.abs(Math.floor(diffMs / (1000 * 3600)));
      const overMins = Math.abs(Math.floor((diffMs % (1000 * 3600)) / (1000 * 60)));
      return { 
        text: `VENCIDO por ${overHours}h ${overMins}m`, 
        isBreached: true, 
        isPaused: false, 
        percentage: 100, 
        color: 'text-rose-400 animate-pulse' 
      };
    }

    const hours = Math.floor(diffMs / (1000 * 3600));
    const mins = Math.floor((diffMs % (1000 * 3600)) / (1000 * 60));
    const secs = Math.floor((diffMs % (1000 * 60)) / 1000);

    const totalDurationMs = ticket.sla_horas_limite * 3600 * 1000;
    const elapsedMs = totalDurationMs - diffMs;
    const percentage = Math.min(100, Math.max(0, (elapsedMs / totalDurationMs) * 100));

    let color = 'text-cyan-400';
    if (percentage > 75) color = 'text-amber-400';
    if (percentage > 90) color = 'text-rose-400';

    return { 
      text: `${hours}h ${mins}m ${secs}s restantes`, 
      isBreached: false, 
      isPaused: false, 
      percentage, 
      color 
    };
  };

  return (
    <div className="space-y-6">
      
      {/* Header */}
      <div className="bg-slate-900 border border-slate-800 p-5 rounded-xl">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <span className="text-[11px] font-medium text-cyan-400 uppercase tracking-wider">
              Auditoría SLA
            </span>
            <h1 className="text-xl font-bold text-white mt-0.5">Cronómetros y Trazabilidad</h1>
            <p className="text-xs text-slate-400 mt-1 max-w-2xl">
              Seguimiento en vivo de SLA, historial de cambios de estado, pausas justificadas y consumos asociados.
            </p>
          </div>
          <div className="bg-slate-950 px-3.5 py-2 rounded-lg border border-slate-800 text-xs">
            <span className="text-slate-500">Órdenes monitoreadas:</span> <strong className="text-cyan-400 font-mono text-sm ml-1">{tickets.length}</strong>
          </div>
        </div>
      </div>

      {/* Barra de Filtros */}
      <div className="bg-slate-900/90 border border-slate-800 p-4 rounded-2xl flex flex-col md:flex-row gap-3 items-center justify-between shadow-lg">
        <div className="relative w-full md:w-80">
          <Search className="w-4 h-4 text-slate-500 absolute left-3 top-3" />
          <input
            type="text"
            placeholder="Buscar por código, título, sala, técnico..."
            value={filterText}
            onChange={e => setFilterText(e.target.value)}
            className="w-full bg-slate-950 border border-slate-800 rounded-xl pl-9 pr-4 py-2 text-xs text-slate-200 placeholder-slate-500 focus:outline-none focus:border-cyan-500"
          />
        </div>

        <div className="flex items-center gap-3 w-full md:w-auto">
          <div className="flex items-center space-x-2 w-full md:w-auto">
            <Filter className="w-3.5 h-3.5 text-slate-400" />
            <select
              aria-label="Filtrar por estado del ticket"
              value={statusFilter}
              onChange={e => setStatusFilter(e.target.value)}
              className="bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-slate-200 focus:outline-none focus:border-cyan-500"
            >
              <option value="TODOS">Todos los Estados</option>
              <option value="INGRESADO">Ingresado</option>
              <option value="EN_REVISION">En Revisión</option>
              <option value="ASIGNADO">Asignado</option>
              <option value="EN_EJECUCION">En Ejecución</option>
              <option value="PENDIENTE">Pendiente (Pausa)</option>
              <option value="RESUELTO">Resuelto</option>
              <option value="RECEPCION_CONFORME">Recepción Conforme</option>
            </select>
          </div>

          <select
            aria-label="Filtrar por criticidad del ticket"
            value={criticalityFilter}
            onChange={e => setCriticalityFilter(e.target.value)}
            className="bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-slate-200 focus:outline-none focus:border-cyan-500"
          >
            <option value="TODAS">Todas las Criticidades</option>
            <option value="CRITICA">Crítica (2h)</option>
            <option value="ALTA">Alta (8h)</option>
            <option value="MEDIA">Media (24h)</option>
            <option value="BAJA">Baja (72h)</option>
          </select>
        </div>
      </div>

      {/* Tabla con Temporizadores en Vivo */}
      <div className="bg-slate-900/90 border border-slate-800 rounded-2xl overflow-hidden shadow-xl">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs text-slate-300">
            <thead className="bg-slate-950 text-slate-400 uppercase text-[10px] tracking-wider border-b border-slate-800">
              <tr>
                <th className="px-4 py-3">Código</th>
                <th className="px-4 py-3">Incidencia & Recinto</th>
                <th className="px-4 py-3">Estado Operativo</th>
                <th className="px-4 py-3">Criticidad</th>
                <th className="px-4 py-3">SLA Vivo (Cuenta Regresiva)</th>
                <th className="px-4 py-3">Consumo Insumos</th>
                <th className="px-4 py-3">Acción Forense</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60">
              {filteredTickets.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-8 text-center text-slate-500">
                    No se encontraron tickets con los filtros aplicados.
                  </td>
                </tr>
              ) : (
                filteredTickets.map(ticket => {
                  const statusCfg = STATUS_LABELS[ticket.estado];
                  const sla = calculateSlaRemaining(ticket);
                  const repuestos = getRepuestosForTicket(ticket.id_ticket);

                  return (
                    <tr key={ticket.id_ticket} className="hover:bg-slate-800/40 transition-colors">
                      <td className="px-4 py-3 font-mono font-bold text-cyan-400">
                        {ticket.codigo_ticket}
                      </td>
                      <td className="px-4 py-3">
                        <span className="font-bold text-white block">{ticket.titulo}</span>
                        <span className="text-[11px] text-slate-400">{ticket.ubicacion_detalle}</span>
                      </td>
                      <td className="px-4 py-3">
                        <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${statusCfg.bg} ${statusCfg.text} ${statusCfg.border}`}>
                          {statusCfg.label}
                        </span>
                      </td>
                      <td className="px-4 py-3 font-bold">
                        <span className={
                          ticket.criticidad === 'CRITICA' ? 'text-rose-400' :
                          ticket.criticidad === 'ALTA' ? 'text-amber-400' : 'text-blue-400'
                        }>
                          {ticket.criticidad} ({ticket.sla_horas_limite}h)
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <div className="space-y-1">
                          <div className={`font-mono font-bold text-xs ${sla.color}`}>
                            {sla.text}
                          </div>
                          {!sla.isBreached && (
                            <div className="w-36 h-1.5 bg-slate-800 rounded-full overflow-hidden">
                              <div 
                                className={`h-full transition-all duration-500 ${
                                  sla.percentage > 85 ? 'bg-rose-500' :
                                  sla.percentage > 60 ? 'bg-amber-500' : 'bg-cyan-500'
                                }`}
                                style={{ width: `${sla.percentage}%` }}
                              />
                            </div>
                          )}
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        {repuestos.length > 0 ? (
                          <span className="inline-flex items-center space-x-1 text-emerald-400 font-semibold text-[11px]">
                            <PackageCheck className="w-3.5 h-3.5" />
                            <span>{repuestos.length} repuesto(s)</span>
                          </span>
                        ) : (
                          <span className="text-slate-500 text-[11px]">Sin consumo</span>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        <button
                          onClick={() => setSelectedTicket(ticket)}
                          className="flex items-center space-x-1 px-2.5 py-1.5 bg-slate-800 hover:bg-slate-700 text-cyan-300 rounded-lg text-xs font-semibold border border-slate-700 transition-colors"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          <span>Ver Traza</span>
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal de Detalle Forense e Historial Transaccional */}
      {selectedTicket && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
          <div className="bg-slate-900 border border-slate-700 rounded-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto shadow-2xl p-6 space-y-6">
            
            {/* Cabecera Modal */}
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <div className="flex items-center space-x-3">
                <span className="font-mono text-base font-extrabold text-cyan-400 bg-cyan-950 px-2.5 py-1 rounded-lg border border-cyan-800">
                  {selectedTicket.codigo_ticket}
                </span>
                <h3 className="text-base font-bold text-white">Traza Forense Inmutable</h3>
              </div>
              <button onClick={() => setSelectedTicket(null)} className="text-slate-400 hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Ficha Resumen */}
            <div className="bg-slate-950 p-4 rounded-xl border border-slate-800 grid grid-cols-2 gap-3 text-xs text-slate-300">
              <div><strong>Título:</strong> {selectedTicket.titulo}</div>
              <div><strong>Servicio:</strong> {selectedTicket.servicio_nombre}</div>
              <div><strong>Activo Afectado:</strong> {selectedTicket.activo_nombre}</div>
              <div><strong>Ubicación:</strong> {selectedTicket.ubicacion_detalle}</div>
              <div><strong>Solicitante:</strong> {selectedTicket.solicitante_nombre}</div>
              <div><strong>Técnico Asignado:</strong> {selectedTicket.tecnico_nombre || 'Sin asignar'}</div>
              <div><strong>Fecha Creación:</strong> {new Date(selectedTicket.fecha_creacion).toLocaleString()}</div>
              <div><strong>Límite SLA:</strong> {new Date(selectedTicket.fecha_limite_sla).toLocaleString()}</div>
            </div>

            {/* Fotografía de Evidencia Adjunta */}
            {selectedTicket.evidencia_foto && (
              <div>
                <h4 className="text-xs font-bold text-slate-300 mb-2">Evidencia Fotográfica de Inicio:</h4>
                <div className="w-full h-44 rounded-xl overflow-hidden border border-slate-800">
                  <img src={selectedTicket.evidencia_foto} alt="Evidencia" className="w-full h-full object-cover" />
                </div>
              </div>
            )}

            {/* Repuestos imputados en el pañol */}
            {getRepuestosForTicket(selectedTicket.id_ticket).length > 0 && (
              <div>
                <h4 className="text-xs font-bold text-slate-300 mb-2 flex items-center space-x-1.5">
                  <PackageCheck className="w-4 h-4 text-emerald-400" />
                  <span>Materiales Rebajados de Bodega (Tabla TICKET_REPUESTO):</span>
                </h4>
                <div className="bg-slate-950 rounded-xl border border-slate-800 divide-y divide-slate-800 text-xs">
                  {getRepuestosForTicket(selectedTicket.id_ticket).map(rep => (
                    <div key={rep.id_ticket_repuesto} className="p-3 flex justify-between items-center text-slate-300">
                      <div>
                        <span className="font-mono text-cyan-400 font-bold mr-2">[{rep.codigo_sku}]</span>
                        <span>{rep.nombre_repuesto}</span>
                      </div>
                      <div className="font-mono text-right">
                        <span>{rep.cantidad_utilizada} u. x ${rep.costo_unitario.toLocaleString()} = </span>
                        <strong className="text-white">${(rep.cantidad_utilizada * rep.costo_unitario).toLocaleString()} CLP</strong>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Cierre Formal y Firma Digital */}
            {selectedTicket.firma_digital && (
              <div className="bg-slate-950 p-4 rounded-xl border border-slate-800 space-y-2">
                <h4 className="text-xs font-bold text-slate-200 flex items-center justify-between">
                  <span>Recepción Conforme Firmada (CSAT: {selectedTicket.calificacion_csat}/10)</span>
                  <span className="text-emerald-400 font-mono text-[11px]">Sello Inmutable Base64</span>
                </h4>
                <div className="bg-slate-900 p-2 rounded-lg border border-slate-800 flex justify-center">
                  <img src={selectedTicket.firma_digital} alt="Firma" className="h-16 object-contain" />
                </div>
                {selectedTicket.observaciones_cierre && (
                  <p className="text-[11px] text-slate-400 italic">
                    "{selectedTicket.observaciones_cierre}"
                  </p>
                )}
              </div>
            )}

            {/* Línea de Tiempo de Estados (Tabla HISTORIAL_ESTADO) */}
            <div>
              <h4 className="text-xs font-bold text-slate-300 mb-3 flex items-center space-x-1.5">
                <History className="w-4 h-4 text-cyan-400" />
                <span>Auditoría de Estados y Transiciones (Tabla HISTORIAL_ESTADO 3FN):</span>
              </h4>

              <div className="relative pl-6 space-y-4 before:content-[''] before:absolute before:left-2 before:top-2 before:bottom-2 before:w-0.5 before:bg-slate-800">
                {getHistoryForTicket(selectedTicket.id_ticket).map((hist, idx) => (
                  <div key={hist.id_historial || idx} className="relative text-xs">
                    <div className="absolute -left-6 top-1 w-2.5 h-2.5 rounded-full bg-cyan-500 shadow-md shadow-cyan-500/50" />
                    <div className="bg-slate-950 p-3 rounded-xl border border-slate-800 space-y-1">
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-cyan-300">
                          {hist.estado_anterior} ➔ {hist.estado_nuevo}
                        </span>
                        <span className="text-[10px] text-slate-500 font-mono">
                          {new Date(hist.fecha_cambio).toLocaleTimeString()}
                        </span>
                      </div>
                      <div className="text-[11px] text-slate-400">
                        Responsable: <strong className="text-slate-200">{hist.usuario_responsable}</strong>
                      </div>
                      {hist.comentario && (
                        <p className="text-[11px] text-slate-300 pt-1 border-t border-slate-900">
                          {hist.comentario}
                        </p>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="flex justify-end pt-3 border-t border-slate-800">
              <button
                onClick={() => setSelectedTicket(null)}
                className="px-5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs text-white font-bold transition-colors"
              >
                Cerrar Detalle Forense
              </button>
            </div>

          </div>
        </div>
      )}

    </div>
  );
};

