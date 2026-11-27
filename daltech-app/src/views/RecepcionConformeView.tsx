import React, { useRef, useState } from 'react';
import { useApp } from '../context/AppContext';
import { Ticket } from '../types';
import { 
  CheckCircle, 
  PenTool, 
  Star, 
  Lock, 
  RotateCcw, 
  Check, 
  Calendar, 
  MapPin, 
  UserCheck,
  Building2,
  Clock,
  Sparkles,
  ShieldCheck,
  FileText
} from 'lucide-react';

export const RecepcionConformeView: React.FC = () => {
  const { tickets, updateTicketStatus, currentUser } = useApp();

  // Filtrar los tickets en estado RESUELTO que requieren firma del solicitante
  const resolvedTickets = tickets.filter(t => t.estado === 'RESUELTO');
  const [selectedTicket, setSelectedTicket] = useState<Ticket | null>(resolvedTickets[0] || null);

  // Formulario de Conformidad
  const [csatRating, setCsatRating] = useState<number>(10);
  const [observacion, setObservacion] = useState('');
  const [hasDrawnSignature, setHasDrawnSignature] = useState(false);

  // Canvas para firma digital
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [isDrawing, setIsDrawing] = useState(false);

  const startDrawing = (e: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>) => {
    setIsDrawing(true);
    setHasDrawnSignature(true);
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const rect = canvas.getBoundingClientRect();
    const x = ('clientX' in e ? e.clientX : e.touches[0].clientX) - rect.left;
    const y = ('clientY' in e ? e.clientY : e.touches[0].clientY) - rect.top;

    ctx.strokeStyle = '#38bdf8'; // Cyan color
    ctx.lineWidth = 2.5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x, y);
  };

  const draw = (e: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>) => {
    if (!isDrawing) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const rect = canvas.getBoundingClientRect();
    const x = ('clientX' in e ? e.clientX : e.touches[0].clientX) - rect.left;
    const y = ('clientY' in e ? e.clientY : e.touches[0].clientY) - rect.top;

    ctx.lineTo(x, y);
    ctx.stroke();
  };

  const stopDrawing = () => {
    setIsDrawing(false);
  };

  const clearSignature = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    setHasDrawnSignature(false);
  };

  const handleFinalizarCierre = () => {
    if (!selectedTicket) return;
    if (!hasDrawnSignature) {
      alert('Por favor estampe su firma digital sobre el panel interactivo.');
      return;
    }

    const canvas = canvasRef.current;
    const signatureBase64 = canvas ? canvas.toDataURL('image/png') : undefined;

    updateTicketStatus(
      selectedTicket.id_ticket,
      'RECEPCION_CONFORME',
      undefined,
      undefined,
      csatRating,
      signatureBase64,
      observacion || 'Aprobado sin observaciones adicionales.'
    );

    alert(`¡Orden ${selectedTicket.codigo_ticket} auditada y cerrada formalmente con calificación CSAT ${csatRating}/10!`);
    setSelectedTicket(null);
    clearSignature();
    setObservacion('');
  };

  return (
    <div className="space-y-6">
      
      {/* Header */}
      <div className="bg-slate-900 border border-slate-800 p-5 rounded-xl">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <span className="text-[11px] font-medium text-cyan-400 uppercase tracking-wider">
              Cierre y Conformidad
            </span>
            <h1 className="text-2xl font-black text-white tracking-tight">Recepción Conforme y Firma Digital</h1>
            <p className="text-xs text-slate-300 mt-1 max-w-2xl leading-relaxed">
              Garantiza que ningún trabajo se dé por cerrado verbalmente. El solicitante califica la calidad del servicio (escala CSAT de 1 a 10) y firma en pantalla para sellar de forma inmutable el registro.
            </p>
          </div>
          <div className="bg-slate-950/80 px-4 py-2.5 rounded-xl border border-slate-800 text-xs flex items-center space-x-3 shrink-0">
            <span className="text-slate-400">Por validar:</span>
            <span className="font-mono font-bold text-sm text-cyan-400 bg-cyan-950 px-2.5 py-0.5 rounded-lg border border-cyan-800">
              {resolvedTickets.length} pendiente(s)
            </span>
          </div>
        </div>
      </div>

      {resolvedTickets.length === 0 ? (
        <div className="bg-slate-900/60 border border-slate-800 rounded-2xl p-12 text-center text-slate-400 space-y-3">
          <CheckCircle className="w-12 h-12 text-emerald-500 mx-auto" />
          <h3 className="text-base font-bold text-slate-200">No hay tickets pendientes de Recepción Conforme</h3>
          <p className="text-xs text-slate-500 max-w-md mx-auto leading-relaxed">
            Todas las órdenes resueltas ya cuentan con firma digital y evaluación CSAT, o los técnicos aún se encuentran en fase de faena técnica.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
          
          {/* Selector de Ticket Resuelto */}
          <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-5 shadow-xl space-y-3">
            <div className="border-b border-slate-800 pb-3">
              <h3 className="text-sm font-bold text-white flex items-center space-x-2">
                <Clock className="w-4 h-4 text-cyan-400" />
                <span>Órdenes en Espera de Validación</span>
              </h3>
              <p className="text-[11px] text-slate-400 mt-0.5">Selecciona el ticket para auditar y rubricar.</p>
            </div>

            <div className="space-y-2.5 max-h-[500px] overflow-y-auto pr-1">
              {resolvedTickets.map(ticket => (
                <button
                  key={ticket.id_ticket}
                  onClick={() => {
                    setSelectedTicket(ticket);
                    clearSignature();
                  }}
                  className={`w-full p-3.5 rounded-xl text-left border transition-all cursor-pointer ${
                    selectedTicket?.id_ticket === ticket.id_ticket
                      ? 'bg-cyan-950/40 border-cyan-500 shadow-md shadow-cyan-500/10'
                      : 'bg-slate-950/80 border-slate-800 hover:border-slate-700'
                  }`}
                >
                  <div className="flex items-center justify-between text-xs mb-1.5">
                    <span className="font-mono font-bold text-cyan-400">{ticket.codigo_ticket}</span>
                    <span className="text-[10px] bg-cyan-950 text-cyan-300 border border-cyan-800/60 px-2 py-0.5 rounded-md font-bold">
                      RESUELTO
                    </span>
                  </div>
                  <div className="font-bold text-white text-xs line-clamp-1">{ticket.titulo}</div>
                  <div className="text-[11px] text-slate-400 mt-1.5 flex items-center justify-between border-t border-slate-800/80 pt-1.5">
                    <span>👷 {ticket.tecnico_nombre}</span>
                    <span className="text-slate-500 font-mono">{ticket.criticidad}</span>
                  </div>
                </button>
              ))}
            </div>
          </div>

          {/* Formulario de Firma y Calificación */}
          {selectedTicket && (
            <div className="lg:col-span-2 bg-slate-900/90 border border-slate-800 rounded-2xl p-6 shadow-xl space-y-5">
              
              {/* Resumen del trabajo técnico realizado */}
              <div className="bg-slate-950 p-4 rounded-xl border border-slate-800 space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-2">
                  <div className="flex items-center space-x-2">
                    <span className="font-mono font-extrabold text-cyan-400 text-sm">{selectedTicket.codigo_ticket}</span>
                    <span className="text-xs font-semibold text-slate-400">[{selectedTicket.servicio_nombre}]</span>
                  </div>
                  <span className="text-xs text-slate-400">Activo: <strong className="text-slate-200">{selectedTicket.activo_nombre}</strong></span>
                </div>
                <h4 className="text-sm font-bold text-white">{selectedTicket.titulo}</h4>
                <div className="p-3 bg-slate-900/80 rounded-xl text-xs text-slate-300 border border-slate-800 leading-relaxed">
                  <strong className="text-cyan-400 block mb-1">Informe Técnico de Cierre Emitido:</strong>
                  {selectedTicket.solucion_tecnica || 'El técnico completó los trabajos de reparación satisfactoriamente.'}
                </div>
              </div>

              {/* Calificación de Calidad Percibida (1 a 10) CSAT */}
              <div>
                <label className="block text-xs font-bold text-slate-300 mb-2 flex items-center space-x-2">
                  <Star className="w-4 h-4 text-amber-400" />
                  <span>Calificación de Conformidad del Servicio (Escala CSAT 1 a 10) *</span>
                </label>
                <div className="grid grid-cols-5 sm:grid-cols-10 gap-1.5 sm:gap-2">
                  {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map(val => (
                    <button
                      key={val}
                      type="button"
                      onClick={() => setCsatRating(val)}
                      className={`py-2 rounded-xl text-xs font-black transition-all cursor-pointer ${
                        csatRating >= val 
                          ? 'bg-amber-500 text-slate-950 shadow-md shadow-amber-500/20' 
                          : 'bg-slate-950 border border-slate-800 text-slate-400 hover:bg-slate-800'
                      }`}
                    >
                      {val}
                    </button>
                  ))}
                </div>
                <div className="flex justify-between text-[11px] text-slate-500 mt-1.5 px-1 font-medium">
                  <span>1 = Muy Insatisfecho</span>
                  <span>10 = Máxima Conformidad</span>
                </div>
              </div>

              {/* Observación del solicitante */}
              <div>
                <label className="block text-xs font-bold text-slate-300 mb-1.5">
                  Observaciones o Comentarios de Recepción
                </label>
                <input
                  type="text"
                  placeholder="Ej: Trabajos verificados en terreno, recinto operativo y limpio..."
                  value={observacion}
                  onChange={e => setObservacion(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-2.5 text-xs text-slate-100 placeholder-slate-500 focus:outline-none focus:border-cyan-500"
                />
              </div>

              {/* Panel de Firma Digital Interactiva HTML5 Canvas */}
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="text-xs font-bold text-slate-300 flex items-center space-x-1.5">
                    <PenTool className="w-3.5 h-3.5 text-cyan-400" />
                    <span>Firma Digital en Pantalla (Mouse o Pantalla Táctil) *</span>
                  </label>
                  <button
                    type="button"
                    onClick={clearSignature}
                    className="text-[11px] text-slate-400 hover:text-rose-400 flex items-center space-x-1 transition-colors cursor-pointer"
                  >
                    <RotateCcw className="w-3 h-3" />
                    <span>Limpiar Firma</span>
                  </button>
                </div>

                <div className="border border-slate-700/80 rounded-2xl bg-slate-950 overflow-hidden relative shadow-inner">
                  <canvas
                    ref={canvasRef}
                    width={500}
                    height={140}
                    onMouseDown={startDrawing}
                    onMouseMove={draw}
                    onMouseUp={stopDrawing}
                    onMouseLeave={stopDrawing}
                    onTouchStart={startDrawing}
                    onTouchMove={draw}
                    onTouchEnd={stopDrawing}
                    className="w-full h-36 cursor-crosshair touch-none"
                  />
                  {!hasDrawnSignature && (
                    <div className="absolute inset-0 flex items-center justify-center pointer-events-none text-slate-600 text-xs italic">
                      Dibuje o estampe su firma digital aquí...
                    </div>
                  )}
                </div>
              </div>

              {/* Botón de Cierre Inmutable */}
              <button
                type="button"
                onClick={handleFinalizarCierre}
                className="w-full bg-gradient-to-r from-emerald-600 to-cyan-600 hover:from-emerald-500 hover:to-cyan-500 text-white font-black py-3 px-6 rounded-xl flex items-center justify-center space-x-2 shadow-lg shadow-emerald-600/20 transition-all cursor-pointer"
              >
                <Lock className="w-4 h-4" />
                <span>Validar Recepción Conforme y Congelar Registro</span>
              </button>

            </div>
          )}

        </div>
      )}

    </div>
  );
};
