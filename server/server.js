import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import {createServer} from 'http';
import {Server} from 'socket.io';
import {createAdapter} from './src/db/adapter.js';
import {authRouter} from './src/routes/auth.js';
import {imageWordRouter} from './src/routes/imageWord.js';
import {rewardsRouter} from './src/routes/rewards.js';
import {usersRouter} from './src/routes/users.js';
import {liveRouter} from './src/routes/live.js';
import {sponsorsRouter} from './src/routes/sponsors.js';
import {farmRouter} from './src/routes/farm.js';
import {challengeRouter} from './src/routes/challenge.js';
import {titlesRouter} from './src/routes/titles.js';
import {settingsRouter} from './src/routes/settings.js';
import {deliceQuizRouter} from './src/routes/deliceQuiz.js';
import {deliceQRRouter} from './src/routes/deliceQR.js';
import {initSocket} from './src/liveGame/socketHandler.js';
import {initChallengeSocket} from './src/challengeRoom/socketHandler.js';
import os from 'os';

dotenv.config();
const app = express();
const httpServer = createServer(app);
const io = new Server(httpServer, {
  cors: {
    origin: '*', // Allow all for now (Mobile + Web)
  }
});

const db = await createAdapter();
app.set('db', db);
app.set('io', io);

// Initialize Socket Handlers
initSocket(io, db);
initChallengeSocket(io, db);

app.use(cors());
app.use(express.json({limit: '2mb'}));
app.use(express.static('public')); // Serve static files (admin.html, screen.html)

app.get('/health', (req, res) => {
  res.json({ok: true});
});

app.use('/auth', authRouter(app));
app.use('/image-word', imageWordRouter(app));
app.use('/rewards', rewardsRouter(app));
app.use('/users', usersRouter(app));
app.use('/live', liveRouter());
app.use('/sponsors', sponsorsRouter(app));
app.use('/farm', farmRouter(app));
app.use('/challenge', challengeRouter(app));
app.use('/titles', titlesRouter(app));
app.use('/settings', settingsRouter(app));
app.use('/delice-quiz', deliceQuizRouter(app));
app.use('/delice-qr', deliceQRRouter(app));

const PORT = process.env.PORT || 4000;
httpServer.listen(PORT, () => {
  console.log(`WinWay Server running at http://localhost:${PORT}`);
  
  const interfaces = os.networkInterfaces();
  const addresses = [];
  for (const k in interfaces) {
    for (const k2 in interfaces[k]) {
      const address = interfaces[k][k2];
      if (address.family === 'IPv4' && !address.internal) {
        addresses.push(address.address);
      }
    }
  }
  if (addresses.length > 0) {
    console.log(`LAN Access: http://${addresses[0]}:${PORT}`);
    console.log(`(Use this IP in LiveGameScreen.tsx if testing on real device)`);
  }
});
