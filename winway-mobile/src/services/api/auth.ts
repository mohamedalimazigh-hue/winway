import {apiFetch, setToken} from './client';
import AsyncStorage from '@react-native-async-storage/async-storage';

const CURRENT_USER_KEY = 'api_current_uid';

export async function emailLogin(email: string, password: string) {
  const data = await apiFetch('/auth/login', {method: 'POST', body: JSON.stringify({email, password})});
  await setToken(data.token);
  await AsyncStorage.setItem(CURRENT_USER_KEY, data.uid);
  return {
      uid: data.uid, 
      email, 
      username: data.username, 
      coins: data.coins, 
      referralCode: data.referralCode
  };
}

export async function emailSignup(email: string, password: string, referralCode?: string) {
  const data = await apiFetch('/auth/signup', {method: 'POST', body: JSON.stringify({email, password, referralCode})});
  await setToken(data.token);
  await AsyncStorage.setItem(CURRENT_USER_KEY, data.uid);
  return {
      uid: data.uid, 
      email, 
      username: data.username, 
      coins: data.coins, 
      referralCode: data.referralCode
  };
}

export async function socialLogin(provider: string, email: string, username?: string) {
  const data = await apiFetch('/auth/social-login', {method: 'POST', body: JSON.stringify({provider, email, username})});
  await setToken(data.token);
  await AsyncStorage.setItem(CURRENT_USER_KEY, data.uid);
  return {
      uid: data.uid, 
      email: data.email || email, 
      username: data.username, 
      coins: data.coins, 
      referralCode: data.referralCode
  };
}

export async function requestPasswordReset(email: string) {
  return apiFetch('/auth/reset-password', {method: 'POST', body: JSON.stringify({email})});
}

export async function logout() {
  await AsyncStorage.removeItem(CURRENT_USER_KEY);
  await AsyncStorage.removeItem('api_token');
}

export function observeAuth(callback: (user: any) => void) {
  AsyncStorage.getItem(CURRENT_USER_KEY).then(uid => {
    if (uid) {callback({uid, email: 'api@user.com'});}
    else {callback(null);}
  });
  return () => {};
}
