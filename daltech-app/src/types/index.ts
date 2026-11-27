// Tipos definidos en los Informes de Título D.A.L. Tech (Modelo de Datos, 7 Estados, SLAs y KPIs)

export type UserRole = 'SOLICITANTE' | 'TECNICO' | 'JEFATURA';

export interface Tenant {
  id_tenant: number;
  nombre_empresa: string;
  rut_empresa: string;
  plan_suscripcion: string;
}

export interface User {
  id_usuario: number;
  nombre: string;
  email: string;
  id_rol: number;
  rol: UserRole;
  id_tenant: number;
  cargo?: string;
  avatar?: string;
}

export type TicketStatus = 
  | 'INGRESADO'
  | 'EN_REVISION'
  | 'ASIGNADO'
  | 'EN_EJECUCION'
  | 'PENDIENTE'
  | 'RESUELTO'
  | 'RECEPCION_CONFORME';

export type TicketCriticality = 'CRITICA' | 'ALTA' | 'MEDIA' | 'BAJA';

export interface ServiceCategory {
  id_servicio: number;
  id_tenant: number;
  nombre_servicio: string;
  descripcion: string;
  icono?: string;
}

export interface Asset {
  id_activo: number;
  id_tenant: number;
  nombre_activo: string;
  n_serie: string;
  ubicacion: string;
}

export interface InventoryItem {
  id_repuesto: number;
  id_tenant: number;
  codigo_sku: string;
  nombre_repuesto: string;
  categoria: string;
  stock_actual: number;
  stock_minimo: number;
  costo_unitario: number;
  unidad_medida: string;
}

export interface TicketRepuesto {
  id_ticket_repuesto: number;
  id_ticket: number;
  id_repuesto: number;
  codigo_sku: string;
  nombre_repuesto: string;
  cantidad_utilizada: number;
  costo_unitario: number;
  fecha_imputacion: string;
}

export interface StatusHistory {
  id_historial: number;
  id_ticket: number;
  estado_anterior: TicketStatus | 'CREACION';
  estado_nuevo: TicketStatus;
  fecha_cambio: string;
  motivo_pausa?: string;
  usuario_responsable: string;
  comentario?: string;
}

export interface Ticket {
  id_ticket: number;
  id_tenant: number;
  id_servicio: number;
  id_solicitante: number;
  id_tecnico: number | null;
  id_activo: number;
  
  codigo_ticket: string; // ej: TK-2026-0845
  titulo: string;
  descripcion: string;
  criticidad: TicketCriticality;
  estado: TicketStatus;
  ubicacion_detalle: string;
  evidencia_foto?: string; // base64 o url
  
  fecha_creacion: string;
  fecha_limite_sla: string; // calculada según criticidad
  sla_horas_limite: number;
  en_pausa_sla: boolean;
  tiempo_pausado_ms: number;
  ultimo_cambio_estado: string;

  // Cierre y Conformidad
  solucion_tecnica?: string;
  firma_digital?: string; // Base64
  calificacion_csat?: number; // 1 a 10
  observaciones_cierre?: string;
  fecha_cierre?: string;

  // Datos cruzados para UI
  solicitante_nombre?: string;
  tecnico_nombre?: string;
  servicio_nombre?: string;
  activo_nombre?: string;
}

export interface SLARule {
  criticidad: TicketCriticality;
  horas: number;
  descripcion: string;
}

export const SLA_RULES: Record<TicketCriticality, SLARule> = {
  CRITICA: { criticidad: 'CRITICA', horas: 2, descripcion: 'Atención inmediata máxima en 2 horas' },
  ALTA: { criticidad: 'ALTA', horas: 8, descripcion: 'Atención prioritaria máxima en 8 horas' },
  MEDIA: { criticidad: 'MEDIA', horas: 24, descripcion: 'Resolución estándar en 24 horas' },
  BAJA: { criticidad: 'BAJA', horas: 72, descripcion: 'Atención programada máxima en 72 horas' },
};

export const STATUS_LABELS: Record<TicketStatus, { label: string; bg: string; text: string; border: string }> = {
  INGRESADO: { label: 'Ingresado', bg: 'bg-blue-500/10', text: 'text-blue-400', border: 'border-blue-500/30' },
  EN_REVISION: { label: 'En Revisión', bg: 'bg-purple-500/10', text: 'text-purple-400', border: 'border-purple-500/30' },
  ASIGNADO: { label: 'Asignado', bg: 'bg-amber-500/10', text: 'text-amber-400', border: 'border-amber-500/30' },
  EN_EJECUCION: { label: 'En Ejecución', bg: 'bg-emerald-500/10', text: 'text-emerald-400', border: 'border-emerald-500/30' },
  PENDIENTE: { label: 'Pendiente (Pausa)', bg: 'bg-rose-500/10', text: 'text-rose-400', border: 'border-rose-500/30' },
  RESUELTO: { label: 'Resuelto', bg: 'bg-cyan-500/10', text: 'text-cyan-400', border: 'border-cyan-500/30' },
  RECEPCION_CONFORME: { label: 'Recepción Conforme', bg: 'bg-emerald-500/20', text: 'text-emerald-300', border: 'border-emerald-500/50' },
};

