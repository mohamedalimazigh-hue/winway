import {createSlice} from '@reduxjs/toolkit';

type State = {rewardedReady: boolean; lastReward?: number}
const initialState: State = {rewardedReady: false};

const slice = createSlice({
  name: 'ads',
  initialState,
  reducers: {
    setRewardedReady(state, action) {
      state.rewardedReady = action.payload;
    },
    setLastReward(state, action) {
      state.lastReward = action.payload;
    },
  },
});

export const {setRewardedReady, setLastReward} = slice.actions;
export default slice.reducer;
