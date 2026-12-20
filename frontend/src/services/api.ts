import type {
  DegradeResponse,
  HealthResponse,
  ModelInfo,
  RestoreResponse,
} from '../types/studio';

const DEFAULT_API_BASE = (
  import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000'
).replace(/\/+$/, '');

const STORAGE_KEY = 'imagerestore_api_base_url';

export function getApiBaseUrl(): string {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved && saved.trim()) {
      return saved.trim().replace(/\/+$/, '');
    }
  } catch {
    // ignore storage errors
  }
  return DEFAULT_API_BASE;
}

export function setApiBaseUrl(url: string): void {
  try {
    const cleaned = url.trim().replace(/\/+$/, '');
    if (cleaned) {
      localStorage.setItem(STORAGE_KEY, cleaned);
    } else {
      localStorage.removeItem(STORAGE_KEY);
    }
  } catch {
    // ignore storage errors
  }
}

async function parseErrorMessage(response: Response): Promise<string> {
  try {
    const data = await response.json();
    if (typeof data?.detail === 'string') return data.detail;
    if (typeof data?.message === 'string') return data.message;
  } catch {
    // fallback
  }
  return `Request failed with status ${response.status}`;
}

async function safeFetch(input: string, init?: RequestInit): Promise<Response> {
  try {
    return await fetch(input, init);
  } catch {
    const baseUrl = getApiBaseUrl();
    const isHostedSite =
      typeof window !== 'undefined' &&
      !['localhost', '127.0.0.1'].includes(window.location.hostname);
    if (isHostedSite && baseUrl.includes('localhost')) {
      throw new Error(
        'Live site is still pointing to http://localhost:8000. Deploy the backend/ folder (e.g. Render or Railway) and set VITE_API_BASE_URL in Netlify (or update it in Settings).'
      );
    }
    throw new Error(
      `Cannot reach backend at ${baseUrl}. Make sure the FastAPI server is running.`
    );
  }
}

export async function checkHealth(): Promise<HealthResponse> {
  const res = await safeFetch(`${getApiBaseUrl()}/health`);
  if (!res.ok) {
    throw new Error(await parseErrorMessage(res));
  }
  return res.json();
}

export async function fetchModelInfo(): Promise<ModelInfo> {
  const res = await safeFetch(`${getApiBaseUrl()}/model-info`);
  if (!res.ok) {
    throw new Error(await parseErrorMessage(res));
  }
  return res.json();
}

export async function degradeImageApi(
  file: Blob,
  blur: number,
  noise: number
): Promise<DegradeResponse> {
  const formData = new FormData();
  formData.append('file', file, 'image.png');
  formData.append('blur', String(blur));
  formData.append('noise', String(noise));

  const res = await safeFetch(`${getApiBaseUrl()}/degrade`, {
    method: 'POST',
    body: formData,
  });
  if (!res.ok) {
    throw new Error(await parseErrorMessage(res));
  }
  return res.json();
}

export async function restoreImageApi(
  file: Blob,
  preserveAspectRatio = true
): Promise<RestoreResponse> {
  const formData = new FormData();
  formData.append('file', file, 'degraded.png');
  formData.append('preserve_aspect_ratio', String(preserveAspectRatio));

  const res = await safeFetch(`${getApiBaseUrl()}/restore`, {
    method: 'POST',
    body: formData,
  });
  if (!res.ok) {
    throw new Error(await parseErrorMessage(res));
  }
  return res.json();
}
