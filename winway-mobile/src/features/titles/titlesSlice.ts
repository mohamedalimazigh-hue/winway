import { createSlice, createAsyncThunk, PayloadAction } from '@reduxjs/toolkit';
import * as titlesApi from '../../services/api/titles';

export interface Title {
  id: string;
  name_ar: string;
  name_fr: string;
  category: 'jalel' | 'progress' | 'game' | 'challenge';
  icon: string;
  color: string;
  conditions: any;
  is_active: boolean;
}

export interface UserTitle {
  user_id: string;
  title_id: string;
  earned_at: number;
  is_active: boolean;
  name_ar?: string;
  name_fr?: string;
  icon?: string;
  color?: string;
  category?: string;
}

interface TitlesState {
  availableTitles: Title[];
  myTitles: UserTitle[];
  loading: boolean;
  error: string | null;
}

const initialState: TitlesState = {
  availableTitles: [],
  myTitles: [],
  loading: false,
  error: null,
};

export const loadTitles = createAsyncThunk(
  'titles/loadAll',
  async () => {
    return await titlesApi.fetchAllTitles();
  }
);

export const loadMyTitles = createAsyncThunk(
  'titles/loadMy',
  async () => {
    return await titlesApi.fetchMyTitles();
  }
);

export const activateTitle = createAsyncThunk(
  'titles/activate',
  async (titleId: string | null) => {
    return await titlesApi.setActiveTitle(titleId);
  }
);

const titlesSlice = createSlice({
  name: 'titles',
  initialState,
  reducers: {},
  extraReducers: (builder) => {
    builder
      // Load All
      .addCase(loadTitles.pending, (state) => { state.loading = true; })
      .addCase(loadTitles.fulfilled, (state, action) => {
        state.loading = false;
        state.availableTitles = action.payload;
      })
      .addCase(loadTitles.rejected, (state, action) => {
        state.loading = false;
        state.error = action.error.message || 'Failed to load titles';
      })
      // Load My
      .addCase(loadMyTitles.fulfilled, (state, action) => {
        state.myTitles = action.payload;
      })
      // Activate
      .addCase(activateTitle.fulfilled, (state, action) => {
        state.myTitles = action.payload; // Server returns updated list
      });
  },
});

export default titlesSlice.reducer;
