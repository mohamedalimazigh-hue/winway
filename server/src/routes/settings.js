import express from 'express';

export function settingsRouter(app) {
  const router = express.Router();
  const db = app.get('db');

  // Get all settings
  router.get('/', async (req, res) => {
    try {
      const settings = await db.getAdminSettings();
      // Convert object of objects {key: {key, value}} to {key: value} for simpler frontend consumption
      const formatted = Object.values(settings).reduce((acc, curr) => {
        acc[curr.key] = curr.value;
        return acc;
      }, {});
      res.json(formatted);
    } catch (e) {
      console.error(e);
      res.status(500).json({error: 'Failed to fetch settings'});
    }
  });

  // Update a setting
  router.post('/', async (req, res) => {
    const {key, value} = req.body || {};
    if (!key) return res.status(400).json({error: 'Key is required'});
    
    try {
      await db.setAdminSetting(key, value);
      res.json({success: true, key, value});
    } catch (e) {
      console.error(e);
      res.status(500).json({error: 'Failed to save setting'});
    }
  });

  return router;
}
