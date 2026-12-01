import { Platform } from 'react-native';

function resolveApiOrigin() {
  if (Platform.OS === 'web' && typeof window !== 'undefined') {
    const host = window.location.hostname || 'localhost';
    return `http://${host}:4000`;
  }
  if (Platform.OS === 'android') {
    return 'http://10.0.2.2:4000';
  }
  return 'http://localhost:4000';
}

export const API_ORIGIN = resolveApiOrigin();
export const API_BASE = `${API_ORIGIN}/api`;
export const WS_URL = API_ORIGIN.replace(/^http/, 'ws') + '/ws';

let authToken: string | null = null;

export function setAuthToken(token: string | null) {
  authToken = token;
}

export function getAuthToken() {
  return authToken;
}

export async function apiRequest<T = any>(
  path: string,
  options: { method?: string; body?: any } = {}
): Promise<T> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
  };
  if (authToken) {
    headers.Authorization = `Bearer ${authToken}`;
  }
  const res = await fetch(`${API_BASE}${path}`, {
    method: options.method || 'GET',
    headers,
    body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || `Request failed (${res.status})`);
  }
  return data as T;
}

export interface UserProfile {
  id: number;
  eduEmail: string;
  name: string;
  regNo: string;
  branch: string;
  gradYear: number;
  bio: string;
  role: 'student' | 'club_admin' | 'gym_admin' | 'moderator';
  clubs: string[];
  avatarColor: string;
  privacySettings: {
    showTimetable: boolean;
    allowDmRequests: boolean;
    showProfileFeed: boolean;
  };
  warnings: number;
  mutedUntil: string | null;
  banned: boolean;
}
