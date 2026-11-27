export type ThreatLevel = 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';

export interface LoginAttempt {
  id: string;
  timestamp: string;
  email: string;
  success: boolean;
  ip: string;
  city: string;
  country: string;
  country_code?: string;
  region: string;
  isp: string;
  device: string;
  browser: string;
  os: string;
  latitude?: number;
  longitude?: number;
  accuracyMeters?: number;
  locationSource?: 'GPS' | 'IP';
  asn?: string;
  postal?: string;
  timezone?: string;
  isDatacenterOrVPN?: boolean;
  riskScore?: number;
  providersChecked?: number;
  blocked: boolean;
  isForeign?: boolean;
  threatLevel: ThreatLevel;
  flagReason?: string;
}

export interface GeoData {
  ip: string;
  city: string;
  region: string;
  country_name: string;
  country_code?: string;
  org: string;
  asn?: string;
  postal?: string;
  timezone?: string;
  isDatacenterOrVPN?: boolean;
  providersChecked?: number;
  latitude?: number;
  longitude?: number;
  accuracyMeters?: number;
  locationSource?: 'GPS' | 'IP';
  error?: boolean;
}

export interface SecurityState {
  isAuthenticated: boolean;
  currentUserEmail: string | null;
  loginAttempts: LoginAttempt[];
  isBlocked: boolean;
  blockUntil: string | null;
  failedCount: number;
  autoBlockForeignIP: boolean;
  allowedCountryCode: string;
}
