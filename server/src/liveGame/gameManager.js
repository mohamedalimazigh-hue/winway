import fs from 'fs';
import path from 'path';

const BAD_WORDS_FILE = path.join(process.cwd(), 'data', 'bad_words.json');
let BAD_WORDS = [];

try {
  const raw = fs.readFileSync(BAD_WORDS_FILE, 'utf-8');
  BAD_WORDS = JSON.parse(raw);
} catch (e) {
  console.error('Failed to load bad words, using fallback.', e);
  BAD_WORDS = ['zebbi', 'zabi', 'nayek', 'fuck'];
}

class GameManager {
  constructor(io, db) {
    this.io = io;
    this.db = db;
    this.state = {
      status: 'idle', // idle, active, finished, scheduled, voting
      question: null, // { text, answer } or { text, options: [A, B], correct: ? }
      mode: 'guess', // 'guess' (original) or 'vote' (People's Choice)
      startTime: null,
      winner: null,
      guesses: [], // Approved guesses to show on screen
      votes: { A: 0, B: 0 }, // For voting mode
      totalVotes: 0,
      userVotes: {}, // uid -> 'A' | 'B'
      userNames: {}, // uid -> username
      leaderboard: {}, // uid -> { score, username }
      scheduledEnd: null, // timestamp in ms
      scheduledTitle: null, // challenge title or message
      scheduledMode: null, // 'guess' | 'vote'
    };
    this.lastGuessTime = new Map(); // User ID -> Timestamp
    this.sequence = [];
    this.sequenceIndex = -1;
    this.sequenceActive = false;
    this.roundTimer = null;
    this.nextRoundTimer = null;
  }

  // --- Scheduled Countdown ---
  scheduleEvent({ title, mode, minutes, firstQ, scheduledAt, questions }) {
    const durationMs = Math.max(1, minutes || 30) * 60 * 1000;
    const endTs = scheduledAt && scheduledAt > Date.now() ? scheduledAt : (Date.now() + durationMs);
    this.scheduledStartData = { mode: mode || 'vote', firstQ: firstQ || null, questions: questions || null };
    this.state = {
      ...this.state,
      status: 'scheduled',
      scheduledEnd: endTs,
      scheduledTitle: title || 'حدث مباشر',
      scheduledMode: mode || 'vote',
    };
    this.io.emit('game_state', this.state);
    setTimeout(() => {
      if (this.state.status === 'scheduled') {
        const data = this.scheduledStartData;
        this.scheduledStartData = null;
        if (data && data.mode === 'vote') {
          if (data.questions && Array.isArray(data.questions) && data.questions.length > 0) {
            this.startChallengeSequence(data.questions);
          } else if (data.firstQ) {
            this.startVotingRound(data.firstQ.text, data.firstQ.A, data.firstQ.B);
          } else {
            this.state.status = 'idle';
            this.io.emit('game_state', this.state);
          }
        } else {
          this.state.status = 'idle';
          this.io.emit('game_state', this.state);
        }
      }
    }, Math.max(0, endTs - Date.now()));
  }

  // --- Voting Mode (People's Choice) ---
  
  startVotingRound(question, optionA, optionB, duration = 30) {
    if (this.roundTimer) {
      clearTimeout(this.roundTimer);
      this.roundTimer = null;
    }
    this.state = {
      ...this.state,
      status: 'voting',
      mode: 'vote',
      question: { text: question, options: { A: optionA, B: optionB } },
      votes: { A: 0, B: 0 },
      totalVotes: 0,
      userVotes: {},
      startTime: Date.now(),
      endTime: Date.now() + (duration * 1000),
      winner: null,
    };
    
    this.io.emit('game_state', this.state);

    // Auto-end round
    this.roundTimer = setTimeout(() => {
        if (this.state.status === 'voting') {
            this.endVotingRound();
        }
        this.roundTimer = null;
    }, duration * 1000);
  }

  handleVote(user, choice) { // choice: 'A' or 'B'
    if (this.state.status !== 'voting') return;
    if (this.state.userVotes[user.uid]) return; // Already voted

    this.state.userVotes[user.uid] = choice;
    this.state.userNames[user.uid] = user.username || this.state.userNames[user.uid] || 'User';
    this.state.votes[choice]++;
    this.state.totalVotes++;

    this.io.emit('vote_update', { votes: this.state.votes, total: this.state.totalVotes });
  }

  endVotingRound() {
    this.state.status = 'idle';
    
    // Calculate Majority
    const countA = this.state.votes.A;
    const countB = this.state.votes.B;
    let majority = null;
    if (countA > countB) majority = 'A';
    else if (countB > countA) majority = 'B';
    
    // Award Points (Score only, no Coins for Live Games as per requirement)
    if (majority) {
        Object.entries(this.state.userVotes).forEach(([uid, choice]) => {
            if (choice === majority) {
                const prev = this.state.leaderboard[uid] || { score: 0, username: this.state.userNames[uid] || 'User' };
                this.state.leaderboard[uid] = { score: prev.score + 3, username: prev.username };
            }
        });
    } else if (countA === countB && (countA + countB) > 0) {
        Object.entries(this.state.userVotes).forEach(([uid]) => {
            const prev = this.state.leaderboard[uid] || { score: 0, username: this.state.userNames[uid] || 'User' };
            this.state.leaderboard[uid] = { score: prev.score + 1, username: prev.username };
        });
    }

    this.io.emit('game_state', this.state);
    this.io.emit('round_result', { 
        votes: this.state.votes, 
        majority,
        leaderboard: this.getTopLeaderboard()
    });
    if (this.sequenceActive) {
      if (this.nextRoundTimer) {
        clearTimeout(this.nextRoundTimer);
        this.nextRoundTimer = null;
      }
      this.nextRoundTimer = setTimeout(() => {
        this.nextRoundTimer = null;
        if (!this.sequenceActive) return;
        const nextIndex = this.sequenceIndex + 1;
        if (this.sequence && nextIndex < this.sequence.length) {
          this.sequenceIndex = nextIndex;
          const q = this.sequence[nextIndex];
          this.startVotingRound(q.text, q.A, q.B, 30);
        } else {
          this.sequenceActive = false;
          this.sequence = [];
          this.sequenceIndex = -1;
          this.state.status = 'idle';
          this.io.emit('game_state', this.state);
        }
      }, 10000);
    }
  }

  getTopLeaderboard() {
      return Object.entries(this.state.leaderboard)
        .sort(([, a], [, b]) => (b.score || 0) - (a.score || 0))
        .slice(0, 10)
        .map(([uid, obj]) => ({ uid, username: obj.username || 'User', score: obj.score || 0 }));
  }

  startChallengeSequence(questions) {
    const list = Array.isArray(questions) ? questions.filter(q => q && typeof q.text === 'string' && q.text.trim() && q.A && q.B && (q.isActive ?? true)) : [];
    if (list.length === 0) return;
    
    // Reset Leaderboard for new challenge
    this.state.leaderboard = {};
    
    this.sequence = list;
    this.sequenceIndex = 0;
    this.sequenceActive = true;
    const q = this.sequence[0];
    this.startVotingRound(q.text, q.A, q.B, 30);
  }

  clearTimers() {
    if (this.roundTimer) {
      clearTimeout(this.roundTimer);
      this.roundTimer = null;
    }
    if (this.nextRoundTimer) {
      clearTimeout(this.nextRoundTimer);
      this.nextRoundTimer = null;
    }
  }

  ensureNextRound() {
    if (!this.sequenceActive) return;
    if (this.state.status !== 'idle') return;
    if (this.nextRoundTimer) {
      clearTimeout(this.nextRoundTimer);
      this.nextRoundTimer = null;
    }
    if (this.roundTimer) {
      clearTimeout(this.roundTimer);
      this.roundTimer = null;
    }
    const nextIndex = this.sequenceIndex + 1;
    if (this.sequence && nextIndex < this.sequence.length) {
      this.sequenceIndex = nextIndex;
      const q = this.sequence[nextIndex];
      this.startVotingRound(q.text, q.A, q.B, 30);
    } else {
      this.sequenceActive = false;
      this.sequence = [];
      this.sequenceIndex = -1;
      this.state.status = 'idle';
      this.io.emit('game_state', this.state);
    }
  }

  // --- Classic Guess Mode ---

  isProfane(text) {
    const lower = text.toLowerCase();
    return BAD_WORDS.some(word => lower.includes(word));
  }

  startGame(question, answer) {
    this.state = {
      status: 'active',
      question: { text: question, answer: answer.toLowerCase().trim() },
      startTime: Date.now(),
      winner: null,
      guesses: [],
    };
    this.io.emit('game_state', this.state);
  }

  stopGame() {
    this.clearTimers();
    this.sequenceActive = false;
    this.sequence = [];
    this.sequenceIndex = -1;
    this.state.status = 'idle';
    this.state.question = null;
    this.state.winner = null;
    this.io.emit('game_state', this.state);
  }

  resetGame() {
    this.clearTimers();
    this.sequenceActive = false;
    this.sequence = [];
    this.sequenceIndex = -1;
    this.state = {
      status: 'idle',
      question: null,
      mode: 'guess',
      startTime: null,
      winner: null,
      guesses: [],
      votes: { A: 0, B: 0 },
      totalVotes: 0,
      userVotes: {},
      userNames: {},
      leaderboard: {},
      scheduledEnd: null,
      scheduledTitle: null,
      scheduledMode: null,
    };
    this.io.emit('game_state', this.state);
  }

  handleGuess(user, text) {
    if (this.state.status !== 'active') return;

    // 0. Rate Limiting (2 seconds)
    const now = Date.now();
    const lastTime = this.lastGuessTime.get(user.uid) || 0;
    if (now - lastTime < 2000) {
      return; // Too fast
    }
    this.lastGuessTime.set(user.uid, now);

    // 1. Filter Bad Words
    if (this.isProfane(text)) {
      // Silently ignore
      return; 
    }

    const cleanText = text.trim();
    
    // 2. Check Winner
    if (cleanText.toLowerCase() === this.state.question.answer) {
      this.state.winner = user;
      this.state.status = 'finished';
      this.io.emit('game_winner', { user, answer: this.state.question.answer });
      this.io.emit('game_state', this.state);
      return;
    }

    // 3. Add to guesses (for Big Screen)
    // Keep only last 20 guesses to avoid overflow
    this.state.guesses.push({ user: user.username, text: cleanText, id: Date.now() });
    if (this.state.guesses.length > 20) this.state.guesses.shift();

    this.io.emit('new_guess', { user: user.username, text: cleanText });
  }

  getState() {
    return this.state;
  }
}

export default GameManager;
