import { getApiHeader, getApiBaseURL } from './helper';

export async function fetchData<T = any>(
                                        url: string,
                                        params?: Record<string, string | number | boolean>
                                    ): Promise<T> 
{
  const apiHeader = getApiHeader();

  if (!apiHeader.token) {
    throw new Error("Missing JWT token");
  }

  console.log("[fetchData] Refreshing cache...");

  const apiParams = new URLSearchParams({
    token: apiHeader.token,
  });

  if (params) {
    for (const [key, value] of Object.entries(params)) {
      apiParams.append(key, String(value));
    }
  }

  const finalUrl = `${getApiBaseURL()}/${url}?${apiParams.toString()}`;
  console.log("[fetchData] Fetching:", finalUrl);

  const res = await fetch(finalUrl, {
    headers: {
      ...apiHeader.header,
    },
    credentials: 'include', // optional, if using cookies
  });

  if (!res.ok) {
    throw new Error(`fetchData failed: HTTP ${res.status}`);
  }

  const result = await res.json();
  console.log("[fetchData] Response:", result);

  return result.data ?? result; // fallback if .data doesn't exist
}
