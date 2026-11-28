import type { ServerStatus } from '../types/network';

export interface MonitorResult {
  status: ServerStatus;
  latencyMs: number;
  cpuPct?: number;
  ramPct?: number;
  uptimeSec?: number;
  memoryMb?: number;
  error?: string;
}

/** Normaliza la URL: quita espacios, "/" finales y la ruta de estado si la pegaron completa */
export function cleanBaseUrl(url: string): string {
  return url
    .trim()
    .replace(/\/+$/, '')
    .replace(/\/api\/monitor\/status$/, '')
    .replace(/\/api$/, '');
}

/** Consulta real al servidor: GET {url}/api/monitor/status con el código de conexión */
export async function checkServer(baseUrl: string, key: string): Promise<MonitorResult> {
  const url = `${cleanBaseUrl(baseUrl)}/api/monitor/status`;
  const started = performance.now();
  try {
    const res = await fetch(url, {
      headers: { 'x-daltech-key': key.trim() },
      cache: 'no-store',
      signal: AbortSignal.timeout(25000),
    });
    const latencyMs = Math.round(performance.now() - started);

    if (res.status === 401) {
      return { status: 'OFFLINE', latencyMs: 0, error: 'Código de conexión incorrecto' };
    }

    const data = await res.json().catch(() => null);
    if (!data) {
      return { status: 'OFFLINE', latencyMs: 0, error: `Respuesta no válida (HTTP ${res.status})` };
    }
    if (data.ok === false) {
      return {
        status: 'DEGRADED',
        latencyMs,
        error: 'Servidor activo, pero la base de datos no responde',
        uptimeSec: data.uptimeSec,
        memoryMb: data.memoryMb,
      };
    }
    if (!res.ok) {
      return { status: 'OFFLINE', latencyMs: 0, error: `El servidor respondió HTTP ${res.status}` };
    }

    return {
      status: latencyMs > 1500 ? 'DEGRADED' : 'ONLINE',
      latencyMs,
      cpuPct: typeof data.cpuPct === 'number' ? data.cpuPct : undefined,
      ramPct: typeof data.ramPct === 'number' ? data.ramPct : undefined,
      uptimeSec: typeof data.uptimeSec === 'number' ? data.uptimeSec : undefined,
      memoryMb: typeof data.memoryMb === 'number' ? data.memoryMb : undefined,
    };
  } catch (e) {
    const timeout = e instanceof DOMException && e.name === 'TimeoutError';
    return {
      status: 'OFFLINE',
      latencyMs: 0,
      error: timeout
        ? 'Tiempo agotado (en Render gratis puede estar despertando; reintenta)'
        : 'No se pudo conectar (revisa la URL, que sea https y el CORS del servidor)',
    };
  }
}
