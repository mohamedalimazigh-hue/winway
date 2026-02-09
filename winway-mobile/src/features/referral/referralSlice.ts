import {createAsyncThunk, createSlice} from '@reduxjs/toolkit';
import {callGenerateReferral, callRedeemReferral} from '@services/firebase/functions';

type State = {code?: string; status: 'idle' | 'loading' | 'error'}
const initialState: State = {status: 'idle'};

export const redeemReferralCode = createAsyncThunk('referral/redeem', async ({code}: {code: string}) => {
  const res = await callRedeemReferral(code);
  return res;
});

export const generateReferralCode = createAsyncThunk('referral/generate', async () => {
  const res = await callGenerateReferral();
  return res.code as string;
});

const slice = createSlice({
  name: 'referral',
  initialState,
  reducers: {},
  extraReducers: builder => {
    builder
      .addCase(redeemReferralCode.pending, state => {
        state.status = 'loading';
      })
      .addCase(redeemReferralCode.fulfilled, state => {
        state.status = 'idle';
      })
      .addCase(redeemReferralCode.rejected, state => {
        state.status = 'error';
      })
      .addCase(generateReferralCode.pending, state => {
        state.status = 'loading';
      })
      .addCase(generateReferralCode.fulfilled, (state, action) => {
        state.code = action.payload;
        state.status = 'idle';
      })
      .addCase(generateReferralCode.rejected, state => {
        state.status = 'error';
      });
  },
});

export default slice.reducer;
