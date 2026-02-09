import {createAsyncThunk, createSlice} from '@reduxjs/toolkit';
import {getAllUsers} from '@services/api/users';
import AsyncStorage from '@react-native-async-storage/async-storage';

type Entry = {uid: string; username: string; totalScore: number; rank?: number}
type State = {global: Entry[]; weekly: Entry[]; status: 'idle' | 'loading' | 'error'}
const initialState: State = {global: [], weekly: [], status: 'idle'};

export const loadLeaderboards = createAsyncThunk('leaderboard/load', async () => {
  try {
    // 1. Try fetching from Server
    const profiles = await getAllUsers();
    if (profiles && profiles.length > 0) {
      const sorted = profiles.sort((a, b) => (b.totalScore || 0) - (a.totalScore || 0));
      const entries = sorted.map((p, i) => ({
        uid: p.uid,
        username: p.username || 'Player',
        totalScore: p.totalScore || 0,
        rank: i + 1,
      }));
      return {global: entries, weekly: entries};
    }
  } catch (e) {
    console.warn('Leaderboard fetch failed, falling back to local', e);
  }

  // 2. Fallback to Local Storage
  const keys = await AsyncStorage.getAllKeys();
  const profileKeys = keys.filter(k => k.startsWith('local_profile_'));
  const pairs = await AsyncStorage.multiGet(profileKeys);
  const profiles = pairs.map(([_k, v]) => v ? JSON.parse(v) : null).filter(Boolean);

  const sorted = profiles.sort((a, b) => (b.totalScore || 0) - (a.totalScore || 0));
  const entries = sorted.map((p, i) => ({
    uid: p.uid,
    username: p.username || 'Player',
    totalScore: p.totalScore || 0,
    rank: i + 1,
  }));

  return {global: entries, weekly: entries};
});

/*
export const loadLeaderboards = createAsyncThunk('leaderboard/load', async () => {
  const db = getFirestore(getFirebaseApp());
  const globalQ = query(collection(db, 'users'), orderBy('totalScore', 'desc'), limit(50));
  const weeklyQ = query(collection(db, 'leaderboards_weekly'), orderBy('score', 'desc'), limit(50));
  const globalSnap = await getDocs(globalQ);
  const weeklySnap = await getDocs(weeklyQ);
  const global = globalSnap.docs.map(d => ({uid: d.id, username: d.data().username, totalScore: d.data().totalScore || 0}));
  const weekly = weeklySnap.docs.map(d => ({uid: d.id, username: d.data().username, totalScore: d.data().score || 0}));
  return {global, weekly};
});
*/

const slice = createSlice({
  name: 'leaderboard',
  initialState,
  reducers: {},
  extraReducers: builder => {
    builder
      .addCase(loadLeaderboards.pending, state => {
        state.status = 'loading';
      })
      .addCase(loadLeaderboards.fulfilled, (state, action) => {
        state.global = action.payload.global;
        state.weekly = action.payload.weekly;
        state.status = 'idle';
      })
      .addCase(loadLeaderboards.rejected, state => {
        state.status = 'error';
      });
  },
});

export default slice.reducer;
