export const API_BASE = '/api';

export function getWsUrl() {
  const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
  return `${proto}//${window.location.host}/ws`;
}

let authToken: string | null = localStorage.getItem('pulse_token');

export function setAuthToken(token: string | null) {
  authToken = token;
  if (token) {
    localStorage.setItem('pulse_token', token);
  } else {
    localStorage.removeItem('pulse_token');
  }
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
