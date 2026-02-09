import {apiFetch} from './client';

export type UserProfile = {
  uid: string;
  username: string;
  coins: number;
  totalScore: number;
  rank?: number;
  role?: 'user' | 'admin' | 'super_admin';
  selectedLanguage?: 'fr' | 'ar';
  avatar?: string;
  referralCode?: string;
  isAdmin?: boolean;
  completedLevels?: string[];
  badges?: string[];
  unlockedRegions?: string[];
  delice_max_level?: number;
  delice_stars?: number;
  facebook_follow_reward_claimed?: boolean;
  email_verified?: boolean;
}

export async function getUserProfile(uid: string): Promise<UserProfile | null> {
  try {
    return await apiFetch(`/users/${uid}`, {method: 'GET'});
  } catch {
    return null;
  }
}

export async function upsertUserProfile(profile: Partial<UserProfile> & {uid: string}) {
  return apiFetch(`/users/${profile.uid}`, {method: 'PATCH', body: JSON.stringify(profile)});
}

export async function getAllUsers(): Promise<UserProfile[]> {
  return apiFetch('/users', {method: 'GET'});
}

export async function searchUsers(q: string): Promise<UserProfile[]> {
  return apiFetch(`/users/search?q=${encodeURIComponent(q)}`, {method: 'GET'});
}
