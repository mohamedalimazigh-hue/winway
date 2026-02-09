import express from 'express';
import jwt from 'jsonwebtoken';

export function rewardsRouter(app) {
  const router = express.Router();
  const db = app.get('db');
  const JWT_SECRET = process.env.JWT_SECRET || 'dev_secret';
  const usedTokens = new Set(); // In-memory replay protection

  function auth(req, res, next) {
    const auth = req.headers.authorization || '';
    const token = auth.startsWith('Bearer ') ? auth.slice(7) : null;
    if (!token) return res.status(401).json({error: 'missing token'});
    try {
      req.user = jwt.verify(token, JWT_SECRET);
      next();
    } catch {
      return res.status(401).json({error: 'invalid token'});
    }
  }

  router.post('/daily', auth, async (req, res) => {
    // Simple server-side coin grant with anti-cheat hookable checks
    const uid = req.user.uid;
    const user = await db.getUserById(uid);
    const reward = 50; // Updated to 50 matching client
    const coins = (user.coins || 0) + reward;
    await db.updateUser(uid, {coins});
    res.json({success: true, coins});
  });

  router.post('/ad', auth, async (req, res) => {
    const uid = req.user.uid;
    const user = await db.getUserById(uid);
    const reward = 20;
    const coins = (user.coins || 0) + reward;
    await db.updateUser(uid, {coins});
    res.json({success: true, coins});
  });

  // 1. Start Game Session
  router.post('/game/start', auth, async (req, res) => {
    const {gameId, level} = req.body;
    const token = jwt.sign({
      type: 'game_session',
      uid: req.user.uid,
      gameId,
      level,
      startTime: Date.now(),
      nonce: Math.random().toString(36)
    }, JWT_SECRET, {expiresIn: '1h'});
    
    res.json({token});
  });

  // 2. Claim Game Reward
  router.post('/game', auth, async (req, res) => {
    const {token, score} = req.body;
    if (!token) return res.status(400).json({error: 'Missing game token'});

    // Prevent Replay
    if (usedTokens.has(token)) {
      return res.status(403).json({error: 'Token already used'});
    }

    try {
      const payload = jwt.verify(token, JWT_SECRET);
      if (payload.type !== 'game_session') throw new Error('Invalid token type');
      if (payload.uid !== req.user.uid) throw new Error('User mismatch');

      // Time Validation (e.g. must take at least 2 seconds)
      const duration = Date.now() - payload.startTime;
      if (duration < 2000) {
        return res.status(400).json({error: 'Impossible time (too fast)'});
      }

      usedTokens.add(token);
      // Cleanup used tokens occasionally (omitted for brevity)

      const uid = req.user.uid;
      const base = 10;
      const bonus = Math.min(Math.floor((score || 0) / 10), 40);
      const grant = base + bonus;
      
      const user = await db.getUserById(uid);
      const coins = (user.coins || 0) + grant;
      await db.updateUser(uid, {coins, total_score: (user.total_score || 0) + (score || 0)});
      
      res.json({success: true, coins, grant});

    } catch (e) {
      console.error('Game Claim Error:', e.message);
      return res.status(403).json({error: 'Invalid or expired game session'});
    }
  });

  return router;
}
