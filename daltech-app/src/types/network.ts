export type ServerStatus = 'ONLINE' | 'DEGRADED' | 'OFFLINE' | 'SYNCING';

export type ServerRole = 'CORE' | 'DATABASE' | 'ERP_BRIDGE' | 'EDGE_IOT' | 'AUTH_GATEWAY';

export interface ServerNode {
  id: string;
  id_tenant: number;
  name: string;
  role: ServerRole;
  region: string;
  ip: string;
  endpoint: string;
  status: ServerStatus;
  latencyMs: number;
  cpuPct: number;
  ramPct: number;
  uptimePct: string;
  lastSync: string;
  /** Conexión real: URL base de la API a monitorear y su código de conexión */
  monitorUrl?: string;
  monitorKey?: string;
  lastError?: string;
  uptimeSec?: number;
  memoryMb?: number;
}

export type ConnectionProtocol = 'VPN_IPSEC' | 'REST_TLS' | 'HL7_FHIR' | 'ERP_SYNC';

export interface OrgConnection {
  id: string;
  sourceTenantId: number;
  targetTenantId: number;
  protocol: ConnectionProtocol;
  status: 'ACTIVE' | 'PAUSED' | 'ERROR';
  bandwidthMbps: number;
  encrypted: boolean;
  lastHandshake: string;
}
