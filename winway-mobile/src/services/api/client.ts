import AsyncStorage from '@react-native-async-storage/async-storage';
import { SERVER_URL } from '../../config';

const BASE_URL = SERVER_URL;

const TOKEN_KEY = 'api_token';

export async function setToken(token: string) {
  await AsyncStorage.setItem(TOKEN_KEY, token);
}

export async function getToken() {
  return AsyncStorage.getItem(TOKEN_KEY);
}

export async function apiFetch(path: string, opts: any = {}) {
  const token = await getToken();
  const headers = {
    'Content-Type': 'application/json',
    ...(opts.headers || {}),
    ...(token ? {'Authorization': `Bearer ${token}`} : {}),
  };
  const url = `${BASE_URL}${path}`;
  console.log(`[API] Fetching ${url} ...`);
  
  try {
    const res = await fetch(url, {...opts, headers});
    if (!res.ok) {
      const text = await res.text();
      let err;
      try {
        err = JSON.parse(text);
      } catch {
        err = { error: text || `HTTP ${res.status}` };
      }
      
      if (res.status === 404) {
          console.warn(`[API] 404 Not Found: ${url}`);
      } else {
          console.error(`[API] Error ${res.status}:`, err);
      }
      
      const errorMsg = err.error || `HTTP ${res.status}`;
      throw new Error(errorMsg);
    }
    return res.json();
  } catch (e: any) {
    // Avoid double logging for HTTP errors we just threw
    if (e.message && (e.message.startsWith('HTTP ') || e.message === 'not found' || e.message === 'user not found')) {
        throw e;
    }

    console.error(`[API] Network/Fetch Error:`, e);
    // If it's a network error, throw a friendly message
    if (e.message.includes('Network request failed') || e.message.includes('Failed to fetch')) {
       throw new Error(`تعذر الاتصال بالسيرفر (${BASE_URL}). تأكد من تشغيل السيرفر.`);
    }
    throw e;
  }
}

export async function isServerReachable(): Promise<boolean> {
  try {
    const res = await fetch(`${BASE_URL}/health`);
    return !!res.ok;
  } catch {
    return false;
  }
}
