import { Router } from 'express';

export function titlesRouter(app) {
  const router = Router();
  const db = app.get('db');

  // --- Public / User Endpoints ---

  // Get all available titles (Dictionary)
  router.get('/', async (req, res) => {
    try {
      const titles = await db.getTitles();
      res.json(titles);
    } catch (e) {
      console.error(e);
      res.status(500).json({ error: 'Failed to fetch titles' });
    }
  });

  // Get my titles
  router.get('/my', async (req, res) => {
    const userId = req.headers['x-user-id']; // Simple auth for now
    if (!userId) return res.status(401).json({ error: 'Unauthorized' });

    try {
      const titles = await db.getUserTitles(userId);
      res.json(titles);
    } catch (e) {
      console.error(e);
      res.status(500).json({ error: 'Failed to fetch user titles' });
    }
  });

  // Set active title
  router.post('/active', async (req, res) => {
    const userId = req.headers['x-user-id'];
    const { titleId } = req.body;
    
    if (!userId) return res.status(401).json({ error: 'Unauthorized' });

    try {
      // If titleId is provided, verify user owns it
      if (titleId) {
        const userTitles = await db.getUserTitles(userId);
        const ownsTitle = userTitles.some(t => t.title_id === titleId || t.id === titleId); // Handle join vs raw
        // Note: Memory adapter returns raw user_title objects (title_id), Pg adapter returns join (id from title or title_id?)
        // Let's check adapter logic:
        // Memory: user_titles has title_id. 
        // Pg: SELECT ut.* ... ut.title_id is present.
        
        if (!ownsTitle) {
             return res.status(403).json({ error: 'You do not own this title' });
        }
      }

      const updated = await db.setUserActiveTitle(userId, titleId);
      res.json(updated);
    } catch (e) {
      console.error(e);
      res.status(500).json({ error: 'Failed to set active title' });
    }
  });

  // --- Admin Endpoints ---

  router.post('/', async (req, res) => {
    try {
      const title = await db.addTitle(req.body);
      res.json(title);
    } catch (e) {
      console.error(e);
      res.status(500).json({ error: 'Failed to create title' });
    }
  });

  router.put('/:id', async (req, res) => {
    try {
      const title = await db.updateTitle(req.params.id, req.body);
      res.json(title);
    } catch (e) {
      console.error(e);
      res.status(500).json({ error: 'Failed to update title' });
    }
  });

  router.delete('/:id', async (req, res) => {
    try {
      await db.deleteTitle(req.params.id);
      res.json({ success: true });
    } catch (e) {
      console.error(e);
      res.status(500).json({ error: 'Failed to delete title' });
    }
  });

  // Debug: Award title manually
  router.post('/award', async (req, res) => {
    const { userId, titleId } = req.body;
    try {
      const result = await db.addUserTitle(userId, titleId);
      
      // Notify via Socket.IO
      const io = app.get('io');
      if (io) {
          // We need to know which socket belongs to this user.
          // For now, broadcast to a room named 'user_{userId}' if we had that, 
          // or just broadcast to all for dev/testing (or iterate sockets).
          // Ideally, socketHandler should join users to 'user_{userId}' room.
          // Let's just emit to 'titles' namespace if we create one, or global.
          // Simple hack: iterate all sockets (inefficient but works for small scale)
          // or rely on client polling.
          
          // Better: Use a general channel 'user_notification'
          io.emit('title_awarded', { userId, titleId, title: result }); 
      }

      res.json(result);
    } catch (e) {
        console.error(e);
        res.status(500).json({ error: 'Failed to award title' });
    }
  });

  return router;
}
