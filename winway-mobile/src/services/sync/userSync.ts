import {upsertUserProfile as localUpsert, getUserProfile as localGet} from '@services/local/users';
import {upsertUserProfile as apiUpsert, getUserProfile as apiGet} from '@services/api/users';
import NetInfo from '@react-native-community/netinfo';
import {UserProfile} from '@services/api/users';
import {isServerReachable} from '@services/api/client';

// Hybrid Sync Service
// 1. Reads from Local (Fast)
// 2. Writes to Local (Immediate) + Server (Background)
// 3. Syncs Server -> Local on startup/login if newer

export async function getUserProfile(uid: string): Promise<UserProfile | null> {
  // Always return local first for speed
  const local = await localGet(uid);
  
  // Background sync check (optional, or rely on explicit sync call)
  return local as UserProfile | null;
}

export async function upsertUserProfile(profile: Partial<UserProfile> & {uid: string}) {
  // 1. Save Local Immediately
  await localUpsert(profile);

  // 2. Try Save Server (Fire and Forget to avoid UI blocking)
  NetInfo.fetch().then(state => {
    if (state.isConnected) {
      isServerReachable().then(ok => {
        if (!ok) return;
      apiUpsert(profile)
        .then(() => console.log('Synced to server:', profile.uid))
        .catch(e => console.warn('Server sync failed (background):', e));
      });
    }
  });
}

export async function syncUserFromCloud(uid: string) {
  const state = await NetInfo.fetch();
  if (!state.isConnected) {return;}

  try {
    const ok = await isServerReachable();
    if (!ok) {return;}
    const cloud = await apiGet(uid);
    if (cloud) {
      // Merge strategy: Server wins or merge logic?
      // For now, let's assume Server is master if it exists
      await localUpsert({...cloud, uid});
      return cloud;
    } else {
        console.warn(`User ${uid} not found on server (session might be stale or server restarted).`);
    }
  } catch (e) {
    console.warn('Failed to fetch from cloud', e);
  }
}
