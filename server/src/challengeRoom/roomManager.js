import { v4 as uuidv4 } from 'uuid';
import { MCQ_QUESTIONS } from '../data/mcq.js';
import { IMAGE_WORD_LEVELS } from '../data/imageWord.js';
import { PUZZLE_LEVELS } from '../data/puzzle.js';
import { MEMORY_LEVELS } from '../data/memory.js';
import { stageValidator } from './stageValidator.js';
import { scoreEngine } from './scoreEngine.js';

class ChallengeRoomManager {
  constructor() {
    this.rooms = new Map(); // roomId -> Room Object
    this.db = null;
  }

  setDb(db) {
    this.db = db;
  }

  async createRoom(hostId, hostName, roomName, config = {}) {
    const roomId = Math.floor(100000 + Math.random() * 900000).toString();
    const room = {
      id: roomId,
      name: roomName,
      hostId: hostId,
      players: new Map(), // playerId -> Player Object
      status: 'waiting', // waiting, playing, finished
      currentStageIdx: -1,
      stages: [], // Will be generated on start
      scores: new Map(), // playerId -> score
      createdAt: Date.now(),
      themeId: config.themeId || null,
      
      // Stage State
      stageStartTime: 0,
      stageSubmissions: new Map(), // playerId -> { answer, timeSpent, points }
      stageRank: 0, // For ranked games
    };
    
    // Add host as player
    this.addPlayer(room, hostId, hostName, true);
    
    this.rooms.set(roomId, room);
    return roomId;
  }

  joinRoom(roomId, playerId, playerName) {
    const room = this.rooms.get(roomId);
    if (!room) return { error: 'Room not found' };
    
    // Allow re-join if player exists
    if (room.players.has(playerId)) {
        // Return current state if playing
        let gameState = null;
        if (room.status === 'playing' && room.currentStageIdx >= 0) {
            gameState = {
                stage: room.stages[room.currentStageIdx],
            };
        }
        return { success: true, room, gameState };
    }

    if (room.status !== 'waiting') return { error: 'Game already started' };
    
    this.addPlayer(room, playerId, playerName, false);
    return { success: true, room };
  }

  addPlayer(room, playerId, playerName, isHost) {
    room.players.set(playerId, {
      id: playerId,
      name: playerName,
      isHost,
      isReady: isHost, // Host is auto ready
      score: 0,
      avatar: '👤'
    });
    room.scores.set(playerId, 0);
  }

  removePlayer(roomId, playerId) {
    const room = this.rooms.get(roomId);
    if (!room) return;
    
    // Mark as disconnected or remove? 
    // For now, keep in map but maybe mark offline?
    // room.players.delete(playerId);
    
    // If host leaves, assign new host or close room
    if (room.hostId === playerId) {
        // Close room for now
        this.rooms.delete(roomId);
    }
  }

  async generateStages(themeId) {
    const s = [];
    let mcqPool = [...MCQ_QUESTIONS];
    let imgPool = [...IMAGE_WORD_LEVELS].filter(l => !l.isDistractor);

    // Fetch from DB if themeId is provided
    if (this.db && themeId) {
        // STRICT MODE: Only use theme questions
        mcqPool = [];
        imgPool = [];

        try {
            // 1. Fetch Challenge Questions (MCQ)
            const challengeQs = await this.db.getChallengeQuestions(themeId);
            const dbMcqs = challengeQs.filter(q => q.type === 'mcq').map(q => q.data);
            if (dbMcqs.length > 0) {
                mcqPool = dbMcqs;
            }

            // 2. Fetch Image Word Levels
            const levels = await this.db.getLevels(themeId);
            if (levels.length > 0) {
                 imgPool = levels.map(l => ({
                     id: l.id,
                     imageUrl: l.image_url,
                     imageKey: l.image_key,
                     correctAnswer: l.correct_answer,
                     themeId: l.theme_id
                 }));
            }
        } catch (e) {
            console.error('Error fetching theme data:', e);
        }
    }

    const shuffledMCQ = [...mcqPool].sort(() => 0.5 - Math.random());
    const shuffledImg = [...imgPool].sort(() => 0.5 - Math.random());
    const optionsPool = [...imgPool]; // Keep full pool for generating options

    // 18 Mixed Questions
    for (let i = 0; i < 18; i++) {
        const type = i % 2 === 0 ? 'mcq' : 'image_word';
        
        if (type === 'mcq' && shuffledMCQ.length > 0) {
            s.push({id: i+1, type: 'mcq', data: shuffledMCQ.pop(), timeLimit: 30});
        } else if (shuffledImg.length > 0) {
            const lvl = shuffledImg.pop();
            const options = this.generateOptions(lvl, optionsPool); // Use full pool
            s.push({
                id: i+1, 
                type: 'image_word', 
                data: {
                    image: lvl.imageUrl || lvl.imageKey || 'car',
                    options: options,
                    answer: lvl.correctAnswer
                },
                timeLimit: 30
            });
        } else if (shuffledMCQ.length > 0) {
            s.push({id: i+1, type: 'mcq', data: shuffledMCQ.pop(), timeLimit: 30});
        }
    }
    
    // +1 Puzzle
    s.push({
        id: 19, 
        type: 'puzzle', 
        data: PUZZLE_LEVELS[0], // Use first for now or random
        timeLimit: 60
    });

    // +1 Memory
    s.push({
        id: 20, 
        type: 'memory', 
        data: MEMORY_LEVELS[0],
        timeLimit: 60
    });
    
    return s;
  }

  generateOptions(correctLevel, pool) {
    // Filter by same theme to ensure relevance (e.g., only animals with animals)
    let candidates = pool.filter(l => l.id !== correctLevel.id);
    
    if (correctLevel.themeId) {
        const sameTheme = candidates.filter(l => l.themeId === correctLevel.themeId);
        // Only enforce theme if we have enough options (at least 2)
        if (sameTheme.length >= 2) {
            candidates = sameTheme;
        }
    }

    const wrong = candidates
      .sort(() => 0.5 - Math.random())
      .slice(0, 2)
      .map(l => l.correctAnswer);
    
    while (wrong.length < 2) {
        wrong.push('Dummy ' + Math.floor(Math.random() * 100));
    }

    const opts = [correctLevel.correctAnswer, ...wrong];
    return opts.sort(() => 0.5 - Math.random());
  }

  async startRoom(roomId, playerId) {
    const room = this.rooms.get(roomId);
    if (!room) return;
    if (room.hostId !== playerId) return; 
    
    room.status = 'playing';
    room.currentStageIdx = -1;
    
    // Generate stages now
    room.stages = await this.generateStages(room.themeId);
    
    return this.nextStage(roomId);
  }

  nextStage(roomId) {
      const room = this.rooms.get(roomId);
      if (!room) return;

      room.currentStageIdx++;
      
      if (room.currentStageIdx >= room.stages.length) {
          room.status = 'finished';
          return { finished: true, leaderboard: this.getLeaderboard(room) };
      }

      const stage = room.stages[room.currentStageIdx];
      
      // Reset Stage State
      room.stageStartTime = Date.now();
      room.stageSubmissions.clear();
      room.stageRank = 0;

      return { finished: false, stage: this.sanitizeStage(stage) };
  }

  submitAnswer(roomId, playerId, stageId, answer, clientTimeSpent) {
      const room = this.rooms.get(roomId);
      if (!room) return { error: 'Room not found' };
      
      const stage = room.stages[room.currentStageIdx];
      if (!stage || stage.id !== stageId) return { error: 'Invalid stage' };

      // Anti-spam
      if (room.stageSubmissions.has(playerId)) return { error: 'Already submitted' };

      // Server Time Validation
      const serverTimeSpent = (Date.now() - room.stageStartTime) / 1000;
      const maxDuration = stage.timeLimit;

      const validation = stageValidator.validate(stage, answer, serverTimeSpent, maxDuration);
      
      let points = 0;
      if (validation.isValid && validation.isCorrect) {
          if (stage.type === 'puzzle' || stage.type === 'memory') {
              points = scoreEngine.calculateRankedScore(room.stageRank);
              room.stageRank++;
          } else {
              points = scoreEngine.calculateStandardScore(true);
          }
      } else {
          points = scoreEngine.calculateStandardScore(false);
      }

      // Store submission
      room.stageSubmissions.set(playerId, {
          answer,
          isCorrect: validation.isCorrect,
          points,
          timeSpent: serverTimeSpent
      });

      // Update Total Score
      const player = room.players.get(playerId);
      if (player) {
          player.score += points;
          room.scores.set(playerId, player.score);
      }

      // Check if all players submitted
      const allSubmitted = room.players.size === room.stageSubmissions.size;
      
      return { 
          success: true, 
          points, 
          allSubmitted,
          correctPlayers: validation.isCorrect ? [playerId] : [] // Partial info, full info sent at stage end
      };
  }

  getStageResult(roomId) {
      const room = this.rooms.get(roomId);
      if (!room) return null;

      const results = {
          correctPlayers: [],
          scores: {}
      };

      room.stageSubmissions.forEach((sub, pid) => {
          if (sub.isCorrect) results.correctPlayers.push(pid);
          results.scores[pid] = sub.points;
      });

      return {
          stageResult: results,
          leaderboard: this.getLeaderboard(room)
      };
  }

  getLeaderboard(room) {
      return Array.from(room.players.values())
          .sort((a, b) => b.score - a.score)
          .map(p => ({
              id: p.id,
              name: p.name,
              score: p.score,
              avatar: p.avatar
          }));
  }

  sanitizeStage(stage) {
      // Remove correctIndex/answer before sending to client
      const safeData = { ...stage.data };
      if (stage.type === 'mcq') {
          delete safeData.correctIndex;
      } else if (stage.type === 'image_word') {
          delete safeData.answer;
      }
      return {
          id: stage.id,
          type: stage.type,
          data: safeData,
          timeLimit: stage.timeLimit
      };
  }
}

export const challengeRoomManager = new ChallengeRoomManager();
