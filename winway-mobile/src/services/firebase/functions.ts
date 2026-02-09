import {getFirebaseApp} from './app';
import {getFunctions, httpsCallable} from 'firebase/functions';

export async function callGrantDailyReward() {
  const fn = httpsCallable(getFunctions(getFirebaseApp()), 'grantDailyReward');
  const res = await fn({});
  return res.data as any;
}

export async function callGrantAdReward() {
  const fn = httpsCallable(getFunctions(getFirebaseApp()), 'grantAdReward');
  const res = await fn({});
  return res.data as any;
}

export async function callRedeemReferral(code: string) {
  const fn = httpsCallable(getFunctions(getFirebaseApp()), 'redeemReferral');
  const res = await fn({code});
  return res.data as any;
}

export async function callGenerateReferral() {
  const fn = httpsCallable(getFunctions(getFirebaseApp()), 'generateReferral');
  const res = await fn({});
  return res.data as any;
}

export async function callBindDevice(deviceId: string) {
  const fn = httpsCallable(getFunctions(getFirebaseApp()), 'bindDevice');
  const res = await fn({deviceId});
  return res.data as any;
}

export async function callGrantGameReward(gameId: string, level: number, score: number) {
  const fn = httpsCallable(getFunctions(getFirebaseApp()), 'grantGameReward');
  const res = await fn({gameId, level, score});
  return res.data as any;
}
