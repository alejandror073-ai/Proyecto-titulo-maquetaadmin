import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import { Ticket, STATUS_LABELS } from '../types';
import { 
  Wrench, 
  Play, 
  Pause, 
  CheckCircle, 
  Package, 
  Clock, 
  MapPin, 
  WifiOff, 
  FileText, 
  X,
  Plus
} from 'lucide-react';

export const TecnicoView: React.FC = () => {
  const { 
    currentUser, 
    tickets, 
    inventory, 
    updateTicketStatus, 
    imputeRepuesto, 
    getRepuestosForTicket,
    isOffline 
  } = useApp();

  const [modalPausaTicket, setModalPausaTicket] = useState<Ticket | null>(null);
  const [motivoPausa, setMotivoPausa] = useState('Espera de repuestos específicos de bodega');
  const [detallePausa, setDetallePausa] = useState('');

  const [modalRepuestoTicket, setModalRepuestoTicket] = useState<Ticket | null>(null);
  const [selectedRepuestoId, setSelectedRepuestoId] = useState<number>(inventory[0]?.id_repuesto || 1);
  const [cantidadRepuesto, setCantidadRepuesto] = useState<number>(1);

  const [modalCierreTicket, setModalCierreTicket] = useState<Ticket | null>(null);
  const [solucionTecnica, setSolucionTecnica] = useState('');

  const myAssignedTickets = currentUser ? tickets.filter(t => t.id_tecnico === currentUser.id_usuario) : [];

  const handleStartExecution = (t: Ticket) => {
    updateTicketStatus(t.id_ticket, 'EN_EJECUCION');
  };

  const handleConfirmPause = () => {
    if (!modalPausaTicket) return;
    const motivoCompleto = detallePausa.trim() 
      ? `${motivoPausa} - ${detallePausa.trim()}` 
      : motivoPausa;
    
    updateTicketStatus(modalPausaTicket.id_ticket, 'PENDIENTE', motivoCompleto);
    setModalPausaTicket(null);
    setDetallePausa('');
  };

  const handleResumeExecution = (t: Ticket) => {
    updateTicketStatus(t.id_ticket, 'EN_EJECUCION');
  };

  const handleConfirmRepuesto = () => {
    if (!modalRepuestoTicket) return;
    imputeRepuesto(modalRepuestoTicket.id_ticket, Number(selectedRepuestoId), Number(cantidadRepuesto));
    alert('Repuesto imputado y descontado exitosamente de la bodega local.');
    setModalRepuestoTicket(null);
    setCantidadRepuesto(1);
  };

  const handleConfirmCierre = () => {
    if (!modalCierreTicket || !solucionTecnica.trim()) {
      alert('Por favor redacte el informe técnico de cierre y causa raíz.');
      return;
    }
    updateTicketStatus(modalCierreTicket.id_ticket, 'RESUELTO', undefined, solucionTecnica);
    setModalCierreTicket(null);
    setSolucionTecnica('');
  };

  return (
    <div className="space-y-6">
      
      {/* Header Consola Móvil */}
      <div className="bg-slate-900 border border-slate-800 p-5 rounded-xl">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <span className="text-[11px] font-medium text-cyan-400 uppercase tracking-wider">
              Ejecución en Terreno
            </span>
            <h1 className="text-xl font-bold text-white tracking-tight mt-0.5">Órdenes Asignadas</h1>
            <p className="text-xs text-slate-400 mt-1 max-w-2xl">
              Gestión operativa de órdenes de trabajo con soporte offline mediante almacenamiento local.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="bg-slate-950 px-3.5 py-2 rounded-lg border border-slate-800 text-xs space-y-0.5">
              <div><span className="text-slate-500">Técnico:</span> <span className="text-slate-200 font-medium">{currentUser?.nombre || 'Técnico'}</span></div>
              <div><span className="text-slate-500">Activas:</span> <span className="text-white font-medium">{myAssignedTickets.filter(t => t.estado !== 'RECEPCION_CONFORME' && t.estado !== 'RESUELTO').length} orden(es)</span></div>
            </div>
            {isOffline && (
              <div className="bg-amber-950/60 border border-amber-700/50 text-amber-300 px-3 py-2 rounded-lg text-xs flex items-center space-x-2">
                <WifiOff className="w-3.5 h-3.5" />
                <span className="font-medium">Modo Offline</span>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Lista de Órdenes de Trabajo */}
      <div className="space-y-4">
        {myAssignedTickets.length === 0 ? (
          <div className="bg-slate-900/60 border border-slate-800 rounded-2xl p-12 text-center text-slate-400">
            <Wrench className="w-12 h-12 text-slate-600 mx-auto mb-3" />
            <h3 className="text-base font-bold text-slate-300">No tienes órdenes de trabajo asignadas</h3>
            <p className="text-xs text-slate-500 mt-1 max-w-sm mx-auto">
              Las nuevas órdenes asignadas por la jefatura aparecerán automáticamente en tu hoja de ruta.
            </p>
          </div>
        ) : (
          myAssignedTickets.map(ticket => {
            const statusConfig = STATUS_LABELS[ticket.estado];
            const repuestosTicket = getRepuestosForTicket(ticket.id_ticket);

            return (
              <div 
                key={ticket.id_ticket}
                className="bg-slate-900/90 border border-slate-800 rounded-2xl p-5 shadow-lg space-y-4 hover:border-slate-700 transition-all"
              >
                {/* Cabecera del Ticket */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-800 pb-3">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <span className="font-mono text-sm font-extrabold text-cyan-400 bg-cyan-950/60 px-2.5 py-1 rounded-lg border border-cyan-800/40">
                      {ticket.codigo_ticket}
                    </span>
                    <span className={`text-xs px-2.5 py-0.5 rounded-full font-bold border ${statusConfig.bg} ${statusConfig.text} ${statusConfig.border}`}>
                      {statusConfig.label}
                    </span>
                    <span className="text-xs font-semibold text-slate-400">
                      [{ticket.criticidad}]
                    </span>
                  </div>
                  <div className="flex items-center space-x-2 text-xs text-slate-400">
                    <Clock className="w-3.5 h-3.5 text-slate-500" />
                    <span>Límite SLA: <strong className="text-slate-200 font-mono">{new Date(ticket.fecha_limite_sla).toLocaleTimeString()}</strong></span>
                  </div>
                </div>

                {/* Contenido Principal */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
                  <div className="md:col-span-2 space-y-2">
                    <h3 className="text-sm font-bold text-white">{ticket.titulo}</h3>
                    <p className="text-slate-300 leading-relaxed">{ticket.descripcion}</p>
                    <div className="flex items-center space-x-2 text-slate-400 pt-1">
                      <MapPin className="w-3.5 h-3.5 text-rose-400 shrink-0" />
                      <span>{ticket.ubicacion_detalle}</span>
                    </div>
                  </div>

                  <div className="bg-slate-950/70 p-3.5 rounded-xl border border-slate-800/80 space-y-1.5 text-slate-400">
                    <div><strong>Servicio:</strong> {ticket.servicio_nombre}</div>
                    <div><strong>Activo:</strong> {ticket.activo_nombre}</div>
                    <div><strong>Solicitante:</strong> {ticket.solicitante_nombre}</div>
                    {ticket.en_pausa_sla && (
                      <div className="text-rose-400 font-semibold pt-1">
                        ⏸️ Temporizador SLA pausado legítimamente
                      </div>
                    )}
                  </div>
                </div>

                {/* Repuestos imputados al ticket */}
                {repuestosTicket.length > 0 && (
                  <div className="bg-slate-950/80 p-3.5 rounded-xl border border-slate-800 text-xs">
                    <div className="font-semibold text-slate-300 mb-2 flex items-center space-x-1.5">
                      <Package className="w-3.5 h-3.5 text-cyan-400" />
                      <span>Materiales e Insumos Imputados a esta Orden:</span>
                    </div>
                    <div className="space-y-1">
                      {repuestosTicket.map((rep, idx) => (
                        <div key={idx} className="flex justify-between text-slate-400 text-[11px]">
                          <span>{rep.cantidad_utilizada}x {rep.nombre_repuesto} ({rep.codigo_sku})</span>
                          <span className="text-cyan-300 font-mono font-bold">${(rep.cantidad_utilizada * rep.costo_unitario).toLocaleString()} CLP</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Botones de Control de Flujo Determinista */}
                <div className="pt-2 border-t border-slate-800 flex flex-wrap items-center justify-between gap-3">
                  
                  <button
                    onClick={() => setModalRepuestoTicket(ticket)}
                    disabled={ticket.estado === 'RESUELTO' || ticket.estado === 'RECEPCION_CONFORME'}
                    className="flex items-center space-x-1.5 px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 disabled:opacity-40 text-xs font-semibold text-slate-200 border border-slate-700 transition-colors cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5 text-cyan-400" />
                    <span>Imputar Repuesto / Insumo</span>
                  </button>

                  <div className="flex items-center space-x-2">
                    
                    {ticket.estado === 'ASIGNADO' && (
                      <button
                        onClick={() => handleStartExecution(ticket)}
                        className="flex items-center space-x-1.5 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold shadow-lg shadow-emerald-600/20 transition-all cursor-pointer"
                      >
                        <Play className="w-4 h-4 fill-white" />
                        <span>Iniciar Trabajo en Terreno</span>
                      </button>
                    )}

                    {ticket.estado === 'EN_EJECUCION' && (
                      <>
                        <button
                          onClick={() => setModalPausaTicket(ticket)}
                          className="flex items-center space-x-1.5 px-3 py-2 rounded-xl bg-amber-600 hover:bg-amber-500 text-white text-xs font-bold transition-all cursor-pointer"
                        >
                          <Pause className="w-3.5 h-3.5" />
                          <span>Pausar (Justificada)</span>
                        </button>

                        <button
                          onClick={() => setModalCierreTicket(ticket)}
                          className="flex items-center space-x-1.5 px-4 py-2 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-bold shadow-lg shadow-cyan-600/20 transition-all cursor-pointer"
                        >
                          <CheckCircle className="w-4 h-4" />
                          <span>Emitir Cierre y Resolver</span>
                        </button>
                      </>
                    )}

                    {ticket.estado === 'PENDIENTE' && (
                      <button
                        onClick={() => handleResumeExecution(ticket)}
                        className="flex items-center space-x-1.5 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold transition-all cursor-pointer"
                      >
                        <Play className="w-4 h-4 fill-white" />
                        <span>Reanudar Ejecución</span>
                      </button>
                    )}

                    {(ticket.estado === 'RESUELTO' || ticket.estado === 'RECEPCION_CONFORME') && (
                      <span className="text-xs text-slate-400 italic">
                        {ticket.estado === 'RESUELTO' 
                          ? 'En espera de firma y calificación del solicitante' 
                          : 'Orden auditada y cerrada formalmente'}
                      </span>
                    )}

                  </div>

                </div>

              </div>
            );
          })
        )}
      </div>

      {/* Modal Pausa Justificada */}
      {modalPausaTicket && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4">
          <div className="bg-slate-900 border border-slate-700 rounded-2xl p-6 max-w-md w-full shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <h3 className="text-base font-bold text-white flex items-center space-x-2">
                <Pause className="w-4 h-4 text-amber-400" />
                <span>Pausa Técnica Justificada (Congela SLA)</span>
              </h3>
              <button onClick={() => setModalPausaTicket(null)} className="text-slate-400 hover:text-white cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>

            <p className="text-xs text-slate-300 leading-relaxed">
              Para no penalizar su indicador de rendimiento (MTTR) ni el SLA operacional, seleccione el motivo legítimo de la interrupción en terreno:
            </p>

            <div className="space-y-3">
              <div>
                <label className="block text-xs font-bold text-slate-300 mb-1">Motivo Estandarizado</label>
                <select
                  value={motivoPausa}
                  onChange={e => setMotivoPausa(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-slate-100 focus:outline-none focus:border-cyan-500"
                >
                  <option value="Espera de repuestos específicos de bodega">Espera de repuestos específicos de bodega</option>
                  <option value="Permisos de acceso restringido o pabellón en uso">Permisos de acceso restringido o pabellón en uso</option>
                  <option value="Corte de energía / Desenergización de seguridad">Corte de energía / Desenergización de seguridad</option>
                  <option value="Condiciones climáticas / Obra civil previa">Condiciones climáticas / Obra civil previa</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-300 mb-1">Observación Adicional</label>
                <textarea
                  rows={2}
                  placeholder="Detalle los motivos específicos..."
                  value={detallePausa}
                  onChange={e => setDetallePausa(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-slate-100 placeholder-slate-500 focus:outline-none focus:border-cyan-500"
                />
              </div>
            </div>

            <div className="flex justify-end space-x-2 pt-2 border-t border-slate-800">
              <button
                onClick={() => setModalPausaTicket(null)}
                className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-slate-300 cursor-pointer"
              >
                Cancelar
              </button>
              <button
                onClick={handleConfirmPause}
                className="px-4 py-2 rounded-xl bg-amber-600 hover:bg-amber-500 text-xs font-bold text-white shadow-lg shadow-amber-600/20 cursor-pointer"
              >
                Confirmar Pausa Justificada
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal Imputar Repuesto */}
      {modalRepuestoTicket && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4">
          <div className="bg-slate-900 border border-slate-700 rounded-2xl p-6 max-w-md w-full shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <h3 className="text-base font-bold text-white flex items-center space-x-2">
                <Package className="w-4 h-4 text-cyan-400" />
                <span>Imputar Insumo de Bodega ({modalRepuestoTicket.codigo_ticket})</span>
              </h3>
              <button onClick={() => setModalRepuestoTicket(null)} className="text-slate-400 hover:text-white cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-3">
              <div>
                <label className="block text-xs font-bold text-slate-300 mb-1">Catálogo de Repuestos</label>
                <select
                  value={selectedRepuestoId}
                  onChange={e => setSelectedRepuestoId(Number(e.target.value))}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-slate-100 focus:outline-none focus:border-cyan-500"
                >
                  {inventory.map(item => (
                    <option key={item.id_repuesto} value={item.id_repuesto}>
                      {item.nombre_repuesto} - Stock: {item.stock_actual} {item.unidad_medida} (${item.costo_unitario.toLocaleString()} c/u)
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-300 mb-1">Cantidad Utilizada en Terreno</label>
                <input
                  type="number"
                  min={1}
                  max={20}
                  value={cantidadRepuesto}
                  onChange={e => setCantidadRepuesto(Number(e.target.value))}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-slate-100 focus:outline-none focus:border-cyan-500"
                />
              </div>
            </div>

            <div className="flex justify-end space-x-2 pt-2 border-t border-slate-800">
              <button
                onClick={() => setModalRepuestoTicket(null)}
                className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-slate-300 cursor-pointer"
              >
                Cancelar
              </button>
              <button
                onClick={handleConfirmRepuesto}
                className="px-4 py-2 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-xs font-bold text-white shadow-lg shadow-cyan-600/20 cursor-pointer"
              >
                Descontar de Bodega
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal Cierre Técnico */}
      {modalCierreTicket && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4">
          <div className="bg-slate-900 border border-slate-700 rounded-2xl p-6 max-w-md w-full shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <h3 className="text-base font-bold text-white flex items-center space-x-2">
                <FileText className="w-4 h-4 text-cyan-400" />
                <span>Informe Técnico de Cierre ({modalCierreTicket.codigo_ticket})</span>
              </h3>
              <button onClick={() => setModalCierreTicket(null)} className="text-slate-400 hover:text-white cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-300 mb-1">
                Diagnóstico de Causa Raíz y Acción Ejecutada *
              </label>
              <textarea
                rows={3}
                placeholder="Describa el trabajo realizado, pruebas operativas efectuadas y componentes reparados..."
                value={solucionTecnica}
                onChange={e => setSolucionTecnica(e.target.value)}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-slate-100 placeholder-slate-500 focus:outline-none focus:border-cyan-500"
                required
              />
            </div>

            <div className="flex justify-end space-x-2 pt-2 border-t border-slate-800">
              <button
                onClick={() => setModalCierreTicket(null)}
                className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-slate-300 cursor-pointer"
              >
                Cancelar
              </button>
              <button
                onClick={handleConfirmCierre}
                className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-xs font-bold text-white shadow-lg shadow-emerald-600/20 cursor-pointer"
              >
                Paso a Estado RESUELTO
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
};
