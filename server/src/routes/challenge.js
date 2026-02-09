import express from 'express';

export function challengeRouter(app) {
  const router = express.Router();
  const db = app.get('db');

  // Questions
  router.get('/questions', async (req, res) => {
    const {themeId} = req.query;
    if (!themeId) {
        return res.status(400).json({error: 'themeId required'});
    }
    const items = await db.getChallengeQuestions(themeId);
    res.json(items);
  });

  router.post('/questions/bulk', async (req, res) => {
    try {
        const items = req.body; // Array of questions
        if (!Array.isArray(items)) return res.status(400).json({error: 'Expected array'});
        
        const results = [];
        for (const item of items) {
            const added = await db.addChallengeQuestion(item);
            results.push(added);
        }
        res.json({count: results.length, items: results});
    } catch (e) {
        console.error('[Challenge] Bulk Add Error:', e);
        res.status(500).json({error: e.message});
    }
  });

  router.post('/questions', async (req, res) => {
    try {
        const item = await db.addChallengeQuestion(req.body);
        res.json(item);
    } catch (e) {
        console.error('[Challenge] Add Error:', e);
        res.status(500).json({error: e.message});
    }
  });

  router.patch('/questions/:id', async (req, res) => {
    try {
        const item = await db.updateChallengeQuestion(req.params.id, req.body);
        res.json(item);
    } catch (e) {
        res.status(500).json({error: e.message});
    }
  });

  router.delete('/questions/:id', async (req, res) => {
    await db.deleteChallengeQuestion(req.params.id);
    res.json({ok: true});
  });

  return router;
}
