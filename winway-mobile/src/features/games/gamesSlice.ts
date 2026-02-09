import {createSlice} from '@reduxjs/toolkit';

type GameProgress = {
  gameId: string
  level: number
  unlocked: boolean
  bestScore: number
}

type State = {
  progress: Record<string, GameProgress>
}

const initialState: State = {
  progress: {
    imageWord: {gameId: 'imageWord', level: 1, unlocked: true, bestScore: 0},
    musicQuiz: {gameId: 'musicQuiz', level: 1, unlocked: true, bestScore: 0},
    mcQuiz: {gameId: 'mcQuiz', level: 1, unlocked: true, bestScore: 0},
    memory: {gameId: 'memory', level: 1, unlocked: true, bestScore: 0},
    challenge: {gameId: 'challenge', level: 1, unlocked: true, bestScore: 0},
    reaction: {gameId: 'reaction', level: 1, unlocked: true, bestScore: 0},
  },
};

const slice = createSlice({
  name: 'games',
  initialState,
  reducers: {
    setProgress(state, action) {
      const p = action.payload as GameProgress;
      state.progress[p.gameId] = p;
    },
    setBestScore(state, action) {
      const {gameId, score} = action.payload as {gameId: string; score: number};
      const cur = state.progress[gameId];
      if (cur && score > cur.bestScore) {cur.bestScore = score;}
    },
  },
});

export const {setProgress, setBestScore} = slice.actions;
export default slice.reducer;
