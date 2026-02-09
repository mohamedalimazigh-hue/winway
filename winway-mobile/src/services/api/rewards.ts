import {apiFetch} from './client';

export async function callGrantDailyReward() {
  return apiFetch('/rewards/daily', {method: 'POST'});
}

export async function callGrantAdReward() {
  return apiFetch('/rewards/ad', {method: 'POST'});
}

export async function callStartGame(gameId: string, level: number) {
  return apiFetch('/rewards/game/start', {method: 'POST', body: JSON.stringify({gameId, level})});
}

export async function callGrantGameReward(token: string, score: number) {
  return apiFetch('/rewards/game', {method: 'POST', body: JSON.stringify({token, score})});
}
