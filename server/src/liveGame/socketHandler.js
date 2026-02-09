import GameManager from './gameManager.js';

export function initSocket(io, db) {
  const guessNs = io.of('/guess');
  const peoplesNs = io.of('/peoples');

  const guessManager = new GameManager(guessNs, db);
  const peoplesManager = new GameManager(peoplesNs, db);

  guessNs.on('connection', (socket) => {
    socket.emit('game_state', guessManager.getState());

    socket.on('admin_start_game', ({ question, answer }) => {
      guessManager.startGame(question, answer);
    });
    socket.on('admin_stop_game', () => {
      guessManager.stopGame();
    });
    socket.on('admin_reset_game', () => {
      guessManager.resetGame();
    });
    socket.on('submit_guess', ({ user, text }) => {
      guessManager.handleGuess(user, text);
    });
  });

  peoplesNs.on('connection', (socket) => {
    socket.emit('game_state', peoplesManager.getState());

    socket.on('admin_start_voting', ({ question, optionA, optionB }) => {
        peoplesManager.startVotingRound(question, optionA, optionB);
    });
    socket.on('admin_start_sequence', ({ questions }) => {
      peoplesManager.startChallengeSequence(questions);
    });
    
    socket.on('admin_schedule_event', ({ title, mode, scheduledAt, firstQ, minutes, questions }) => {
      peoplesManager.scheduleEvent({ title, mode, scheduledAt, firstQ, minutes, questions });
    });
    socket.on('admin_stop_game', () => {
      peoplesManager.stopGame();
    });
    socket.on('admin_reset_game', () => {
      peoplesManager.resetGame();
    });
    socket.on('submit_vote', ({ user, choice }) => {
      peoplesManager.handleVote(user, choice);
    });
    socket.on('client_ready_next', () => {
      peoplesManager.ensureNextRound();
    });
  });
}
