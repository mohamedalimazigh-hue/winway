import AsyncStorage from '@react-native-async-storage/async-storage';

const CURRENT_USER_KEY = 'local_current_user_uid';
const USERS_KEY = 'local_users_db'; // Map of email -> uid

// Helper to simulate network delay
const delay = (ms: number) => new Promise(res => setTimeout(res, ms));

export async function emailLogin(email: string, _password: string): Promise<any> {
  await delay(500);
  const usersJson = await AsyncStorage.getItem(USERS_KEY);
  const users = usersJson ? JSON.parse(usersJson) : {};
  const uid = users[email];

  // For local testing, we auto-create user if not found to make it easier
  if (!uid) {
    return emailSignup(email, _password);
  }

  await AsyncStorage.setItem(CURRENT_USER_KEY, uid);
  return { uid, email };
}

export async function emailSignup(email: string, _password: string): Promise<any> {
  await delay(500);
  const usersJson = await AsyncStorage.getItem(USERS_KEY);
  const users = usersJson ? JSON.parse(usersJson) : {};

  let uid = users[email];
  if (!uid) {
    uid = 'local_' + Date.now();
    users[email] = uid;
    await AsyncStorage.setItem(USERS_KEY, JSON.stringify(users));
  }

  await AsyncStorage.setItem(CURRENT_USER_KEY, uid);
  return { uid, email };
}

export async function logout() {
  await AsyncStorage.removeItem(CURRENT_USER_KEY);
}

export function observeAuth(callback: (user: any) => void) {
  // Check initial state
  AsyncStorage.getItem(CURRENT_USER_KEY).then(uid => {
    if (uid) {
      callback({ uid, email: 'local@user.com' });
    } else {
      callback(null);
    }
  });
  // Return dummy unsubscribe
  return () => {};
}
