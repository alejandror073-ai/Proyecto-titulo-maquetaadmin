import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import { TicketCriticality, SLA_RULES } from '../types';
import {
  Send,
  Camera,
  MapPin,
  AlertTriangle,
  Clock,
  CheckCircle2,
  PlusCircle,
  HelpCircle,
  FileText
} from 'lucide-react';

export const SolicitanteView: React.FC = () => {
  const { currentTenant, currentUser, services, assets, createTicket, tickets } = useApp();

  const [idServicio, setIdServicio] = useState<number>(services[0]?.id_servicio || 1);
  const [idActivo, setIdActivo] = useState<number>(assets[0]?.id_activo || 1);
  const [titulo, setTitulo] = useState('');
  const [descripcion, setDescripcion] = useState('');
  const [criticidad, setCriticidad] = useState<TicketCriticality>('MEDIA');
  const [ubicacionDetalle, setUbicacionDetalle] = useState('');
  const [evidenciaFoto, setEvidenciaFoto] = useState<string | undefined>(undefined);
  const [lastCreated, setLastCreated] = useState<string | null>(null);

  const myTickets = currentUser ? tickets.filter(t => t.id_solicitante === currentUser.id_usuario) : [];

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!titulo.trim() || !descripcion.trim()) {
      alert('Por favor escribe el título y qué ocurrió.');
      return;
    }

    const created = createTicket({
      id_servicio: Number(idServicio),
      id_activo: Number(idActivo),
      titulo,
      descripcion,
      criticidad,
      ubicacion_detalle: ubicacionDetalle || 'Lugar no especificado',
      evidencia_foto: evidenciaFoto,
    });

    setLastCreated(created.codigo_ticket);
    setTitulo('');
    setDescripcion('');
    setUbicacionDetalle('');
    setEvidenciaFoto(undefined);
  };

  const handleSimulatePhoto = () => {
    setEvidenciaFoto('https://images.unsplash.com/photo-1581092160607-ee22621dd758?auto=format&fit=crop&w=600&q=80');
  };

  return (
    <div className="space-y-6">

      {/* Header Solicitante */}
      <div className="bg-slate-900 border border-slate-800 p-5 rounded-xl">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <span className="text-[11px] font-medium text-cyan-400 uppercase tracking-wider">
              Portal de Solicitudes
            </span>
            <h1 className="text-xl font-bold text-white tracking-tight mt-0.5">Nueva Solicitud de Mantenimiento</h1>
            <p className="text-xs text-slate-400 mt-1 max-w-2xl">
              Registra una falla o requerimiento técnico para asignarlo con seguimiento SLA en tiempo real.
            </p>
          </div>
          <div className="bg-slate-950 px-3.5 py-2.5 rounded-lg border border-slate-800 text-xs space-y-0.5 shrink-0">
            <div><span className="text-slate-500">Usuario:</span> <span className="text-slate-200 font-medium">{currentUser?.nombre || 'Operador'}</span></div>
            <div><span className="text-slate-500">Recinto:</span> <span className="text-cyan-400 font-medium">{currentTenant?.nombre_empresa?.split('(')[0] || 'Sin recinto'}</span></div>
          </div>
        </div>
      </div>

      {lastCreated && (
        <div className="bg-emerald-950/60 border border-emerald-500/50 p-4 rounded-xl flex items-center justify-between text-emerald-200 text-xs shadow-md">
          <div className="flex items-center space-x-2">
            <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />
            <span>¡Tu pedido <strong>{lastCreated}</strong> fue ingresado con éxito! Los técnicos ya pueden verlo en su celular.</span>
          </div>
          <button
            onClick={() => setLastCreated(null)}
            className="text-[11px] bg-emerald-900 hover:bg-emerald-800 text-emerald-100 px-3 py-1 rounded-lg cursor-pointer"
          >
            Entendido
          </button>
        </div>
      )}

      {/* Grid: Formulario (2 columnas) y Mis Pedidos (1 columna) */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">

        {/* Formulario de Ingreso Fácil */}
        <div className="lg:col-span-2 bg-slate-900/90 border border-slate-800 rounded-2xl p-6 shadow-xl space-y-5">
          <div className="border-b border-slate-800 pb-3">
            <h2 className="text-base font-bold text-white flex items-center space-x-2">
              <PlusCircle className="w-5 h-5 text-cyan-400" />
              <span>Ingresar una Solicitud de Reparación</span>
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">Explica brevemente el problema para mandar al técnico correcto.</p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">

            {/* Título de la falla */}
            <div>
              <label className="block text-xs font-bold text-slate-300 mb-1.5">
                1. ¿Qué falla o problema ocurre? *
              </label>
              <input
                type="text"
                placeholder="Ej: Aire acondicionado gotea agua / Luz de pasillo parpadea / Baño sin agua..."
                value={titulo}
                onChange={e => setTitulo(e.target.value)}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-2.5 text-xs text-slate-100 placeholder-slate-500 focus:outline-none focus:border-cyan-500"
                required
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">

              {/* Especialidad o Categoría */}
              <div>
                <label className="block text-xs font-bold text-slate-300 mb-1.5">
                  2. Tipo de problema
                </label>
                <select
                  value={idServicio}
                  onChange={e => setIdServicio(Number(e.target.value))}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2.5 text-xs text-slate-100 focus:outline-none focus:border-cyan-500 cursor-pointer"
                >
                  {services.map(s => (
                    <option key={s.id_servicio} value={s.id_servicio}>
                      {s.nombre_servicio}
                    </option>
                  ))}
                </select>
              </div>

              {/* Activo Afectado */}
              <div>
                <label className="block text-xs font-bold text-slate-300 mb-1.5">
                  3. Equipo o instalación
                </label>
                <select
                  value={idActivo}
                  onChange={e => setIdActivo(Number(e.target.value))}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2.5 text-xs text-slate-100 focus:outline-none focus:border-cyan-500 cursor-pointer"
                >
                  {assets.map(a => (
                    <option key={a.id_activo} value={a.id_activo}>
                      {a.nombre_activo}
                    </option>
                  ))}
                </select>
              </div>

            </div>

            {/* Ubicación física precisa */}
            <div>
              <label className="block text-xs font-bold text-slate-300 mb-1.5 flex items-center space-x-1.5">
                <MapPin className="w-3.5 h-3.5 text-rose-400" />
                <span>4. ¿En qué sala, piso o sector está? *</span>
              </label>
              <input
                type="text"
                placeholder="Ej: Piso 2, Box 302, al lado de enfermería..."
                value={ubicacionDetalle}
                onChange={e => setUbicacionDetalle(e.target.value)}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-2.5 text-xs text-slate-100 placeholder-slate-500 focus:outline-none focus:border-cyan-500"
                required
              />
            </div>

            {/* Selector de Criticidad Fácil */}
            <div>
              <label className="block text-xs font-bold text-slate-300 mb-2 flex items-center space-x-1.5">
                <AlertTriangle className="w-3.5 h-3.5 text-amber-400" />
                <span>5. ¿Qué tan urgente es? (Tiempo máximo de arreglo)</span>
              </label>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {(['CRITICA', 'ALTA', 'MEDIA', 'BAJA'] as TicketCriticality[]).map(crit => {
                  const rule = SLA_RULES[crit];
                  const isSelected = criticidad === crit;
                  return (
                    <button
                      type="button"
                      key={crit}
                      onClick={() => setCriticidad(crit)}
                      className={`p-3 rounded-xl border text-left transition-all cursor-pointer ${isSelected
                          ? 'border-cyan-500 bg-cyan-950/50 shadow-md shadow-cyan-500/20'
                          : 'border-slate-800 bg-slate-950 hover:border-slate-700'
                        }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className={`text-xs font-extrabold ${crit === 'CRITICA' ? 'text-rose-400' :
                            crit === 'ALTA' ? 'text-amber-400' :
                              crit === 'MEDIA' ? 'text-blue-400' : 'text-slate-400'
                          }`}>
                          {crit === 'CRITICA' ? '🚨 Muy Urgente' :
                            crit === 'ALTA' ? '⚠️ Alta' :
                              crit === 'MEDIA' ? '🟡 Normal' : '🟢 Puede esperar'}
                        </span>
                      </div>
                      <div className="text-sm font-black text-white mt-1">
                        Hasta {rule.horas} horas
                      </div>
                      <p className="text-[10px] text-slate-400 mt-0.5 line-clamp-2">
                        {rule.descripcion}
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Detalle extendido de la falla */}
            <div>
              <label className="block text-xs font-bold text-slate-300 mb-1.5">
                6. Explica con tus palabras qué pasa *
              </label>
              <textarea
                rows={3}
                placeholder="Por ejemplo: El aire dejó de enfriar y sale olor a quemado, hace mucho calor en la sala..."
                value={descripcion}
                onChange={e => setDescripcion(e.target.value)}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-2.5 text-xs text-slate-100 placeholder-slate-500 focus:outline-none focus:border-cyan-500 leading-relaxed"
                required
              />
            </div>

            {/* Foto de evidencia */}
            <div>
              <label className="block text-xs font-bold text-slate-300 mb-2 flex items-center space-x-1.5">
                <Camera className="w-3.5 h-3.5 text-cyan-400" />
                <span>7. Foto del problema (opcional)</span>
              </label>
              <div className="flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={handleSimulatePhoto}
                  className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs text-slate-200 font-semibold flex items-center space-x-2 transition-colors cursor-pointer"
                >
                  <Camera className="w-4 h-4 text-cyan-400" />
                  <span>{evidenciaFoto ? 'Cambiar Foto' : 'Tomar / Adjuntar Foto'}</span>
                </button>
                {evidenciaFoto && (
                  <span className="text-xs text-emerald-400 font-semibold flex items-center space-x-1">
                    <CheckCircle2 className="w-4 h-4" />
                    <span>Foto lista para enviar</span>
                  </span>
                )}
              </div>
              {evidenciaFoto && (
                <div className="mt-3 relative w-48 h-28 rounded-xl overflow-hidden border border-slate-700 shadow-md">
                  <img src={evidenciaFoto} alt="Evidencia" className="w-full h-full object-cover" />
                </div>
              )}
            </div>

            {/* Botón Enviar */}
            <div className="pt-2">
              <button
                type="submit"
                className="w-full bg-gradient-to-r from-cyan-600 via-blue-600 to-indigo-600 hover:from-cyan-500 hover:to-indigo-500 text-white font-black py-3.5 px-6 rounded-xl flex items-center justify-center space-x-2 shadow-lg shadow-cyan-600/25 transition-all cursor-pointer text-sm"
              >
                <Send className="w-4 h-4" />
                <span>Enviar Solicitud a Mantención</span>
              </button>
            </div>

          </form>
        </div>

        {/* Resumen Histórico del Solicitante */}
        <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-6 shadow-xl space-y-4">
          <div className="border-b border-slate-800 pb-3">
            <h2 className="text-base font-bold text-white">Tus Pedidos Realizados</h2>
            <p className="text-xs text-slate-400 mt-0.5">Mira aquí en qué estado va tu arreglo.</p>
          </div>

          <div className="space-y-3 max-h-[520px] overflow-y-auto pr-1">
            {myTickets.length === 0 ? (
              <div className="text-center py-12 text-slate-500 text-xs">
                Aún no has hecho ningún reporte. ¡Prueba haciendo uno arriba!
              </div>
            ) : (
              myTickets.map(ticket => (
                <div
                  key={ticket.id_ticket}
                  className="p-3.5 rounded-xl bg-slate-950 border border-slate-800 hover:border-slate-700 transition-all text-xs space-y-2 shadow-sm"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-mono font-bold text-cyan-400">
                      {ticket.codigo_ticket}
                    </span>
                    <span className="px-2 py-0.5 rounded-full font-bold text-[10px] bg-slate-800 text-slate-300">
                      {ticket.estado === 'INGRESADO' ? 'Recibido' :
                        ticket.estado === 'EN_EJECUCION' ? 'En Reparación' :
                          ticket.estado === 'RESUELTO' ? 'Listo para tu firma' :
                            ticket.estado === 'RECEPCION_CONFORME' ? 'Cerrado y Aprobado' : ticket.estado}
                    </span>
                  </div>
                  <div className="font-semibold text-slate-200 line-clamp-2 leading-snug">
                    {ticket.titulo}
                  </div>
                  <div className="flex items-center justify-between text-[11px] text-slate-400 pt-2 border-t border-slate-800/80">
                    <span className="truncate">{ticket.ubicacion_detalle}</span>
                    <span className="text-slate-500 font-mono shrink-0 ml-2">
                      {new Date(ticket.fecha_creacion).toLocaleDateString()}
                    </span>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

      </div>

    </div>
  );
};
