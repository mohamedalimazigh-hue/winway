import express from 'express';
import fs from 'fs/promises';
import path from 'path';

const DATA_FILE = path.join(process.cwd(), 'data', 'live_questions.json');

export function liveRouter() {
  const router = express.Router();

  async function readData() {
    try {
      const raw = await fs.readFile(DATA_FILE, 'utf-8');
      return JSON.parse(raw);
    } catch (e) {
      return [];
    }
  }

  async function writeData(data) {
    await fs.writeFile(DATA_FILE, JSON.stringify(data, null, 2));
  }

  router.get('/questions', async (req, res) => {
    const data = await readData();
    res.json(data);
  });

  router.post('/questions', async (req, res) => {
    const {id, question, answer} = req.body;
    let data = await readData();
    
    if (id) {
      // Update
      const idx = data.findIndex(q => q.id === id);
      if (idx !== -1) {
        data[idx] = {id, question, answer};
      } else {
        data.push({id, question, answer});
      }
    } else {
      // Create
      const newId = Date.now().toString();
      data.push({id: newId, question, answer});
    }

    await writeData(data);
    res.json({ok: true});
  });

  router.delete('/questions/:id', async (req, res) => {
    const {id} = req.params;
    let data = await readData();
    data = data.filter(q => q.id !== id);
    await writeData(data);
    res.json({ok: true});
  });

  return router;
}
