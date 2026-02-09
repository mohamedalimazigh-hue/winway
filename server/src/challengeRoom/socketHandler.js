import { challengeRoomManager } from './roomManager.js';

export function initChallengeSocket(io, db) {
  if (!io) {
    console.error('Socket.IO instance is missing in initChallengeSocket');
    return;
  }
  challengeRoomManager.setDb(db);
  const namespace = io.of('/challenge');

  namespace.on('connection', (socket) => {
    console.log('New client connected to Challenge Room:', socket.id);

    socket.on('get_themes', async (data, callback) => {
        if (!db) return callback([]);
        try {
            // Only return themes with at least 20 questions
            const themes = await db.getChallengeThemesWithCounts();
            const activeThemes = themes.filter(t => t.isActive && (t.questionCount || 0) >= 20);
            callback(activeThemes);
        } catch (e) {
            console.error(e);
            callback([]);
        }
    });

    socket.on('create_room', async ({ userId, hostName, roomName, themeId }, callback) => {
      const id = userId || socket.id;
      const roomId = await challengeRoomManager.createRoom(id, hostName, roomName, { themeId });
      socket.join(roomId);
      
      // Map socket to player ID for disconnect handling
      socket.playerId = id;
      
      callback({ success: true, roomId });
    });

    socket.on('join_room', ({ roomId, userId, playerName }, callback) => {
      const id = userId || socket.id;
      console.log(`[Join] Room: ${roomId}, Player: ${id} (${playerName}), Socket: ${socket.id}`);
      
      const res = challengeRoomManager.joinRoom(roomId, id, playerName);
      if (res.error) {
        console.log(`[Join Error] ${res.error}`);
        callback({ success: false, error: res.error });
      } else {
        socket.join(roomId);
        
        // Map socket to player ID
        socket.playerId = id;

        const playersList = Array.from(res.room.players.values());
        console.log(`[Join Success] Players: ${playersList.length}`);
        
        namespace.to(roomId).emit('room_update', {
             players: playersList
        });
        
        // If re-joining and game is playing, send current stage
        if (res.gameState) {
            console.log(`[Join] Game in progress, sending stage data to ${socket.id}`);
            socket.emit('stage_data', { stage: res.gameState.stage });
        }
        
        callback({ success: true, room: { ...res.room, players: playersList } });
      }
    });

    socket.on('start_game', async ({ roomId }) => {
       // Validate host?
       const result = await challengeRoomManager.startRoom(roomId, socket.playerId || socket.id);
       if (result && result.stage) {
           console.log(`[Start] Room ${roomId} started`);
           namespace.to(roomId).emit('game_started', {}); // Signal start
           // Send first stage
           namespace.to(roomId).emit('stage_data', { stage: result.stage });
       }
    });
    
    socket.on('submit_answer', ({ roomId, stageId, answer, timeSpent }) => {
        const pid = socket.playerId || socket.id;
        console.log(`[Submit] Room ${roomId}, Player ${pid}, Stage ${stageId}`);
        
        const result = challengeRoomManager.submitAnswer(roomId, pid, stageId, answer, timeSpent);
        
        if (result.error) {
             console.log(`[Submit Error] ${result.error}`);
        }

        if (result.success && result.allSubmitted) {
            console.log(`[Submit] All submitted for Room ${roomId}`);
            // All players answered, move to result then next stage
            // All players answered, move to result then next stage
            const stageResult = challengeRoomManager.getStageResult(roomId);
            
            // 1. Broadcast Result
            namespace.to(roomId).emit('stage_result', stageResult);

            // 2. Wait then Next Stage
            setTimeout(() => {
                const next = challengeRoomManager.nextStage(roomId);
                if (next) {
                    if (next.finished) {
                        namespace.to(roomId).emit('game_finished', { leaderboard: next.leaderboard });
                    } else {
                        namespace.to(roomId).emit('next_stage', { stage: next.stage });
                    }
                }
            }, 3000); // 3 seconds delay
        }
    });

    socket.on('disconnect', () => {
       // Handle disconnect logic if needed
       // roomManager.removePlayer(...)
    });
  });
};

