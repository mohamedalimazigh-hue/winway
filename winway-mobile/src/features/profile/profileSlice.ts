import {createAsyncThunk, createSlice} from '@reduxjs/toolkit';
import {getUserProfile, upsertUserProfile, syncUserFromCloud} from '@services/sync/userSync';
import {UserProfile} from '@services/api/users';

type State = {
  profile: UserProfile | null
  status: 'idle' | 'loading' | 'error'
}

const initialState: State = {profile: null, status: 'idle'};

export const loadProfile = createAsyncThunk('profile/load', async (uid: string) => {
  const p = await getUserProfile(uid);
  return p;
});

export const refreshProfile = createAsyncThunk('profile/refresh', async (uid: string) => {
  const p = await syncUserFromCloud(uid);
  return p;
});

export const updateLanguage = createAsyncThunk('profile/lang', async ({uid, lang}: {uid: string; lang: 'fr' | 'ar'}) => {
  await upsertUserProfile({uid, selectedLanguage: lang});
  return lang;
});

const slice = createSlice({
  name: 'profile',
  initialState,
  reducers: {},
  extraReducers: builder => {
    builder
      .addCase(loadProfile.pending, state => {
        state.status = 'loading';
      })
      .addCase(loadProfile.fulfilled, (state, action) => {
        state.profile = action.payload;
        state.status = 'idle';
      })
      .addCase(loadProfile.rejected, state => {
        state.status = 'error';
      })
      .addCase(refreshProfile.fulfilled, (state, action) => {
        if (action.payload) {
          state.profile = action.payload;
        }
      })
      .addCase(updateLanguage.fulfilled, (state, action) => {
        if (state.profile) {state.profile.selectedLanguage = action.payload;}
      });
  },
});

export default slice.reducer;
