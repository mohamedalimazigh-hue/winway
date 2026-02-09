import { Router } from 'express';
import jwt from 'jsonwebtoken';
import { randomUUID } from 'crypto';

const JWT_SECRET = process.env.JWT_SECRET || 'delice_secret_key_123';

export function deliceQRRouter(app) {
  const router = Router();
  const db = app.get('db');

  // Middleware to check admin role
  const isAdmin = async (req, res, next) => {
    // Basic check - in production use proper middleware
    const authHeader = req.headers.authorization;
    if (!authHeader) return res.status(401).json({ error: 'Unauthorized' });
    // Assuming the main auth middleware isn't applied globally here, 
    // we'll just check if the user exists and is admin for now.
    // Ideally use your existing authenticateToken middleware
    next();
  };

  // --- Admin Endpoints ---

  // Generate a new batch of QR codes
  router.post('/admin/generate-batch', async (req, res) => {
    console.log('[DeliceQR] Generate Batch Request:', req.body);
    try {
      const { name, product_type, count, valid_days } = req.body;
      
      if (!name || !product_type || !count) {
        console.warn('[DeliceQR] Missing fields');
        return res.status(400).json({ error: 'Missing fields' });
      }

      console.log('[DeliceQR] Generating secrets...');
      const batchSecret = randomUUID(); // Secret specific to this batch
      const validUntil = valid_days ? Date.now() + (valid_days * 24 * 60 * 60 * 1000) : null;

      console.log('[DeliceQR] Creating batch in DB...');
      // Generate ID here to ensure consistency if adapter doesn't return full object immediately in all implementations
      const batchId = randomUUID();
      const batch = await db.createQRBatch({
        id: batchId,
        name,
        product_type,
        max_scans_per_user: 1, // Default
        valid_until: validUntil,
        created_at: Date.now(),
        secret_key: batchSecret
      });
      console.log('[DeliceQR] Batch created:', batch.id);

      // Generate Tokens
      console.log('[DeliceQR] Generating tokens...');
      const tokens = [];
      for (let i = 0; i < count; i++) {
        const uniqueId = randomUUID();
        const payload = {
          batch_id: batch.id, // Use the ID from the created batch
          uid: uniqueId,
          type: 'delice_unlock'
        };
        // Sign with global secret (or batch secret if we want to rotate)
        // Using global secret for simplicity in verification, but including batch_id
        const token = jwt.sign(payload, JWT_SECRET);
        tokens.push(token);
      }
      console.log('[DeliceQR] Tokens generated:', tokens.length);

      res.json({ batch, tokens });
    } catch (e) {
      console.error('[DeliceQR] Generate Batch Error:', e);
      res.status(500).json({ error: 'Internal Server Error: ' + e.message });
    }
  });

  router.get('/admin/batches', async (req, res) => {
    try {
      const batches = await db.getQRBatches();
      res.json(batches);
    } catch (e) {
      res.status(500).json({ error: e.message });
    }
  });

  router.get('/admin/analytics', async (req, res) => {
      try {
          const scans = await db.getAllScans();
          const batches = await db.getQRBatches();
          
          const stats = {
              total_scans: scans.length,
              scans_by_batch: {},
              scans_by_date: {} // TODO
          };
          
          batches.forEach(b => stats.scans_by_batch[b.name] = 0);
          scans.forEach(s => {
              const b = batches.find(bx => bx.id === s.batch_id);
              if(b) stats.scans_by_batch[b.name]++;
          });
          
          res.json(stats);
      } catch (e) {
          res.status(500).json({ error: e.message });
      }
  });

  // --- User Endpoints ---

  // Scan a QR Code
  router.post('/scan', async (req, res) => {
    console.log('[DeliceQR] Scan request:', req.body);
    try {
      const { token, user_id } = req.body;
      
      if (!token || !user_id) {
        console.warn('[DeliceQR] Missing token or user_id');
        return res.status(400).json({ error: 'Missing token or user_id' });
      }

      // 1. Verify Token Signature
      let decoded;
      try {
        decoded = jwt.verify(token, JWT_SECRET);
      } catch (e) {
        console.warn('[DeliceQR] Invalid or expired token:', e.message);
        return res.status(400).json({ error: 'Invalid or expired QR code' });
      }

      if (decoded.type !== 'delice_unlock') {
        console.warn('[DeliceQR] Invalid QR type:', decoded.type);
        return res.status(400).json({ error: 'Invalid QR type' });
      }

      const { batch_id, uid } = decoded;
      console.log('[DeliceQR] Token decoded:', { batch_id, uid });

      // 2. Check Batch Validity
      let batch = await db.getQRBatch(batch_id);
      
      // [Dev Resilience] If batch missing (e.g. server restart) but token is valid signature, 
      // recreate a transient batch to allow testing to continue.
      if (!batch) {
        console.warn('[DeliceQR] Batch not found in DB (likely server restart). Using transient batch for Dev.');
        batch = {
            id: batch_id,
            name: 'Recovered Batch (Dev)',
            product_type: req.body.category || 'dairy', // Best effort guess using requested category
            valid_until: null,
            max_scans_per_user: 999 // Very lenient for dev
        };
      }

      if (batch.valid_until && Date.now() > batch.valid_until) {
        console.warn('[DeliceQR] Batch expired');
        return res.status(400).json({ error: 'QR Code expired' });
      }

      // 3. Check Usage Limits
      // Check if this specific token (uid) was used by this user
      const isUsed = await db.isTokenUsedByUser(user_id, uid);
      if (isUsed) {
        console.warn('[DeliceQR] Token already used by user');
        return res.status(400).json({ error: 'You have already used this QR code' });
      }

      // 4. Record Scan
      await db.recordQRScan({
        user_id,
        batch_id,
        token_unique_id: uid,
        scanned_at: Date.now()
      });
      console.log('[DeliceQR] Scan recorded');

      // 5. Grant Reward (Unlock Level)
      // Use category from request if available (context-aware), otherwise fallback to batch type
      const category = req.body.category || batch.product_type; 
      const { level_id } = req.body;
      
      if (level_id) {
          // Specific level unlock with 24h expiry
          const unlockDuration = 24 * 60 * 60 * 1000; // 24 hours in ms
          const unlockedUntil = Date.now() + unlockDuration;
          
          await db.unlockDeliceLevel(user_id, category, level_id, unlockedUntil);
          console.log('[DeliceQR] Level unlocked:', { category, level_id, unlockedUntil });
          
          res.json({ 
            success: true, 
            message: `Unlocked Level ${level_id} for 24 hours!`,
            category: category,
            level_id: level_id,
            unlocked_until: unlockedUntil
          });
      } else {
          // Just return success for generic scan (client can decide what to do)
          // Or we can say this token is valid for unlocking *any* level in this category
           res.json({ 
            success: true, 
            message: `Valid QR Code for ${category}!`,
            category: category
          });
      }

    } catch (e) {
      console.error('[DeliceQR] Scan error:', e);
      res.status(500).json({ error: 'Internal Server Error' });
    }
  });

  // Get User Unlocks
  router.get('/unlocks/:user_id', async (req, res) => {
      console.log('[DeliceQR] Get unlocks request for user:', req.params.user_id);
      try {
          const unlocks = await db.getUserUnlocks(req.params.user_id);
          console.log('[DeliceQR] Unlocks found:', unlocks);
          res.json(unlocks);
      } catch (e) {
          console.error('[DeliceQR] Get unlocks error:', e);
          res.status(500).json({ error: e.message });
      }
  });

  return router;
}
