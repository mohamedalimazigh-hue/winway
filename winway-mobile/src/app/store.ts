import {configureStore} from '@reduxjs/toolkit';
import authReducer from '@features/auth/authSlice';
import profileReducer from '@features/profile/profileSlice';
import localizationReducer from '@features/localization/localizationSlice';
import rewardsReducer from '@features/rewards/rewardsSlice';
import gamesReducer from '@features/games/gamesSlice';
import leaderboardReducer from '@features/leaderboard/leaderboardSlice';
import referralReducer from '@features/referral/referralSlice';
import adsReducer from '@features/ads/adsSlice';
import titlesReducer from '@features/titles/titlesSlice';

export const store = configureStore({
  reducer: {
    auth: authReducer,
    profile: profileReducer,
    localization: localizationReducer,
    rewards: rewardsReducer,
    games: gamesReducer,
    leaderboard: leaderboardReducer,
    referral: referralReducer,
    ads: adsReducer,
    titles: titlesReducer,
  },
});

export type RootState = ReturnType<typeof store.getState>
export type AppDispatch = typeof store.dispatch
