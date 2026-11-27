import type { LoginAttempt, ThreatLevel, SecurityState } from '../types/security';
import { fetchGeoData, lookupIPIntelligence, parseUserAgent } from './geoService';

const STORAGE_KEY = 'daltech_security_log';
const STATE_KEY = 'daltech_security_state';
const MAX_FAILURES = 5;
const BLOCK_MINUTES = 15;
const BOT_SPEED_MS = 1200;

const VALID_CREDENTIALS: Record<string, string> = {
  'diego@daltech.cl': 'Diego2026!',
  'alejandro@daltech.cl': 'Alejandro2026!',
  'leandro@daltech.cl': 'Leandro2026!',
};

/** Enmascara un correo para proteger datos personales */
export function maskEmail(email: string): string {
  const parts = email.split('@');
  if (parts.length !== 2) return '***';
  const [user, domain] = parts;
  const visible = user.slice(0, 2);
  return `${visible}***@${domain}`;
}

/** Enmascara una IP para proteger datos personales */
export function maskIP(ip: string): string {
  if (!ip) return '***.***.***';
  const parts = ip.split('.');
  if (parts.length === 4) {
    return `${parts[0]}.${parts[1]}.***.***`;
  }
  return `${ip.slice(0, 6)}***`;
}

function loadAttempts(): LoginAttempt[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

function saveAttempts(attempts: LoginAttempt[]) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(attempts));
}

function defaultState(): SecurityState {
  return {
    isAuthenticated: false,
    currentUserEmail: null,
    loginAttempts: [],
    isBlocked: false,
    blockUntil: null,
    failedCount: 0,
    autoBlockForeignIP: true,
    allowedCountryCode: 'CL',
  };
}

function loadState(): SecurityState {
  try {
    const raw = localStorage.getItem(STATE_KEY);
    return raw ? { ...defaultState(), ...JSON.parse(raw) } : defaultState();
  } catch {
    return defaultState();
  }
}

function saveState(state: Partial<SecurityState>) {
  const current = loadState();
  localStorage.setItem(STATE_KEY, JSON.stringify({ ...current, ...state }));
}

export function setForeignIPBlocking(enabled: boolean, allowedCountryCode = 'CL') {
  saveState({ autoBlockForeignIP: enabled, allowedCountryCode });
}

export function checkIsBlocked(): { blocked: boolean; remainingMs: number } {
  const state = loadState();
  if (!state.isBlocked || !state.blockUntil) return { blocked: false, remainingMs: 0 };
  const remaining = new Date(state.blockUntil).getTime() - Date.now();
  if (remaining <= 0) {
    saveState({ isBlocked: false, blockUntil: null, failedCount: 0 });
    return { blocked: false, remainingMs: 0 };
  }
  return { blocked: true, remainingMs: remaining };
}

function computeThreatLevel(
  success: boolean,
  failedCount: number,
  timeSinceLastMs: number,
  isBot: boolean,
  isForeignBlocked: boolean,
  countryName?: string
): { level: ThreatLevel; reason?: string } {
  if (isForeignBlocked) {
    return {
      level: 'CRITICAL',
      reason: `IP del exterior bloqueada automáticamente (${countryName || 'Extranjero'})`,
    };
  }
  if (isBot) return { level: 'CRITICAL', reason: 'Velocidad de bot detectada' };
  if (!success && failedCount >= 4) return { level: 'HIGH', reason: 'Múltiples intentos fallidos' };
  if (!success && failedCount >= 2) return { level: 'MEDIUM', reason: 'Credenciales incorrectas reiteradas' };
  if (!success) return { level: 'LOW', reason: 'Contraseña incorrecta' };
  if (timeSinceLastMs > 0 && timeSinceLastMs < BOT_SPEED_MS) {
    return { level: 'MEDIUM', reason: 'Acceso muy rápido' };
  }
  return { level: 'LOW' };
}

export async function attemptLogin(
  email: string,
  password: string
): Promise<{
  success: boolean;
  attempt: LoginAttempt;
  blocked?: boolean;
  foreignBlocked?: boolean;
  remainingMs?: number;
}> {
  const blockCheck = checkIsBlocked();
  if (blockCheck.blocked) {
    return { success: false, attempt: {} as LoginAttempt, blocked: true, remainingMs: blockCheck.remainingMs };
  }

  const attempts = loadAttempts();
  const state = loadState();
  const lastAttempt = attempts[0];
  const timeSinceLastMs = lastAttempt ? Date.now() - new Date(lastAttempt.timestamp).getTime() : Infinity;
  const isBot = timeSinceLastMs < BOT_SPEED_MS && attempts.length > 0;

  const [geo, ua] = await Promise.all([fetchGeoData(), Promise.resolve(parseUserAgent())]);

  const allowedCode = state.allowedCountryCode || 'CL';
  const isForeign = Boolean(
    geo.country_code && geo.country_code.toUpperCase() !== allowedCode.toUpperCase()
  );
  const isForeignBlocked = Boolean(state.autoBlockForeignIP && isForeign);

  const credentialsOk = VALID_CREDENTIALS[email.toLowerCase().trim()] === password;
  const success = credentialsOk && !isForeignBlocked;

  const newFailedCount = success ? 0 : state.failedCount + 1;
  const willBlock = isForeignBlocked || newFailedCount >= MAX_FAILURES;
  const blockUntil =
    newFailedCount >= MAX_FAILURES
      ? new Date(Date.now() + BLOCK_MINUTES * 60 * 1000).toISOString()
      : state.blockUntil;

  const threat = computeThreatLevel(
    success,
    newFailedCount,
    timeSinceLastMs,
    isBot,
    isForeignBlocked,
    geo.country_name
  );

  const attempt: LoginAttempt = {
    id: `sec_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    timestamp: new Date().toISOString(),
    email: email.trim(),
    success,
    ip: geo.ip,
    city: geo.city,
    country: geo.country_name,
    country_code: geo.country_code,
    region: geo.region,
    isp: geo.org,
    device: ua.device,
    browser: ua.browser,
    os: ua.os,
    latitude: geo.latitude,
    longitude: geo.longitude,
    accuracyMeters: geo.accuracyMeters,
    locationSource: geo.locationSource,
    asn: geo.asn,
    postal: geo.postal,
    timezone: geo.timezone,
    isDatacenterOrVPN: geo.isDatacenterOrVPN,
    providersChecked: geo.providersChecked,
    riskScore: isForeignBlocked ? 95 : isBot ? 90 : geo.isDatacenterOrVPN ? 65 : !success ? 45 : 10,
    blocked: willBlock,
    isForeign,
    threatLevel: threat.level,
    flagReason: threat.reason,
  };

  const updatedAttempts = [attempt, ...attempts].slice(0, 200);
  saveAttempts(updatedAttempts);
  saveState({
    isAuthenticated: success,
    currentUserEmail: success ? email.trim() : state.currentUserEmail,
    isBlocked: newFailedCount >= MAX_FAILURES,
    blockUntil,
    failedCount: newFailedCount,
  });

  return { success, attempt, foreignBlocked: isForeignBlocked };
}

/** Simula un intento de acceso desde el extranjero para probar el bloqueo automático */
export function simulateForeignAttack(): LoginAttempt {
  const samples = [
    {
      ip: '185.220.101.45',
      city: 'Moscú',
      region: 'Moscú',
      country: 'Rusia',
      country_code: 'RU',
      isp: 'AS205100 Unknown Proxy',
      lat: 55.7558,
      lon: 37.6173,
    },
    {
      ip: '45.155.205.91',
      city: 'Ashburn',
      region: 'Virginia',
      country: 'Estados Unidos',
      country_code: 'US',
      isp: 'DataCenter Botnet Node',
      lat: 39.0438,
      lon: -77.4874,
    },
    {
      ip: '103.145.12.88',
      city: 'Singapur',
      region: 'Central Singapore',
      country: 'Singapur',
      country_code: 'SG',
      isp: 'CloudVPS Hosting',
      lat: 1.3521,
      lon: 103.8198,
    },
  ];
  const pick = samples[Math.floor(Math.random() * samples.length)];
  const attempt: LoginAttempt = {
    id: `sec_sim_${Date.now()}`,
    timestamp: new Date().toISOString(),
    email: 'scanner-bot@external.net',
    success: false,
    ip: pick.ip,
    city: pick.city,
    country: pick.country,
    country_code: pick.country_code,
    region: pick.region,
    isp: pick.isp,
    device: 'Servidor / Bot',
    browser: 'Headless / Script',
    os: 'Linux',
    latitude: pick.lat,
    longitude: pick.lon,
    blocked: true,
    isForeign: true,
    threatLevel: 'CRITICAL',
    flagReason: `IP del exterior bloqueada automáticamente (${pick.country} - ${pick.country_code})`,
  };
  const updated = [attempt, ...loadAttempts()].slice(0, 200);
  saveAttempts(updated);
  return attempt;
}

/** Rastrea una IP específica (o la IP pública actual si se omite) con inteligencia multi-proveedor */
export async function traceCustomIP(targetIp?: string): Promise<LoginAttempt> {
  const cleanIp = targetIp?.trim() || undefined;
  const geo = await lookupIPIntelligence(cleanIp);
  const state = loadState();
  const allowedCode = state.allowedCountryCode || 'CL';
  const isForeign = Boolean(
    geo.country_code && geo.country_code.toUpperCase() !== allowedCode.toUpperCase()
  );
  const isForeignBlocked = Boolean(state.autoBlockForeignIP && isForeign);

  let threatLevel: ThreatLevel = 'LOW';
  let flagReason: string | undefined;
  let riskScore = 10;

  if (isForeignBlocked) {
    threatLevel = 'CRITICAL';
    flagReason = `IP del exterior (${geo.country_name} - ${geo.country_code}) bloqueada automáticamente`;
    riskScore = 95;
  } else if (geo.isDatacenterOrVPN) {
    threatLevel = 'HIGH';
    flagReason = 'IP pertenece a Datacenter, Hosting o VPN/Proxy';
    riskScore = 72;
  } else if (isForeign) {
    threatLevel = 'MEDIUM';
    flagReason = `Conexión desde el exterior (${geo.country_name})`;
    riskScore = 50;
  }

  const attempt: LoginAttempt = {
    id: `trace_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    timestamp: new Date().toISOString(),
    email: cleanIp ? `rastreo-ip@${geo.ip}` : (state.currentUserEmail || 'inspeccion@daltech.cl'),
    success: !isForeignBlocked,
    ip: geo.ip,
    city: geo.city,
    country: geo.country_name,
    country_code: geo.country_code,
    region: geo.region,
    isp: geo.org,
    asn: geo.asn,
    postal: geo.postal,
    timezone: geo.timezone,
    isDatacenterOrVPN: geo.isDatacenterOrVPN,
    providersChecked: geo.providersChecked,
    riskScore,
    device: cleanIp ? 'Consulta Manual' : 'Este Equipo',
    browser: 'Rastreador IP',
    os: cleanIp ? 'Red Externa' : 'Navegador',
    latitude: geo.latitude,
    longitude: geo.longitude,
    accuracyMeters: geo.accuracyMeters,
    locationSource: geo.locationSource,
    blocked: isForeignBlocked,
    isForeign,
    threatLevel,
    flagReason,
  };

  const updated = [attempt, ...loadAttempts()].slice(0, 200);
  saveAttempts(updated);
  return attempt;
}

export function logout() {
  saveState({ isAuthenticated: false, currentUserEmail: null });
}

export function getLoginAttempts(): LoginAttempt[] {
  return loadAttempts();
}

export function getSecurityState(): SecurityState {
  return loadState();
}

export function clearSecurityLog() {
  localStorage.removeItem(STORAGE_KEY);
}

/** Descarga un archivo Excel (.xls) real con IP, localización y estado */
export function exportSecurityLogExcel(attempts: LoginAttempt[], revealIP: boolean) {
  if (attempts.length === 0) return;

  const esc = (v: string) =>
    String(v)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');

  const rowsHtml = attempts
    .map(a => {
      const ip = revealIP ? a.ip : maskIP(a.ip);
      const coords =
        typeof a.latitude === 'number' && typeof a.longitude === 'number'
          ? `${a.latitude.toFixed(4)}, ${a.longitude.toFixed(4)}`
          : 'No disponible';
      const peligro =
        a.threatLevel === 'CRITICAL'
          ? 'Peligro Crítico'
          : a.threatLevel === 'HIGH'
          ? 'Peligro Alto'
          : a.threatLevel === 'MEDIUM'
          ? 'Sospechoso'
          : 'Seguro';

      return `
        <tr>
          <td>${esc(new Date(a.timestamp).toLocaleString('es-CL'))}</td>
          <td>${esc(ip)}</td>
          <td>${esc(`${a.city}, ${a.country}`)}</td>
          <td>${esc(coords)}</td>
          <td>${esc(a.blocked ? 'Bloqueado' : a.success ? 'Permitido' : 'Fallido')}</td>
          <td>${esc(peligro)}</td>
        </tr>`;
    })
    .join('');

  const html = `
    <html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:x="urn:schemas-microsoft-com:office:excel" xmlns="http://www.w3.org/TR/REC-html40">
      <head><meta charset="UTF-8" /></head>
      <body>
        <table border="1">
          <thead>
            <tr style="background-color:#0f172a;color:#ffffff;font-weight:bold;">
              <th>Fecha y Hora</th>
              <th>IP</th>
              <th>Localización</th>
              <th>Coordenadas</th>
              <th>Estado</th>
              <th>Peligro</th>
            </tr>
          </thead>
          <tbody>${rowsHtml}</tbody>
        </table>
      </body>
    </html>`;

  const blob = new Blob(['\ufeff', html], { type: 'application/vnd.ms-excel;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `DALTech_IPs_Localizacion_${new Date().toISOString().slice(0, 10)}.xls`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}
