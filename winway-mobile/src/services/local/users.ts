import AsyncStorage from '@react-native-async-storage/async-storage';

const PROFILES_PREFIX = 'local_profile_';

export type UserProfile = {
  uid: string
  numericId?: number // Added numeric ID
  username: string
  email?: string
  mobile?: string
  avatar?: string
  coins: number
  totalScore: number
  rank?: number
  selectedLanguage: 'fr' | 'ar'
  createdAt: any
  status?: 'active' | 'banned' | 'inactive'
  loginType?: 'google' | 'apple' | 'email' | 'guest'
  referralCode?: string
  isAdmin?: boolean
  role?: 'user' | 'admin' | 'super_admin'
  completedLevels?: string[]
  badges?: string[] // Added for Delice Farm badges
  unlockedRegions?: string[] // Added for Delice Farm region progress
}

export async function upsertUserProfile(profile: Partial<UserProfile> & {uid: string}) {
  const key = PROFILES_PREFIX + profile.uid;
  const existingJson = await AsyncStorage.getItem(key);
  const existing = existingJson ? JSON.parse(existingJson) : {};
  
  // Auto-generate numeric ID if not present
  let numericId = existing.numericId || profile.numericId;
  if (!numericId) {
    // Generate a simple numeric ID based on timestamp + random
    numericId = Math.floor(Date.now() / 1000) - 1700000000 + Math.floor(Math.random() * 1000);
  }

  const merged = {
    ...existing,
    ...profile,
    numericId,
    coins: profile.coins ?? existing.coins ?? 0,
    totalScore: profile.totalScore ?? existing.totalScore ?? 0,
    completedLevels: profile.completedLevels ?? existing.completedLevels ?? [],
    badges: profile.badges ?? existing.badges ?? [],
    unlockedRegions: profile.unlockedRegions ?? existing.unlockedRegions ?? [],
  };
  await AsyncStorage.setItem(key, JSON.stringify(merged));
}

export async function getUserProfile(uid: string): Promise<UserProfile | null> {
  const key = PROFILES_PREFIX + uid;
  const json = await AsyncStorage.getItem(key);
  return json ? JSON.parse(json) : null;
}

export async function getAllUsers(): Promise<UserProfile[]> {
  const keys = await AsyncStorage.getAllKeys();
  const profileKeys = keys.filter(k => k.startsWith(PROFILES_PREFIX));
  const pairs = await AsyncStorage.multiGet(profileKeys);
  return pairs.map(([_, val]) => val ? JSON.parse(val) : null).filter(Boolean);
}

export async function searchUsers(q: string): Promise<UserProfile[]> {
  const all = await getAllUsers();
  const lower = q.toLowerCase();
  return all.filter(u =>
    u.username.toLowerCase().includes(lower) ||
    u.uid.toLowerCase().includes(lower)
  );
}
