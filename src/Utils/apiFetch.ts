import { getApiHeader } from './helper';

export interface ApiFetchOptions extends Omit<RequestInit, 'headers'> {
  headers?: Record<string, string>;
  query?: Record<string, string | number | boolean>;
  retries?: number;          // number of retry attempts
  retryDelay?: number;       // base delay in ms
}

/**
 * Global fetch with retry, auth, error handling, and type-safe response.
 */
export async function apiFetch<T = any>(
  endpoint: string,
  options: ApiFetchOptions = {}
): Promise<T> {
  const {
    retries = 3,
    retryDelay = 500,
    query,
    headers: customHeaders,
    ...fetchOptions
  } = options;

  const { token, header: authHeaders } = getApiHeader();

  if (!token) {
    throw new Error('Missing authentication token');
  }

  // Build query string
  let url = endpoint;
  if (query) {
    const params = new URLSearchParams();
    for (const [key, value] of Object.entries(query)) {
      params.append(key, String(value));
    }
    url += `?${params.toString()}`;
  }

  const headers: Record<string, string> = {
    ...authHeaders,
    ...customHeaders,
  };

  // Retry with exponential backoff
  for (let attempt = 0; attempt <= retries; attempt++) {
    try {
      const res = await fetch(url, {
        ...fetchOptions,
        headers,
        credentials: 'include',
      });

      let data: any;
      try {
        data = await res.json();
      } catch {
        data = { message: res.statusText };
      }

      if (!res.ok) {
        throw new Error(data?.message || `HTTP ${res.status}`);
      }

      return data as T;
    } catch (err: any) {
      const isLastAttempt = attempt === retries;
      const delay = retryDelay * 2 ** attempt;

      if (isLastAttempt) {
        console.error(`[apiFetch] Failed after ${attempt + 1} attempts:`, err.message);
        throw err;
      }

      console.warn(`[apiFetch] Retry ${attempt + 1}/${retries} after ${delay}ms:`, err.message);
      await new Promise((resolve) => setTimeout(resolve, delay));
    }
  }

  throw new Error('Unexpected error in apiFetch retry loop');
}

/*
//get with retry
const wallet = await apiFetch<WalletBalance>('/api/wallet', {
  retries: 2,
  retryDelay: 300,
});

//post with body + retry

*/