import { upsertUserProfile, getUserProfile } from '../sync/userSync';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { logActivity } from './userActivity';

export async function getCurrentUid() {
  return await AsyncStorage.getItem('local_current_user_uid');
}

export async function callGrantDailyReward() {
  const uid = await getCurrentUid();
  if (!uid) {
    return;
  }
  const profile = await getUserProfile(uid) || { coins: 0, totalScore: 0, uid } as any;
  const reward = 50;
  profile.coins = (profile.coins || 0) + reward;
  await upsertUserProfile({ uid, ...profile });
  await AsyncStorage.setItem('lastDailyClaim', new Date().toISOString().split('T')[0]);
  
  await logActivity(uid, 'daily_reward', 'Daily Login Reward', reward);
  
  return { success: true };
}

export async function callGrantAdReward() {
  const uid = await getCurrentUid();
  if (!uid) {
    return;
  }
  const profile = await getUserProfile(uid) || { coins: 0, totalScore: 0, uid } as any;
  const reward = 20;
  profile.coins = (profile.coins || 0) + reward;
  await upsertUserProfile({ uid, ...profile });
  
  await logActivity(uid, 'ad_watched', 'Watch Ads Reward', reward);
  
  return { success: true };
}

export async function callRedeemReferral(_code: string) {
  // Mock logic
  return { success: true, bonus: 100 };
}

export async function callGenerateReferral() {
  const uid = await getCurrentUid();
  if (!uid) {
    return;
  }
  const code = 'REF-' + uid.slice(0, 5).toUpperCase();
  await upsertUserProfile({ uid, referralCode: code });
  return { code };
}

export async function callBindDevice(_deviceId: string) {
  return { success: true };
}

export async function callGrantGameReward(gameId: string, level: number, score: number) {
  const uid = await getCurrentUid();
  if (!uid) {
    return;
  }
  const profile = await getUserProfile(uid) || { coins: 0, totalScore: 0, uid } as any;
  
  // Logic: score is points, coins is fixed or derived.
  // For now, let's say coins = 10 usually.
  // But to be flexible, if score is small (like < 100), maybe it IS coins?
  // MCQuiz passes 'reward' (10) as score.
  // Let's keep existing logic: coins +10, score +score.
  
  const earnedCoins = 10;
  profile.coins = (profile.coins || 0) + earnedCoins;
  profile.totalScore = (profile.totalScore || 0) + score;
  await upsertUserProfile({ uid, ...profile });
  
  await logActivity(uid, 'game_played', `Played ${gameId} (Lvl ${level})`, earnedCoins, gameId);
  
  return { success: true, earned: earnedCoins };
}

