import axios, { type AxiosError, type InternalAxiosRequestConfig } from 'axios';
import { getAccessToken, setAccessToken, clearSession } from './session';
import { toApiProblemError } from './errors';
import type { TokenResponse } from './types';

export const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8080/api/v1';

export const api = axios.create({
  baseURL: API_BASE_URL,
  withCredentials: true,
  timeout: 25_000,
  headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
});

const refreshClient = axios.create({
  baseURL: API_BASE_URL,
  withCredentials: true,
  timeout: 25_000,
  headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
});

type RetryableConfig = InternalAxiosRequestConfig & { _retry?: boolean; _skipRefresh?: boolean };

const AUTH_PATHS = ['/auth/login', '/auth/register', '/auth/refresh', '/auth/logout'];
let refreshInFlight: Promise<string> | null = null;

function isAuthPath(url: string | undefined): boolean {
  return Boolean(url && AUTH_PATHS.some((path) => url.includes(path)));
}

function announceSessionExpiry(): void {
  if (typeof window === 'undefined') return;
  const returnTo = `${window.location.pathname}${window.location.search}`;
  window.dispatchEvent(new CustomEvent('wt:session-expired', { detail: { returnTo } }));
}

async function doRefresh(): Promise<string> {
  const response = await refreshClient.post<TokenResponse>('/auth/refresh');
  setAccessToken(response.data.accessToken);
  return response.data.accessToken;
}

/** One shared refresh request for every concurrent 401. */
function refreshAccessToken(): Promise<string> {
  if (!refreshInFlight) {
    refreshInFlight = doRefresh()
      .catch((error: unknown) => {
        clearSession();
        throw error;
      })
      .finally(() => {
        refreshInFlight = null;
      });
  }
  return refreshInFlight;
}

api.interceptors.request.use((config) => {
  const token = getAccessToken();
  if (token && !isAuthPath(config.url)) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  async (error: AxiosError<unknown>) => {
    const config = error.config as RetryableConfig | undefined;
    const status = error.response?.status;
    const token = getAccessToken();

    if (
      config &&
      status === 401 &&
      !config._retry &&
      !config._skipRefresh &&
      !isAuthPath(config.url) &&
      token
    ) {
      config._retry = true;
      try {
        const freshToken = await refreshAccessToken();
        config.headers.Authorization = `Bearer ${freshToken}`;
        return await api.request(config);
      } catch {
        announceSessionExpiry();
        return Promise.reject(toApiProblemError(error));
      }
    }

    return Promise.reject(toApiProblemError(error));
  },
);

export function newIdempotencyKey(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

export interface DownloadResult {
  filename: string;
  blob: Blob;
}

function filenameFromDisposition(disposition: string | null, fallback: string): string {
  if (!disposition) return fallback;
  const encoded = /filename\*=UTF-8''([^;]+)/i.exec(disposition)?.[1];
  if (encoded) {
    try {
      return decodeURIComponent(encoded).replace(/[/\\]/g, '-');
    } catch {
      // fall through to the quoted filename
    }
  }
  const quoted = /filename="?([^";]+)"?/i.exec(disposition)?.[1];
  return (quoted ?? fallback).replace(/[/\\]/g, '-');
}

/** Authenticated blob download; never exposes the refresh cookie as a plain link. */
export async function downloadAttachment(url: string, fallbackFilename: string): Promise<DownloadResult> {
  const response = await api.get<Blob>(url, { responseType: 'blob', headers: { Accept: 'application/pdf' } });
  const blob = response.data;
  const header = response.headers['content-disposition'];
  const filename = filenameFromDisposition(typeof header === 'string' ? header : null, fallbackFilename);

  if (typeof document !== 'undefined') {
    const objectUrl = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = objectUrl;
    anchor.download = filename;
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    URL.revokeObjectURL(objectUrl);
  }

  return { filename, blob };
}
