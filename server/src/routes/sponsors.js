import express from 'express';

export function sponsorsRouter(app) {
  const router = express.Router();
  const db = app.get('db');

  router.get('/', async (req, res) => {
    try {
      const items = await db.getSponsorGames();
      res.json(items);
    } catch (e) {
      console.error(e);
      res.status(500).json({error: 'Failed to fetch games'});
    }
  });

  router.post('/', async (req, res) => {
    try {
      const item = await db.addSponsorGame(req.body);
      res.json(item);
    } catch (e) {
      console.error(e);
      res.status(500).json({error: 'Failed to create game'});
    }
  });

  router.patch('/:id', async (req, res) => {
    console.log('[Sponsors] PATCH request:', req.params.id, JSON.stringify(req.body, null, 2));
    try {
      const item = await db.updateSponsorGame(req.params.id, req.body);
      console.log('[Sponsors] Updated item:', JSON.stringify(item, null, 2));
      res.json(item);
    } catch (e) {
      console.error(e);
      res.status(500).json({error: 'Failed to update game'});
    }
  });

  router.delete('/:id', async (req, res) => {
    try {
      await db.deleteSponsorGame(req.params.id);
      res.json({ok: true});
    } catch (e) {
      console.error(e);
      res.status(500).json({error: 'Failed to delete game'});
    }
  });

  return router;
}
