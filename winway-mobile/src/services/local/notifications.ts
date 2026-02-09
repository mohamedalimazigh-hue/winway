import AsyncStorage from '@react-native-async-storage/async-storage';
import {v4 as uuidv4} from 'uuid';

export type Notification = {
  id: string;
  title: string;
  message: string;
  type: 'info' | 'reward' | 'system' | 'alert';
  targetUid?: string | null; // null = all users
  createdAt: string;
  read?: boolean; // local property when fetching for user
  data?: any; // extra data
};

const STORAGE_KEY = 'LOCAL_NOTIFICATIONS';
const READ_STATUS_KEY_PREFIX = 'NOTIF_READ_';

export async function sendNotification(title: string, message: string, targetUid?: string | null, type: Notification['type'] = 'info') {
  const notifs = await getAllNotificationsRaw();
  const newNotif: Notification = {
    id: uuidv4(),
    title,
    message,
    type,
    targetUid: targetUid || null,
    createdAt: new Date().toISOString(),
  };
  notifs.unshift(newNotif);
  await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(notifs));
  return newNotif;
}

export async function getAllNotificationsRaw(): Promise<Notification[]> {
  try {
    const json = await AsyncStorage.getItem(STORAGE_KEY);
    return json != null ? JSON.parse(json) : [];
  } catch {
    return [];
  }
}

export async function getUserNotifications(uid: string): Promise<Notification[]> {
  const all = await getAllNotificationsRaw();
  // Filter: targetUid matches OR targetUid is null (broadcast)
  const userNotifs = all.filter(n => !n.targetUid || n.targetUid === uid);
  
  // Check read status
  const readMapJson = await AsyncStorage.getItem(READ_STATUS_KEY_PREFIX + uid);
  const readMap = readMapJson ? JSON.parse(readMapJson) : {}; // { [notifId]: true }
  
  return userNotifs.map(n => ({
    ...n,
    read: !!readMap[n.id]
  }));
}

export async function markNotificationRead(uid: string, notifId: string) {
  const key = READ_STATUS_KEY_PREFIX + uid;
  const readMapJson = await AsyncStorage.getItem(key);
  const readMap = readMapJson ? JSON.parse(readMapJson) : {};
  readMap[notifId] = true;
  await AsyncStorage.setItem(key, JSON.stringify(readMap));
}

export async function getUnreadCount(uid: string): Promise<number> {
  const notifs = await getUserNotifications(uid);
  return notifs.filter(n => !n.read).length;
}

export async function deleteNotification(id: string) {
    const notifs = await getAllNotificationsRaw();
    const filtered = notifs.filter(n => n.id !== id);
    await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(filtered));
}
