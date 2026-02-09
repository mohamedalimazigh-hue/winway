import express from 'express';

export function usersRouter(app) {
  const router = express.Router();
  const db = app.get('db');

  router.get('/', async (req, res) => {
    const all = await db.getAllUsers?.();
    if (all && Array.isArray(all)) {
      // Sort by delice_stars if requested
      if (req.query.sort === 'delice') {
        all.sort((a, b) => (b.delice_stars || 0) - (a.delice_stars || 0));
      }

      return res.json(
        all.map(u => ({
          uid: u.id,
          username: u.username,
          coins: u.coins || 0,
          totalScore: u.total_score || 0,
          role: u.role || 'user',
          email: u.email || undefined,
          delice_max_level: u.delice_max_level || 1,
          delice_stars: u.delice_stars || 0,
        }))
      );
    }
    return res.json([]);
  });

  router.get('/search', async (req, res) => {
    const q = (req.query.q || '').toString().toLowerCase();
    const all = await db.getAllUsers?.();
    const base = (all && Array.isArray(all) ? all : []).map(u => ({
      uid: u.id,
      username: u.username,
      coins: u.coins || 0,
      totalScore: u.total_score || 0,
      role: u.role || 'user',
      email: u.email || undefined,
      delice_max_level: u.delice_max_level || 1,
      delice_stars: u.delice_stars || 0,
    }));
    const filtered = base.filter(u => u.username.toLowerCase().includes(q) || u.uid.toLowerCase().includes(q) || (u.email || '').toLowerCase().includes(q));
    res.json(filtered);
  });

  router.get('/:id', async (req, res) => {
    const u = await db.getUserById(req.params.id);
    if (!u) return res.status(404).json({error: 'not found'});
    
    // Lazy generate referral code if missing
    let code = u.referral_code || u.referralCode;
    if (!code) {
        code = (u.username || u.email?.split('@')[0] || 'USER').slice(0, 4).toUpperCase() + Math.floor(1000 + Math.random() * 9000);
        await db.updateUser(u.id, { referral_code: code, referralCode: code });
    }

    res.json({
      uid: u.id,
      username: u.username,
      coins: u.coins || 0,
      totalScore: u.total_score || 0,
      role: u.role || 'user',
      completedLevels: u.completed_levels ? JSON.parse(u.completed_levels) : [],
      referralCode: code, 
      delice_max_level: u.delice_max_level || 1,
      delice_stars: u.delice_stars || 0,
      facebook_follow_reward_claimed: !!u.facebook_follow_reward_claimed,
      email_verified: !!u.email_verified,
    });
  });

  router.patch('/:id', async (req, res) => {
    const update = {};
    if (req.body.role) update['role'] = req.body.role;
    if (req.body.username) update['username'] = req.body.username;
    if (typeof req.body.coins === 'number') update['coins'] = req.body.coins;
    if (typeof req.body.totalScore === 'number') update['total_score'] = req.body.totalScore;
    if (req.body.delice_max_level) update['delice_max_level'] = req.body.delice_max_level;
    if (req.body.delice_stars) update['delice_stars'] = req.body.delice_stars;
    
    const u = await db.updateUser(req.params.id, update);
    if (!u) return res.status(404).json({error: 'not found'});
    
    res.json({
      uid: u.id,
      username: u.username,
      coins: u.coins || 0,
      totalScore: u.total_score || 0,
      role: u.role || 'user',
    });
  });

  router.post('/:id/verify-facebook', async (req, res) => {
    const { id } = req.params;
    const u = await db.getUserById(id);
    if (!u) return res.status(404).json({error: 'not found'});

    if (u.facebook_follow_reward_claimed) {
        return res.status(400).json({error: 'already_claimed', message: 'Reward already claimed'});
    }

    // Grant reward (e.g. 200 coins)
    const reward = 200;
    const newCoins = (u.coins || 0) + reward;
    
    await db.updateUser(id, {
        facebook_follow_reward_claimed: true,
        facebook_follow_verified_at: Date.now(),
        coins: newCoins
    });

    res.json({
        success: true,
        reward,
        newCoins,
        message: 'Reward claimed successfully'
    });
  });

  return router;
}
