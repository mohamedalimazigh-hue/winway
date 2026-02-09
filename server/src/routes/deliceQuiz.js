import express from 'express';
import fs from 'fs/promises';
import path from 'path';

const DATA_FILE = path.join(process.cwd(), 'data', 'delice_quiz.json');

export const deliceQuizRouter = (app) => {
  const router = express.Router();

  // Helper to read data
  const readData = async () => {
    try {
      const data = await fs.readFile(DATA_FILE, 'utf-8');
      return JSON.parse(data);
    } catch (e) {
      return [];
    }
  };

  // Helper to save data
  const saveData = async (data) => {
    await fs.writeFile(DATA_FILE, JSON.stringify(data, null, 2));
  };

  // Get all questions
  router.get('/', async (req, res) => {
    const questions = await readData();
    res.json(questions);
  });

  // Get random question
  router.get('/random', async (req, res) => {
    const questions = await readData();
    if (questions.length === 0) return res.json(null);
    const random = questions[Math.floor(Math.random() * questions.length)];
    res.json(random);
  });

  // Add question (Admin)
  router.post('/', async (req, res) => {
    const { question, options, correctIndex } = req.body;
    if (!question || !options || correctIndex === undefined) {
      return res.status(400).json({ error: 'Missing fields' });
    }
    
    const questions = await readData();
    const newQ = {
      id: Date.now().toString(),
      question,
      options,
      correctIndex
    };
    
    questions.push(newQ);
    await saveData(questions);
    res.json(newQ);
  });

  // Delete question (Admin)
  router.delete('/:id', async (req, res) => {
    const { id } = req.params;
    let questions = await readData();
    questions = questions.filter(q => q.id !== id);
    await saveData(questions);
    res.json({ success: true });
  });

  return router;
};
