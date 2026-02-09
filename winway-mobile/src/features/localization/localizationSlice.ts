import {createSlice} from '@reduxjs/toolkit';

type State = {selectedLanguage: 'fr' | 'ar'}
const initialState: State = {selectedLanguage: 'fr'};

const slice = createSlice({
  name: 'localization',
  initialState,
  reducers: {
    setSelectedLanguage(state, action) {
      state.selectedLanguage = action.payload;
    },
  },
});

export const {setSelectedLanguage} = slice.actions;
export default slice.reducer;
