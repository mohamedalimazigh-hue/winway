import { SERVER_URL } from '../../../config';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { v4 as uuidv4 } from 'uuid';

export type SponsorGame = {
  id: string;
  name: string;
  type: 'memory' | 'quiz' | 'puzzle';
  logoUrl?: string;
  bannerUrl?: string;
  isActive: boolean;
  createdAt: number;
  updatedAt?: number; // Added for sync
  config: any;
};

const STORAGE_KEY = 'LOCAL_SPONSOR_GAMES_V2';

async function tryFetch(url: string, opts?: any) {
  try {
    const res = await fetch(url, opts);
    if (!res.ok) return null;
    return res;
  } catch {
    return null;
  }
}

async function getLocalGames(): Promise<SponsorGame[]> {
  const raw = await AsyncStorage.getItem(STORAGE_KEY);
  if (raw) return JSON.parse(raw);
  const seed: SponsorGame[] = [];
  await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(seed));
  return seed;
}

// Robust Sync Strategy: Merge Server and Local based on updatedAt
export async function getSponsorGames(): Promise<SponsorGame[]> {
  const localGames = await getLocalGames();
  const serverRes = await tryFetch(`${SERVER_URL}/sponsors`);
  let serverGames: SponsorGame[] = [];
  
  if (serverRes) {
      serverGames = await serverRes.json();
  }

  // Map by ID
  const map = new Map<string, SponsorGame>();
  
  // Add local games first
  localGames.forEach(g => map.set(g.id, g));
  
  // Merge server games
  serverGames.forEach(sg => {
      const existing = map.get(sg.id);
      if (!existing) {
          map.set(sg.id, sg);
      } else {
          // If server is newer, replace. If local is newer (offline edit), keep local.
          // If timestamps missing, prefer Server as source of truth.
          const serverTime = sg.updatedAt || sg.createdAt || 0;
          const localTime = existing.updatedAt || existing.createdAt || 0;
          
          if (serverTime >= localTime) {
              map.set(sg.id, sg);
          }
      }
  });

  const merged = Array.from(map.values()).sort((a, b) => b.createdAt - a.createdAt);
  
  // Update local storage with merged state to keep it fresh
  await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(merged));
  
  return merged;
}

export async function saveSponsorGame(game: SponsorGame): Promise<void> {
  // Always update local storage first (Optimistic UI)
  const now = Date.now();
  const gameToSave = { ...game, updatedAt: now };
  
  const list = await getLocalGames();
  const idx = list.findIndex(g => g.id === game.id);
  if (idx === -1) {
    list.push(gameToSave);
  } else {
    list[idx] = {...list[idx], ...gameToSave};
  }
  await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(list));

  // Try Server Update
  await tryFetch(`${SERVER_URL}/sponsors/${game.id}`, {
    method: 'PATCH',
    headers: {'Content-Type': 'application/json'},
    body: JSON.stringify(gameToSave)
  });
}

export async function createSponsorGame(name: string, type: SponsorGame['type']): Promise<SponsorGame> {
  const now = Date.now();
  const item: SponsorGame = { id: uuidv4(), name, type, isActive: false, createdAt: now, updatedAt: now, config: {} };
  
  // Save Local
  const list = await getLocalGames();
  list.unshift(item);
  await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(list));

  // Try Server
  await tryFetch(`${SERVER_URL}/sponsors`, {
    method: 'POST',
    headers: {'Content-Type': 'application/json'},
    body: JSON.stringify(item)
  });
  
  return item;
}

export async function deleteSponsorGame(id: string): Promise<void> {
  // Update Local
  const list = await getLocalGames();
  const updated = list.filter(g => g.id !== id);
  await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(updated));

  // Try Server
  await tryFetch(`${SERVER_URL}/sponsors/${id}`, { method: 'DELETE' });
}

export async function updateSponsorGame(game: SponsorGame): Promise<void> {
    return saveSponsorGame(game);
}
