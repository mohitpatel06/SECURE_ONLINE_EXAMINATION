import { Router } from 'express';
import { env } from '../config/env.js';
import { isDbConnected, connectDB } from '../config/db.js';

const router = Router();

// GET /api/health: confirms backend health and database dependency status
router.get('/', async (req, res) => {
  if (!isDbConnected()) {
    await connectDB();
  }
  const dbConnected = isDbConnected();
  const isAtlas = env.mongodbUri.startsWith('mongodb+srv://');

  res.json({
    status: 'ok',
    service: 'secure-exam-backend',
    environment: env.nodeEnv,
    database: {
      connected: dbConnected,
      status: dbConnected ? 'connected' : 'disconnected',
      type: isAtlas ? 'atlas' : 'local',
    },
    time: new Date().toISOString(),
  });
});

export default router;
