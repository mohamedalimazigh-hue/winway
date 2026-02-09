import express from 'express';

export function imageWordRouter(app) {
  const router = express.Router();
  const db = app.get('db');

  router.get('/themes', async (req, res) => {
    const items = await db.getThemes();
    res.json(items);
  });

  router.post('/themes', async (req, res) => {
    const t = await db.addTheme(req.body);
    res.json(t);
  });

  router.patch('/themes/:id', async (req, res) => {
    const t = await db.updateTheme(req.params.id, req.body);
    res.json(t);
  });

  router.delete('/themes/:id', async (req, res) => {
    await db.deleteTheme(req.params.id);
    res.json({ok: true});
  });

  router.get('/levels', async (req, res) => {
    const {themeId} = req.query;
    const items = await db.getLevels(themeId);
    res.json(items);
  });

  router.post('/levels', async (req, res) => {
    const l = await db.addLevel(req.body);
    res.json(l);
  });

  router.patch('/levels/:id', async (req, res) => {
    const l = await db.updateLevel(req.params.id, req.body);
    res.json(l);
  });

  router.delete('/levels/:id', async (req, res) => {
    await db.deleteLevel(req.params.id);
    res.json({ok: true});
  });

  return router;
}
