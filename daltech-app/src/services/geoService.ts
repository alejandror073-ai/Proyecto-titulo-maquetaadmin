import type { GeoData } from '../types/security';

const DATACENTER_KEYWORDS = [
  'amazon', 'aws', 'google', 'microsoft', 'azure', 'digitalocean',
  'cloudflare', 'ovh', 'hetzner', 'linode', 'vultr', 'oracle',
  'm247', 'leaseweb', 'contabo', 'choopa', 'datacamp', 'hosting',
  'datacenter', 'vpn', 'proxy', 'tor ', 'tunnel'
];

function detectDatacenterOrVPN(orgText?: string): boolean {
  if (!orgText) return false;
  const lower = orgText.toLowerCase();
  return DATACENTER_KEYWORDS.some(k => lower.includes(k));
}

/** Detecta browser y OS desde userAgent */
export function parseUserAgent(): { browser: string; os: string; device: string } {
  const ua = navigator.userAgent;

  let browser = 'Desconocido';
  if (ua.includes('Edg/')) browser = 'Microsoft Edge';
  else if (ua.includes('Chrome/') && !ua.includes('Chromium')) browser = 'Google Chrome';
  else if (ua.includes('Firefox/')) browser = 'Mozilla Firefox';
  else if (ua.includes('Safari/') && !ua.includes('Chrome')) browser = 'Apple Safari';
  else if (ua.includes('OPR/') || ua.includes('Opera/')) browser = 'Opera';

  let os = 'Desconocido';
  if (ua.includes('Windows NT 10')) os = 'Windows 10/11';
  else if (ua.includes('Windows NT 6.3')) os = 'Windows 8.1';
  else if (ua.includes('Mac OS X')) os = 'macOS';
  else if (ua.includes('Android')) os = 'Android';
  else if (ua.includes('iPhone') || ua.includes('iPad')) os = 'iOS';
  else if (ua.includes('Linux')) os = 'Linux';

  const isMobile = /Mobi|Android|iPhone|iPad/i.test(ua);
  const device = isMobile ? 'Móvil' : 'Escritorio';

  return { browser, os, device };
}

type PositionAttempt = { pos?: GeolocationPosition; denied?: boolean };

function askPosition(options: PositionOptions): Promise<PositionAttempt> {
  return new Promise(resolve => {
    navigator.geolocation.getCurrentPosition(
      pos => resolve({ pos }),
      err => resolve({ denied: err.code === err.PERMISSION_DENIED }),
      options
    );
  });
}

/** Obtiene coordenadas GPS / Wi-Fi del navegador (2 intentos: alta precisión y luego normal) */
async function getBrowserGPS(): Promise<{ lat: number; lon: number; accuracy: number } | null> {
  if (!('geolocation' in navigator)) return null;

  const first = await askPosition({ enableHighAccuracy: true, timeout: 8000, maximumAge: 0 });
  let pos = first.pos;

  if (!pos && !first.denied) {
    const second = await askPosition({ enableHighAccuracy: false, timeout: 8000, maximumAge: 300000 });
    pos = second.pos;
  }

  if (!pos) return null;
  return {
    lat: pos.coords.latitude,
    lon: pos.coords.longitude,
    accuracy: Math.round(pos.coords.accuracy),
  };
}

/** Geocodificación inversa desde coordenadas GPS vía OpenStreetMap Nominatim */
async function reverseGeocode(
  lat: number,
  lon: number
): Promise<{ city?: string; region?: string; country?: string; country_code?: string; postal?: string } | null> {
  try {
    const res = await fetch(
      `https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lon}&zoom=18&addressdetails=1&accept-language=es`,
      { signal: AbortSignal.timeout(4000) }
    );
    if (!res.ok) return null;
    const data = await res.json();
    const addr = data.address || {};
    return {
      city: addr.city || addr.town || addr.village || addr.municipality || addr.city_district || addr.suburb,
      region: addr.state || addr.region,
      country: addr.country,
      country_code: addr.country_code ? String(addr.country_code).toUpperCase() : undefined,
      postal: addr.postcode,
    };
  } catch {
    return null;
  }
}

async function queryIpInfo(targetIp?: string): Promise<Partial<GeoData> | null> {
  try {
    const url = targetIp ? `https://ipinfo.io/${encodeURIComponent(targetIp)}/json` : 'https://ipinfo.io/json';
    const res = await fetch(url, { signal: AbortSignal.timeout(4500) });
    if (!res.ok) return null;
    const d = await res.json();
    if (!d || !d.ip) return null;
    const [latStr, lonStr] = typeof d.loc === 'string' ? d.loc.split(',') : [];
    const lat = latStr ? Number(latStr) : undefined;
    const lon = lonStr ? Number(lonStr) : undefined;
    const orgFull = String(d.org || '');
    const asnMatch = orgFull.match(/^(AS\d+)\s+(.*)$/);
    return {
      ip: d.ip,
      city: d.city,
      region: d.region,
      country_code: d.country,
      org: asnMatch ? asnMatch[2] : orgFull,
      asn: asnMatch ? asnMatch[1] : undefined,
      postal: d.postal,
      timezone: d.timezone,
      latitude: Number.isFinite(lat) ? lat : undefined,
      longitude: Number.isFinite(lon) ? lon : undefined,
    };
  } catch {
    return null;
  }
}

async function queryIpWho(targetIp?: string): Promise<Partial<GeoData> | null> {
  try {
    const url = targetIp ? `https://ipwho.is/${encodeURIComponent(targetIp)}` : 'https://ipwho.is/';
    const res = await fetch(url, { signal: AbortSignal.timeout(4500) });
    if (!res.ok) return null;
    const d = await res.json();
    if (!d || d.success === false || !d.ip) return null;
    return {
      ip: d.ip,
      city: d.city,
      region: d.region,
      country_name: d.country,
      country_code: d.country_code,
      org: d.connection?.isp || d.connection?.org,
      asn: d.connection?.asn ? `AS${d.connection.asn}` : undefined,
      postal: d.postal,
      timezone: d.timezone?.id,
      latitude: typeof d.latitude === 'number' ? d.latitude : undefined,
      longitude: typeof d.longitude === 'number' ? d.longitude : undefined,
    };
  } catch {
    return null;
  }
}

async function queryIpApiCo(targetIp?: string): Promise<Partial<GeoData> | null> {
  try {
    const url = targetIp ? `https://ipapi.co/${encodeURIComponent(targetIp)}/json/` : 'https://ipapi.co/json/';
    const res = await fetch(url, { signal: AbortSignal.timeout(4500) });
    if (!res.ok) return null;
    const d = await res.json();
    if (!d || !d.ip || d.error) return null;
    return {
      ip: d.ip,
      city: d.city,
      region: d.region,
      country_name: d.country_name,
      country_code: d.country_code,
      org: d.org,
      asn: d.asn,
      postal: d.postal,
      timezone: d.timezone,
      latitude: typeof d.latitude === 'number' ? d.latitude : undefined,
      longitude: typeof d.longitude === 'number' ? d.longitude : undefined,
    };
  } catch {
    return null;
  }
}

/** Elige el valor que más proveedores coinciden en dar (en empate, gana el primero) */
function pickMostCommon(values: Array<string | undefined>, fallback: string): string {
  const counts = new Map<string, { n: number; label: string }>();
  for (const v of values) {
    if (!v || !v.trim()) continue;
    const key = v.trim().toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
    const entry = counts.get(key);
    if (entry) entry.n += 1;
    else counts.set(key, { n: 1, label: v.trim() });
  }
  let best: { n: number; label: string } | null = null;
  for (const entry of counts.values()) {
    if (!best || entry.n > best.n) best = entry;
  }
  return best ? best.label : fallback;
}

/** Rastreo avanzado multi-proveedor en paralelo (ipinfo.io + ipwho.is + ipapi.co) */
export async function lookupIPIntelligence(targetIp?: string): Promise<GeoData> {
  const results = await Promise.all([
    queryIpInfo(targetIp),
    queryIpWho(targetIp),
    queryIpApiCo(targetIp),
  ]);

  const valid = results.filter((r): r is Partial<GeoData> => Boolean(r && r.ip));
  const [info, who, apiCo] = results;

  if (valid.length === 0) {
    return {
      ip: targetIp || '0.0.0.0',
      city: 'No disponible',
      region: '',
      country_name: 'No disponible',
      org: 'No disponible',
      providersChecked: 0,
      locationSource: 'IP',
      error: true,
    };
  }

  const org = who?.org || info?.org || apiCo?.org || 'ISP desconocido';
  const asn = info?.asn || who?.asn || apiCo?.asn;
  const countryCode = info?.country_code || who?.country_code || apiCo?.country_code;
  const countryName =
    who?.country_name ||
    apiCo?.country_name ||
    (countryCode === 'CL' ? 'Chile' : countryCode || 'País desconocido');

  return {
    ip: info?.ip || who?.ip || apiCo?.ip || targetIp || '0.0.0.0',
    city: pickMostCommon([info?.city, who?.city, apiCo?.city], 'Ciudad desconocida'),
    region: pickMostCommon([info?.region, who?.region, apiCo?.region], ''),
    country_name: countryName,
    country_code: countryCode,
    org,
    asn,
    postal: info?.postal || who?.postal || apiCo?.postal,
    timezone: info?.timezone || who?.timezone || apiCo?.timezone,
    isDatacenterOrVPN: detectDatacenterOrVPN(`${org} ${asn || ''}`),
    providersChecked: valid.length,
    latitude: info?.latitude ?? who?.latitude ?? apiCo?.latitude,
    longitude: info?.longitude ?? who?.longitude ?? apiCo?.longitude,
    accuracyMeters: 5000,
    locationSource: 'IP',
  };
}

/** Combina inteligencia IP multi-proveedor + GPS/Wi-Fi del navegador si está permitido */
export async function fetchGeoData(): Promise<GeoData> {
  const [ipGeo, gps] = await Promise.all([lookupIPIntelligence(), getBrowserGPS()]);

  if (gps) {
    const rev = await reverseGeocode(gps.lat, gps.lon);
    return {
      ...ipGeo,
      city: rev?.city || ipGeo.city,
      region: rev?.region || ipGeo.region,
      country_name: rev?.country || ipGeo.country_name,
      country_code: rev?.country_code || ipGeo.country_code,
      postal: rev?.postal || ipGeo.postal,
      latitude: gps.lat,
      longitude: gps.lon,
      accuracyMeters: gps.accuracy,
      locationSource: 'GPS',
    };
  }

  return ipGeo;
}