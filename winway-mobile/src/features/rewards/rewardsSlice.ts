import {createAsyncThunk, createSlice} from '@reduxjs/toolkit';
import AsyncStorage from '@react-native-async-storage/async-storage';
import dayjs from 'dayjs';
// import {callGrantDailyReward} from '@services/firebase/functions';
import {callGrantDailyReward} from '@services/local/functions';
// import {callGrantDailyReward} from '@services/local/functions';

type State = {coins: number; lastDailyClaim?: string; streak: number}
const initialState: State = {coins: 0, streak: 0};

export const claimDailyReward = createAsyncThunk('rewards/daily', async (_uid: string) => {
  const today = dayjs().format('YYYY-MM-DD');
  const last = await AsyncStorage.getItem('lastDailyClaim');
  let streak = parseInt((await AsyncStorage.getItem('streak')) || '0', 10);

  // Check if already claimed today
  if (last === today) {
    return {coins: 0, last: last, streak, claimed: true};
  }

  let reward = 50; // Fixed reward for now, can be dynamic based on streak later
  if (last && dayjs(last).add(1, 'day').isSame(dayjs(), 'day')) {
    streak += 1;
    // reward += streak * 2; // Optional: Bonus for streak
  } else {
    streak = 1;
  }

  try {
    await callGrantDailyReward();
    await AsyncStorage.setItem('lastDailyClaim', today);
    await AsyncStorage.setItem('streak', String(streak));
    return {coins: reward, last: today, streak, claimed: false};
  } catch (e) {
    console.error('Failed to claim daily reward (server), falling back to local:', e);
    // Fallback to local claim if server fails
    await AsyncStorage.setItem('lastDailyClaim', today);
    await AsyncStorage.setItem('streak', String(streak));
    return {coins: reward, last: today, streak, claimed: false};
  }
});

const slice = createSlice({
  name: 'rewards',
  initialState,
  reducers: {
    setCoins(state, action) {
      state.coins = action.payload;
    },
  },
  extraReducers: builder => {
    builder.addCase(claimDailyReward.fulfilled, (state, action) => {
      state.coins += action.payload.coins;
      state.lastDailyClaim = action.payload.last;
      state.streak = action.payload.streak;
    });
  },
});

export const {setCoins} = slice.actions;
export default slice.reducer;
