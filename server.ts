import express from 'express';
import cors from 'cors';
import path from 'path';
import { createServer as createViteServer } from 'vite';
import { activationRouter } from './server/src/routes/activation.js';
import { adminRouter } from './server/src/routes/admin.js';
import { portalRouter } from './server/src/routes/portal.js';
import { healthRouter } from './server/src/routes/health.js';
import { authRouter } from './server/src/routes/auth.js';
import { paymentRouter } from './server/src/routes/payment.js';
import { db } from './server/src/db/store.js';

async function startServer() {
  // Initialize PostgreSQL persistence if DATABASE_URL is configured
  await db.init();

  const app = express();
  const PORT = 3000;

  // Global Middlewares
  app.use(cors());
  app.use(express.json({ limit: '5mb' }));
  app.use(express.urlencoded({ extended: true }));

  // API Routes mounted on /api/v1
  app.use('/api/v1/auth', authRouter);
  app.use('/api/v1/payment', paymentRouter);
  app.use('/api/v1', activationRouter);
  app.use('/api/v1/admin', adminRouter);
  app.use('/api/v1/portal', portalRouter);
  app.use('/api/v1', healthRouter);

  // Fallback for root API health
  app.get('/api/health', (req, res) => {
    res.json({ status: 'ok', service: 'SSPatch Pro Licensing Server' });
  });

  // Vite middleware for development vs Static files in production
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`[SSPatch Pro] Server running on http://localhost:${PORT}`);
    console.log(`[SSPatch Pro] API Base URL: http://localhost:${PORT}/api/v1`);
  });
}

startServer();
