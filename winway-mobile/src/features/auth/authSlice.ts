import {createAsyncThunk, createSlice} from '@reduxjs/toolkit';
// import {emailLogin, emailSignup, logout, observeAuth} from '@services/firebase/auth';
// import {upsertUserProfile} from '@services/firebase/users';
import {emailLogin, emailSignup, logout, observeAuth} from '@services/api/auth';
import {upsertUserProfile, syncUserFromCloud} from '@services/sync/userSync';
import {loadProfile} from '@features/profile/profileSlice';
import AsyncStorage from '@react-native-async-storage/async-storage';

type AuthState = {
  uid: string | null
  status: 'idle' | 'loading' | 'authenticated' | 'error'
  error?: string
}

const initialState: AuthState = {uid: null, status: 'idle'};

export const loginWithEmail = createAsyncThunk('auth/loginEmail', async ({email, password}: {email: string; password: string}, {dispatch}) => {
  const user = await emailLogin(email, password);
  // Try sync from cloud first
  await syncUserFromCloud(user.uid);
  
  await upsertUserProfile({
      uid: user.uid, 
      username: user.username || user.email?.split('@')[0] || 'Player',
      referralCode: user.referralCode,
      coins: user.coins
  });
  // Sync local current user
  await AsyncStorage.setItem('local_current_user_uid', user.uid);
  dispatch(loadProfile(user.uid));
  return user.uid;
});

export const signupWithEmail = createAsyncThunk('auth/signupEmail', async ({email, password, referralCode}: {email: string; password: string; referralCode?: string}, {dispatch}) => {
  const user = await emailSignup(email, password, referralCode);
  await upsertUserProfile({
      uid: user.uid, 
      username: user.username || user.email?.split('@')[0] || 'Player',
      referralCode: user.referralCode,
      coins: user.coins
  });
  // Sync local current user
  await AsyncStorage.setItem('local_current_user_uid', user.uid);
  dispatch(loadProfile(user.uid));
  return user.uid;
});

export const loginWithSocial = createAsyncThunk('auth/social', async ({provider, email, username}: {provider: string; email: string; username?: string}, {dispatch}) => {
  const user = await socialLogin(provider, email, username);
  await upsertUserProfile({
      uid: user.uid, 
      username: user.username || user.email?.split('@')[0] || 'Player',
      referralCode: user.referralCode,
      coins: user.coins
  });
  await AsyncStorage.setItem('local_current_user_uid', user.uid);
  dispatch(loadProfile(user.uid));
  return user.uid;
});

export const signOutThunk = createAsyncThunk('auth/signOut', async () => {
  await logout();
  await AsyncStorage.removeItem('local_current_user_uid');
});

const slice = createSlice({
  name: 'auth',
  initialState,
  reducers: {
    setAuthenticated(state, action) {
      state.uid = action.payload;
      state.status = action.payload ? 'authenticated' : 'idle';
    },
  },
  extraReducers: builder => {
    builder
      .addCase(loginWithEmail.pending, state => {
        state.status = 'loading';
      })
      .addCase(loginWithEmail.fulfilled, (state, action) => {
        state.uid = action.payload;
        state.status = 'authenticated';
      })
      .addCase(loginWithEmail.rejected, (state, action) => {
        state.status = 'error';
        state.error = action.error.message;
      })
      .addCase(signupWithEmail.pending, state => {
        state.status = 'loading';
      })
      .addCase(signupWithEmail.fulfilled, (state, action) => {
        state.uid = action.payload;
        state.status = 'authenticated';
      })
      .addCase(signupWithEmail.rejected, (state, action) => {
        state.status = 'error';
        state.error = action.error.message;
      })
      .addCase(loginWithSocial.pending, state => {
        state.status = 'loading';
      })
      .addCase(loginWithSocial.fulfilled, (state, action) => {
        state.uid = action.payload;
        state.status = 'authenticated';
      })
      .addCase(loginWithSocial.rejected, (state, action) => {
        state.status = 'error';
        state.error = action.error.message;
      })
      .addCase(signOutThunk.fulfilled, state => {
        state.uid = null;
        state.status = 'idle';
      });
  },
});

export const {setAuthenticated} = slice.actions;
export default slice.reducer;

export function initAuthObserver(dispatch: any) {
  observeAuth(async user => {
    dispatch(setAuthenticated(user?.uid || null));
    if (user?.uid) {
      await AsyncStorage.setItem('local_current_user_uid', user.uid);
      // Try background sync
      syncUserFromCloud(user.uid).then(() => {
        dispatch(loadProfile(user.uid));
      });
    } else {
      await AsyncStorage.removeItem('local_current_user_uid');
    }
  });
}
