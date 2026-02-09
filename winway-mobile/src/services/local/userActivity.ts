import AsyncStorage from '@react-native-async-storage/async-storage';
import {v4 as uuidv4} from 'uuid';

export type ActivityType = 'game_played' | 'daily_reward' | 'ad_watched' | 'admin_adjustment';

export type ActivityLog = {
  id: string;
  uid: string;
  type: ActivityType;
  gameId?: string; // e.g. 'mc_quiz', 'daily_quiz'
  details: string; // 'Won Quiz', 'Lost Quiz', 'Watched Ad'
  coinsChange: number; // +5, -5, 0
  timestamp: number;
};

const STORAGE_KEY = 'LOCAL_USER_ACTIVITY_LOGS';

export async function logActivity(uid: string, type: ActivityType, details: string, coinsChange: number, gameId?: string) {
  try {
    const logs = await getAllActivities();
    const newLog: ActivityLog = {
      id: uuidv4(),
      uid,
      type,
      details,
      coinsChange,
      gameId,
      timestamp: Date.now(),
    };
    logs.unshift(newLog); // Add to beginning
    // Limit log size to prevent storage overflow (e.g. 1000 entries)
    if (logs.length > 1000) {
      logs.length = 1000;
    }
    await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(logs));
    return newLog;
  } catch (e) {
    console.error('Failed to log activity', e);
  }
}

export async function getAllActivities(): Promise<ActivityLog[]> {
  try {
    const json = await AsyncStorage.getItem(STORAGE_KEY);
    return json != null ? JSON.parse(json) : [];
  } catch (e) {
    return [];
  }
}

export async function getUserActivity(uid: string): Promise<ActivityLog[]> {
  const all = await getAllActivities();
  return all.filter(log => log.uid === uid);
}

// Helper to calculate stats from activity
export async function getUserStatsFromActivity(uid: string) {
  const logs = await getUserActivity(uid);
  const gamesPlayed = logs.filter(l => l.type === 'game_played').length;
  // Assuming 'Won' in details or positive coin change implies win for now, 
  // or we can add 'result' field later. 
  // For now, let's assume if coinsChange > 0 in a game, it's a win.
  const gamesWon = logs.filter(l => l.type === 'game_played' && l.coinsChange > 0).length;
  
  return {
    gamesPlayed,
    gamesWon,
    winRate: gamesPlayed > 0 ? Math.round((gamesWon / gamesPlayed) * 100) + '%' : '0%'
  };
}
