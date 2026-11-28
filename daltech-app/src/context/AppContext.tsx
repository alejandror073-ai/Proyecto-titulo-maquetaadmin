import React, { createContext, useContext, useState, useEffect, useRef } from 'react';
import { 
  Tenant, 
  User, 
  Ticket, 
  TicketStatus, 
  ServiceCategory, 
  Asset, 
  InventoryItem, 
  TicketRepuesto, 
  StatusHistory, 
  SLA_RULES 
} from '../types';
import { 
  INITIAL_TENANTS, 
  INITIAL_USERS, 
  INITIAL_SERVICES, 
  INITIAL_ASSETS, 
  INITIAL_INVENTORY, 
  INITIAL_TICKETS 
} from '../data/initialData';
import { getSecurityState, logout as securityLogout } from '../services/securityService';
import type { LoginAttempt } from '../types/security';
import { INITIAL_SERVERS, INITIAL_ORG_CONNECTIONS } from '../data/networkData';
import type { ServerNode, OrgConnection, ServerStatus, ConnectionProtocol, ServerRole } from '../types/network';
import { checkServer, cleanBaseUrl } from '../services/monitorService';

interface AppContextType {
  // Theme
  theme: 'light' | 'dark';
  toggleTheme: () => void;

  // Auth & Security
  isAuthenticated: boolean;
  authEmail: string | null;
  lastLoginAttempt: LoginAttempt | null;
  loginSuccess: (email: string, attempt: LoginAttempt) => void;
  logout: () => void;
  clearLoginToast: () => void;

  // Tenant & User
  currentTenant: Tenant | null;
  currentUser: User | null;
  tenants: Tenant[];
  users: User[];
  setCurrentTenant: (t: Tenant) => void;
  setCurrentUser: (u: User) => void;

  // Domain state
  tickets: Ticket[];
  services: ServiceCategory[];
  assets: Asset[];
  inventory: InventoryItem[];
  ticketRepuestos: TicketRepuesto[];
  history: StatusHistory[];
  
  // Offline indicator & sync simulation
  isOffline: boolean;
  toggleOffline: () => void;
  offlineQueueLength: number;
  syncOfflineData: () => void;

  // Actions
  createTicket: (data: Partial<Ticket>) => Ticket;
  updateTicketStatus: (
    ticketId: number, 
    newStatus: TicketStatus, 
    motivoPausa?: string, 
    solucionTecnica?: string,
    calificacion?: number,
    firmaDigital?: string,
    observacion?: string
  ) => void;
  assignTicket: (ticketId: number, tecnicoId: number) => void;
  imputeRepuesto: (ticketId: number, repuestoId: number, cantidad: number) => void;
  getRepuestosForTicket: (ticketId: number) => TicketRepuesto[];
  getHistoryForTicket: (ticketId: number) => StatusHistory[];
  getTecnicoActiveTicketsCount: (tecnicoId: number) => number;
  
  // ERP Export
  exportERPData: (format: 'csv' | 'json') => void;
  resetAllData: () => void;

  // Network & Multi-Organization Orchestration
  servers: ServerNode[];
  orgConnections: OrgConnection[];
  addOrganization: (nombre: string, rut: string, plan: string, serverIp: string, region: string, monitorUrl?: string, monitorKey?: string) => void;
  addServerNode: (tenantId: number, name: string, role: ServerRole, region: string, ip: string, endpoint: string) => void;
  toggleServerStatus: (serverId: string) => void;
  pingAllServers: () => void;
  addOrgConnection: (sourceTenantId: number, targetTenantId: number, protocol: ConnectionProtocol, bandwidthMbps: number) => void;
  toggleOrgConnection: (connId: string) => void;
}

const AppContext = createContext<AppContextType | undefined>(undefined);

const STORAGE_KEYS = {
  TENANTS: 'daltech_tenants',
  USERS: 'daltech_users',
  CURRENT_TENANT_ID: 'daltech_current_tenant_id',
  CURRENT_USER_ID: 'daltech_current_user_id',
  TICKETS: 'daltech_tickets',
  SERVICES: 'daltech_services',
  ASSETS: 'daltech_assets',
  INVENTORY: 'daltech_inventory',
  TICKET_REPUESTOS: 'daltech_ticket_repuestos',
  HISTORY: 'daltech_status_history',
  OFFLINE_QUEUE: 'daltech_offline_queue',
  SERVERS: 'daltech_servers',
  ORG_CONNECTIONS: 'daltech_org_connections',
};

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  // Limpieza única de datos demo antiguos (Hospital Regional, etc.)
  useState(() => {
    if (!localStorage.getItem('daltech_clean_v2')) {
      [
        'daltech_tenants',
        'daltech_users',
        'daltech_current_tenant_id',
        'daltech_current_user_id',
        'daltech_tickets',
        'daltech_services',
        'daltech_assets',
        'daltech_inventory',
        'daltech_ticket_repuestos',
        'daltech_status_history',
        'daltech_offline_queue',
        'daltech_servers',
        'daltech_org_connections',
      ].forEach(k => localStorage.removeItem(k));
      localStorage.setItem('daltech_clean_v2', '1');
    }
  });

  // Theme (Claro / Oscuro)
  const [theme, setTheme] = useState<'light' | 'dark'>(() => {
    const saved = localStorage.getItem('daltech_theme');
    return saved === 'dark' ? 'dark' : 'light';
  });

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    localStorage.setItem('daltech_theme', theme);
  }, [theme]);

  const toggleTheme = () => setTheme(prev => (prev === 'dark' ? 'light' : 'dark'));

  // Auth & Security state
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(() => getSecurityState().isAuthenticated);
  const [authEmail, setAuthEmail] = useState<string | null>(() => getSecurityState().currentUserEmail);
  const [lastLoginAttempt, setLastLoginAttempt] = useState<LoginAttempt | null>(null);

  const loginSuccess = (email: string, attempt: LoginAttempt) => {
    setIsAuthenticated(true);
    setAuthEmail(email);
    setLastLoginAttempt(attempt);
  };

  const logout = () => {
    securityLogout();
    setIsAuthenticated(false);
    setAuthEmail(null);
    setLastLoginAttempt(null);
  };

  const clearLoginToast = () => setLastLoginAttempt(null);

  // Load initial from localStorage or defaults
  const [tenants, setTenants] = useState<Tenant[]>(() => {
    const saved = localStorage.getItem(STORAGE_KEYS.TENANTS);
    return saved ? JSON.parse(saved) : INITIAL_TENANTS;
  });

  const [servers, setServers] = useState<ServerNode[]>(() => {
    const saved = localStorage.getItem(STORAGE_KEYS.SERVERS);
    return saved ? JSON.parse(saved) : INITIAL_SERVERS;
  });

  const [orgConnections, setOrgConnections] = useState<OrgConnection[]>(() => {
    const saved = localStorage.getItem(STORAGE_KEYS.ORG_CONNECTIONS);
    return saved ? JSON.parse(saved) : INITIAL_ORG_CONNECTIONS;
  });

  const [users] = useState<User[]>(() => {
    const saved = localStorage.getItem(STORAGE_KEYS.USERS);
    return saved ? JSON.parse(saved) : INITIAL_USERS;
  });

  const [currentTenant, setCurrentTenantState] = useState<Tenant | null>(() => {
    const savedId = localStorage.getItem(STORAGE_KEYS.CURRENT_TENANT_ID);
    const found = tenants.find(t => t.id_tenant === Number(savedId));
    return found || tenants[0] || null;
  });

  const [currentUser, setCurrentUserState] = useState<User | null>(() => {
    const savedId = localStorage.getItem(STORAGE_KEYS.CURRENT_USER_ID);
    const found = users.find(u => u.id_usuario === Number(savedId));
    return found || users[0] || null;
  });

  const [tickets, setTickets] = useState<Ticket[]>(() => {
    const saved = localStorage.getItem(STORAGE_KEYS.TICKETS);
    return saved ? JSON.parse(saved) : INITIAL_TICKETS;
  });

  const [services] = useState<ServiceCategory[]>(() => {
    const saved = localStorage.getItem(STORAGE_KEYS.SERVICES);
    return saved ? JSON.parse(saved) : INITIAL_SERVICES;
  });

  const [assets] = useState<Asset[]>(() => {
    const saved = localStorage.getItem(STORAGE_KEYS.ASSETS);
    return saved ? JSON.parse(saved) : INITIAL_ASSETS;
  });

  const [inventory, setInventory] = useState<InventoryItem[]>(() => {
    const saved = localStorage.getItem(STORAGE_KEYS.INVENTORY);
    return saved ? JSON.parse(saved) : INITIAL_INVENTORY;
  });

  const [ticketRepuestos, setTicketRepuestos] = useState<TicketRepuesto[]>(() => {
    const saved = localStorage.getItem(STORAGE_KEYS.TICKET_REPUESTOS);
    return saved ? JSON.parse(saved) : [];
  });

  const [history, setHistory] = useState<StatusHistory[]>(() => {
    const saved = localStorage.getItem(STORAGE_KEYS.HISTORY);
    return saved ? JSON.parse(saved) : [];
  });

  // Offline Simulation State
  const [isOffline, setIsOffline] = useState<boolean>(false);
  const [offlineQueue, setOfflineQueue] = useState<any[]>(() => {
    const saved = localStorage.getItem(STORAGE_KEYS.OFFLINE_QUEUE);
    return saved ? JSON.parse(saved) : [];
  });

  // Sync state to LocalStorage
  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.TICKETS, JSON.stringify(tickets));
  }, [tickets]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.INVENTORY, JSON.stringify(inventory));
  }, [inventory]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.TICKET_REPUESTOS, JSON.stringify(ticketRepuestos));
  }, [ticketRepuestos]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.HISTORY, JSON.stringify(history));
  }, [history]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.OFFLINE_QUEUE, JSON.stringify(offlineQueue));
  }, [offlineQueue]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.TENANTS, JSON.stringify(tenants));
  }, [tenants]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.SERVERS, JSON.stringify(servers));
  }, [servers]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.ORG_CONNECTIONS, JSON.stringify(orgConnections));
  }, [orgConnections]);

  const setCurrentTenant = (t: Tenant) => {
    setCurrentTenantState(t);
    localStorage.setItem(STORAGE_KEYS.CURRENT_TENANT_ID, String(t.id_tenant));
    // Also auto-switch user to someone in that tenant
    const userInTenant = users.find(u => u.id_tenant === t.id_tenant);
    if (userInTenant) {
      setCurrentUser(userInTenant);
    }
  };

  const setCurrentUser = (u: User) => {
    setCurrentUserState(u);
    localStorage.setItem(STORAGE_KEYS.CURRENT_USER_ID, String(u.id_usuario));
  };

  const toggleOffline = () => {
    setIsOffline(prev => !prev);
  };

  const syncOfflineData = () => {
    if (offlineQueue.length === 0) return;
    // Process offline queue items
    setOfflineQueue([]);
    alert(`¡Sincronización completada con éxito! Se sincronizaron ${offlineQueue.length} acciones locales con el servidor Cloud.`);
  };

  const getTecnicoActiveTicketsCount = (tecnicoId: number): number => {
    return tickets.filter(t => 
      t.id_tecnico === tecnicoId && 
      t.estado !== 'RESUELTO' && 
      t.estado !== 'RECEPCION_CONFORME'
    ).length;
  };

  const createTicket = (data: Partial<Ticket>): Ticket => {
    const id = Date.now();
    const correlativoNum = (tickets.length + 1).toString().padStart(4, '0');
    const codigo_ticket = `TK-2026-${correlativoNum}`;
    const criticidad = data.criticidad || 'MEDIA';
    const slaRule = SLA_RULES[criticidad];
    const nowIso = new Date().toISOString();
    const slaLimit = new Date(Date.now() + slaRule.horas * 3600 * 1000).toISOString();

    const service = services.find(s => s.id_servicio === data.id_servicio);
    const asset = assets.find(a => a.id_activo === data.id_activo);

    const newTicket: Ticket = {
      id_ticket: id,
      id_tenant: currentTenant?.id_tenant || 0,
      id_servicio: data.id_servicio || 1,
      id_solicitante: currentUser?.id_usuario || 0,
      id_tecnico: null,
      id_activo: data.id_activo || 1,
      codigo_ticket,
      titulo: data.titulo || 'Sin título',
      descripcion: data.descripcion || '',
      criticidad,
      estado: 'INGRESADO',
      ubicacion_detalle: data.ubicacion_detalle || '',
      evidencia_foto: data.evidencia_foto,
      fecha_creacion: nowIso,
      fecha_limite_sla: slaLimit,
      sla_horas_limite: slaRule.horas,
      en_pausa_sla: false,
      tiempo_pausado_ms: 0,
      ultimo_cambio_estado: nowIso,
      solicitante_nombre: currentUser?.nombre || authEmail || 'Operador',
      servicio_nombre: service?.nombre_servicio || 'Servicio General',
      activo_nombre: asset?.nombre_activo || 'Activo General',
    };

    setTickets(prev => [newTicket, ...prev]);

    // Record history
    const histItem: StatusHistory = {
      id_historial: Date.now() + 1,
      id_ticket: id,
      estado_anterior: 'CREACION',
      estado_nuevo: 'INGRESADO',
      fecha_cambio: nowIso,
      usuario_responsable: currentUser?.nombre || authEmail || 'Operador',
      comentario: 'Incidencia registrada.',
    };
    setHistory(prev => [histItem, ...prev]);

    if (isOffline) {
      setOfflineQueue(prev => [...prev, { action: 'CREATE_TICKET', payload: newTicket }]);
    }

    return newTicket;
  };

  const updateTicketStatus = (
    ticketId: number, 
    newStatus: TicketStatus, 
    motivoPausa?: string, 
    solucionTecnica?: string,
    calificacion?: number,
    firmaDigital?: string,
    observacion?: string
  ) => {
    const nowIso = new Date().toISOString();

    setTickets(prev => prev.map(t => {
      if (t.id_ticket !== ticketId) return t;

      const wasInPause = t.estado === 'PENDIENTE';
      const isEnteringPause = newStatus === 'PENDIENTE';

      let en_pausa = t.en_pausa_sla;
      let tiempoPausado = t.tiempo_pausado_ms;

      if (isEnteringPause && !wasInPause) {
        en_pausa = true;
      } else if (wasInPause && !isEnteringPause) {
        en_pausa = false;
        // recalculate SLA limit extending it
        const pausedDelta = Date.now() - new Date(t.ultimo_cambio_estado).getTime();
        tiempoPausado += Math.max(0, pausedDelta);
      }

      return {
        ...t,
        estado: newStatus,
        ultimo_cambio_estado: nowIso,
        en_pausa_sla: en_pausa,
        tiempo_pausado_ms: tiempoPausado,
        solucion_tecnica: solucionTecnica || t.solucion_tecnica,
        calificacion_csat: calificacion || t.calificacion_csat,
        firma_digital: firmaDigital || t.firma_digital,
        observaciones_cierre: observacion || t.observaciones_cierre,
        fecha_cierre: (newStatus === 'RESUELTO' || newStatus === 'RECEPCION_CONFORME') ? nowIso : t.fecha_cierre,
      };
    }));

    // Record history
    const targetTicket = tickets.find(t => t.id_ticket === ticketId);
    if (targetTicket) {
      const histItem: StatusHistory = {
        id_historial: Date.now(),
        id_ticket: ticketId,
        estado_anterior: targetTicket.estado,
        estado_nuevo: newStatus,
        fecha_cambio: nowIso,
        motivo_pausa: motivoPausa,
        usuario_responsable: currentUser?.nombre || authEmail || 'Operador',
        comentario: solucionTecnica || observacion || (motivoPausa ? `Pausa justificada: ${motivoPausa}` : undefined),
      };
      setHistory(prev => [histItem, ...prev]);
    }

    if (isOffline) {
      setOfflineQueue(prev => [...prev, { action: 'UPDATE_STATUS', ticketId, newStatus, motivoPausa }]);
    }
  };

  const assignTicket = (ticketId: number, tecnicoId: number) => {
    const tecnico = users.find(u => u.id_usuario === tecnicoId);
    if (!tecnico) return;

    const nowIso = new Date().toISOString();

    setTickets(prev => prev.map(t => {
      if (t.id_ticket !== ticketId) return t;
      return {
        ...t,
        id_tecnico: tecnicoId,
        tecnico_nombre: tecnico.nombre,
        estado: 'ASIGNADO',
        ultimo_cambio_estado: nowIso,
      };
    }));

    const histItem: StatusHistory = {
      id_historial: Date.now(),
      id_ticket: ticketId,
      estado_anterior: 'INGRESADO',
      estado_nuevo: 'ASIGNADO',
      fecha_cambio: nowIso,
      usuario_responsable: currentUser?.nombre || authEmail || 'Operador',
      comentario: `Asignado al especialista ${tecnico.nombre} (${tecnico.cargo}).`,
    };
    setHistory(prev => [histItem, ...prev]);
  };

  const imputeRepuesto = (ticketId: number, repuestoId: number, cantidad: number) => {
    const rep = inventory.find(i => i.id_repuesto === repuestoId);
    if (!rep || rep.stock_actual < cantidad) {
      alert('Error: Stock insuficiente en pañol de bodega.');
      return;
    }

    // 1. Rebaja automática de inventario
    setInventory(prev => prev.map(item => {
      if (item.id_repuesto === repuestoId) {
        return { ...item, stock_actual: item.stock_actual - cantidad };
      }
      return item;
    }));

    // 2. Registro en tabla TICKET_REPUESTO
    const nuevoRepuestoTicket: TicketRepuesto = {
      id_ticket_repuesto: Date.now(),
      id_ticket: ticketId,
      id_repuesto: repuestoId,
      codigo_sku: rep.codigo_sku,
      nombre_repuesto: rep.nombre_repuesto,
      cantidad_utilizada: cantidad,
      costo_unitario: rep.costo_unitario,
      fecha_imputacion: new Date().toISOString(),
    };

    setTicketRepuestos(prev => [nuevoRepuestoTicket, ...prev]);

    if (isOffline) {
      setOfflineQueue(prev => [...prev, { action: 'IMPUTE_REPUESTO', payload: nuevoRepuestoTicket }]);
    }
  };

  const getRepuestosForTicket = (ticketId: number) => {
    return ticketRepuestos.filter(r => r.id_ticket === ticketId);
  };

  const getHistoryForTicket = (ticketId: number) => {
    return history.filter(h => h.id_ticket === ticketId);
  };

  const exportERPData = (format: 'csv' | 'json') => {
    const dataToExport = ticketRepuestos.map(tr => {
      const ticket = tickets.find(t => t.id_ticket === tr.id_ticket);
      return {
        id_tenant: currentTenant?.id_tenant || 0,
        empresa: currentTenant?.nombre_empresa || 'Sin empresa',
        rut_empresa: currentTenant?.rut_empresa || '-',
        codigo_ticket: ticket?.codigo_ticket || `TK-${tr.id_ticket}`,
        codigo_sku: tr.codigo_sku,
        nombre_repuesto: tr.nombre_repuesto,
        cantidad_descontada: tr.cantidad_utilizada,
        costo_unitario_clp: tr.costo_unitario,
        costo_total_clp: tr.cantidad_utilizada * tr.costo_unitario,
        fecha_movimiento: tr.fecha_imputacion,
        estado_ticket: ticket?.estado || 'DESCONOCIDO',
        sistema_destino: 'SAP_S4HANA_SOFTLAND_SYNC',
      };
    });

    if (format === 'json') {
      const jsonString = `data:text/json;charset=utf-8,${encodeURIComponent(JSON.stringify(dataToExport, null, 2))}`;
      const downloadAnchor = document.createElement('a');
      downloadAnchor.setAttribute('href', jsonString);
      downloadAnchor.setAttribute('download', `DALTech_ERP_Sync_${currentTenant?.rut_empresa || 'global'}_${Date.now()}.json`);
      document.body.appendChild(downloadAnchor);
      downloadAnchor.click();
      downloadAnchor.remove();
    } else {
      if (dataToExport.length === 0) {
        alert('No hay consumos registrados para exportar.');
        return;
      }
      const headers = Object.keys(dataToExport[0]).join(',');
      const rows = dataToExport.map(obj => Object.values(obj).map(val => `"${val}"`).join(','));
      const csvContent = 'data:text/csv;charset=utf-8,' + [headers, ...rows].join('\n');
      const encodedUri = encodeURI(csvContent);
      const link = document.createElement('a');
      link.setAttribute('href', encodedUri);
      link.setAttribute('download', `DALTech_ERP_Consumos_${currentTenant?.rut_empresa || 'global'}_${Date.now()}.csv`);
      document.body.appendChild(link);
      link.click();
      link.remove();
    }
  };

  const resetAllData = () => {
    localStorage.clear();
    window.location.reload();
  };

  // Network & Multi-Organization Orchestration Actions
  const addOrganization = (nombre: string, rut: string, plan: string, serverIp: string, region: string, monitorUrl?: string, monitorKey?: string) => {
    const isReal = Boolean(monitorUrl && monitorUrl.trim() && monitorKey && monitorKey.trim());
    const newId = tenants.length > 0 ? Math.max(...tenants.map(t => t.id_tenant)) + 1 : 1;
    const newTenant: Tenant = {
      id_tenant: newId,
      nombre_empresa: nombre.trim(),
      rut_empresa: rut.trim() || '76.000.000-0',
      plan_suscripcion: plan || 'SaaS Enterprise',
    };
    setTenants(prev => [...prev, newTenant]);

    const slug = nombre.toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 10) || `org${newId}`;
    const primaryServer: ServerNode = {
      id: `srv-${slug}-core-01-${Date.now()}`,
      id_tenant: newId,
      name: `srv-${slug}-core-01`,
      role: 'CORE',
      region: region.trim() || 'Chile · Nodo Dedicado',
      ip: serverIp.trim() || `10.${40 + newId}.1.10`,
      endpoint: isReal ? cleanBaseUrl(monitorUrl as string) : `https://core.${slug}.daltech.cl`,
      status: isReal ? 'SYNCING' : 'ONLINE',
      latencyMs: isReal ? 0 : Math.floor(15 + Math.random() * 20),
      cpuPct: isReal ? 0 : Math.floor(15 + Math.random() * 25),
      ramPct: isReal ? 0 : Math.floor(30 + Math.random() * 25),
      uptimePct: '100.0%',
      lastSync: new Date().toISOString(),
      ...(isReal
        ? { monitorUrl: cleanBaseUrl(monitorUrl as string), monitorKey: (monitorKey as string).trim() }
        : {}),
    };
    setServers(prev => [...prev, primaryServer]);
    if (isReal) {
      setTimeout(() => { void refreshRealServers(); }, 300);
    }
  };

  const addServerNode = (
    tenantId: number,
    name: string,
    role: ServerRole,
    region: string,
    ip: string,
    endpoint: string
  ) => {
    const newServer: ServerNode = {
      id: `srv-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      id_tenant: tenantId,
      name: name.trim(),
      role,
      region: region.trim() || 'Santiago · Nube',
      ip: ip.trim() || '10.0.0.10',
      endpoint: endpoint.trim() || `https://${name.trim()}.daltech.cl`,
      status: 'ONLINE',
      latencyMs: Math.floor(12 + Math.random() * 28),
      cpuPct: Math.floor(18 + Math.random() * 30),
      ramPct: Math.floor(32 + Math.random() * 30),
      uptimePct: '99.99%',
      lastSync: new Date().toISOString(),
    };
    setServers(prev => [newServer, ...prev]);
  };

  const toggleServerStatus = (serverId: string) => {
    const target = servers.find(s => s.id === serverId);
    if (target?.monitorUrl) {
      void refreshRealServers();
      return;
    }
    setServers(prev =>
      prev.map(s => {
        if (s.id !== serverId) return s;
        const nextStatus: ServerStatus = s.status === 'OFFLINE' ? 'ONLINE' : 'OFFLINE';
        return {
          ...s,
          status: nextStatus,
          latencyMs: nextStatus === 'ONLINE' ? Math.floor(12 + Math.random() * 25) : 0,
          cpuPct: nextStatus === 'ONLINE' ? Math.floor(20 + Math.random() * 30) : 0,
          ramPct: nextStatus === 'ONLINE' ? Math.floor(40 + Math.random() * 25) : 0,
          lastSync: new Date().toISOString(),
        };
      })
    );
  };

  const pingAllServers = () => {
    const now = new Date().toISOString();
    void refreshRealServers();
    setServers(prev =>
      prev.map(s => {
        if (s.status === 'OFFLINE' || s.monitorUrl) return s;
        const baseLat = s.status === 'DEGRADED' ? 95 : 12;
        return {
          ...s,
          latencyMs: Math.floor(baseLat + Math.random() * 35),
          cpuPct: Math.min(95, Math.max(8, s.cpuPct + Math.floor(Math.random() * 11 - 5))),
          ramPct: Math.min(95, Math.max(15, s.ramPct + Math.floor(Math.random() * 7 - 3))),
          lastSync: now,
        };
      })
    );
    setOrgConnections(prev =>
      prev.map(c => (c.status === 'ACTIVE' ? { ...c, lastHandshake: now } : c))
    );
  };

  // Consulta REAL a los servidores con código de conexión (los demás siguen simulados)
  const serversRef = useRef<ServerNode[]>(servers);
  useEffect(() => {
    serversRef.current = servers;
  }, [servers]);

  const refreshRealServers = async () => {
    const real = serversRef.current.filter(s => s.monitorUrl && s.monitorKey);
    if (real.length === 0) return;
    const results = await Promise.all(
      real.map(async s => ({ id: s.id, r: await checkServer(s.monitorUrl as string, s.monitorKey as string) }))
    );
    const now = new Date().toISOString();
    setServers(prev =>
      prev.map(s => {
        const hit = results.find(x => x.id === s.id);
        if (!hit) return s;
        const r = hit.r;
        return {
          ...s,
          status: r.status,
          latencyMs: r.latencyMs,
          cpuPct: r.cpuPct ?? 0,
          ramPct: r.ramPct ?? 0,
          uptimeSec: r.uptimeSec,
          memoryMb: r.memoryMb,
          lastError: r.error,
          lastSync: now,
        };
      })
    );
  };

  useEffect(() => {
    void refreshRealServers();
    const id = setInterval(() => { void refreshRealServers(); }, 30000);
    return () => clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const addOrgConnection = (
    sourceTenantId: number,
    targetTenantId: number,
    protocol: ConnectionProtocol,
    bandwidthMbps: number
  ) => {
    if (sourceTenantId === targetTenantId) return;
    const newConn: OrgConnection = {
      id: `conn-${sourceTenantId}-${targetTenantId}-${Date.now()}`,
      sourceTenantId,
      targetTenantId,
      protocol,
      status: 'ACTIVE',
      bandwidthMbps,
      encrypted: true,
      lastHandshake: new Date().toISOString(),
    };
    setOrgConnections(prev => [newConn, ...prev]);
  };

  const toggleOrgConnection = (connId: string) => {
    setOrgConnections(prev =>
      prev.map(c => {
        if (c.id !== connId) return c;
        return {
          ...c,
          status: c.status === 'ACTIVE' ? 'PAUSED' : 'ACTIVE',
          lastHandshake: new Date().toISOString(),
        };
      })
    );
  };

  return (
    <AppContext.Provider
      value={{
        theme,
        toggleTheme,
        isAuthenticated,
        authEmail,
        lastLoginAttempt,
        loginSuccess,
        logout,
        clearLoginToast,
        currentTenant,
        currentUser,
        tenants,
        users,
        setCurrentTenant,
        setCurrentUser,
        tickets: currentTenant ? tickets.filter(t => t.id_tenant === currentTenant.id_tenant) : tickets,
        services: currentTenant ? services.filter(s => s.id_tenant === currentTenant.id_tenant) : services,
        assets: currentTenant ? assets.filter(a => a.id_tenant === currentTenant.id_tenant) : assets,
        inventory: currentTenant ? inventory.filter(i => i.id_tenant === currentTenant.id_tenant) : inventory,
        ticketRepuestos,
        history,
        isOffline,
        toggleOffline,
        offlineQueueLength: offlineQueue.length,
        syncOfflineData,
        createTicket,
        updateTicketStatus,
        assignTicket,
        imputeRepuesto,
        getRepuestosForTicket,
        getHistoryForTicket,
        getTecnicoActiveTicketsCount,
        exportERPData,
        resetAllData,
        servers,
        orgConnections,
        addOrganization,
        addServerNode,
        toggleServerStatus,
        pingAllServers,
        addOrgConnection,
        toggleOrgConnection,
      }}
    >
      {children}
    </AppContext.Provider>
  );
};

export const useApp = () => {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used within an AppProvider');
  return ctx;
};

