import express from 'express';

export function farmRouter(app) {
  const router = express.Router();
  const db = app.get('db');

  // Regions
  router.get('/regions', async (req, res) => {
    try {
      const items = await db.getFarmRegions();
      res.json(items);
    } catch (e) {
      res.status(500).json({error: e.message});
    }
  });

  router.post('/regions/:id/unlock', async (req, res) => {
      try {
          const item = await db.unlockRegion(req.params.id);
          res.json(item);
      } catch (e) {
          res.status(500).json({error: e.message});
      }
  });

  // Levels
  router.get('/levels', async (req, res) => {
    try {
      const { regionId } = req.query;
      if (!regionId) return res.status(400).json({error: 'regionId is required'});
      const items = await db.getFarmLevels(regionId);
      res.json(items);
    } catch (e) {
      res.status(500).json({error: e.message});
    }
  });

  router.post('/levels', async (req, res) => {
    try {
      const item = await db.addFarmLevel(req.body);
      res.json(item);
    } catch (e) {
      res.status(500).json({error: e.message});
    }
  });
  
  return router;
}
