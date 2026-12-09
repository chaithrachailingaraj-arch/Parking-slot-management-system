import express from 'express';
import cors from 'cors';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import { initDatabase } from './server/db.ts';
import { authRouter } from './server/routes/authRoutes.ts';
import { parkingRouter } from './server/routes/parkingRoutes.ts';
import { bookingRouter } from './server/routes/bookingRoutes.ts';
import { paymentRouter } from './server/routes/paymentRoutes.ts';
import { adminRouter } from './server/routes/adminRoutes.ts';
import { notificationRouter } from './server/routes/notificationRoutes.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function startServer() {
  // Initialize SQLite database and seed initial data
  initDatabase();

  const app = express();
  const PORT = Number(process.env.PORT) || 3000;

  app.use(cors());
  app.use(express.json());

  // Mount API routers
  app.use('/api', authRouter);
  app.use('/api/parking', parkingRouter);
  app.use('/api/bookings', bookingRouter);
  app.use('/api/payments', paymentRouter);
  app.use('/api/admin', adminRouter);
  app.use('/api/notifications', notificationRouter);

  // Health check endpoint
  app.get('/api/health', (req, res) => {
    res.json({
      status: 'healthy',
      service: 'Smart Parking Slot Management System',
      database: 'SQLite (WAL mode)',
      timestamp: new Date().toISOString()
    });
  });

  // Strict JSON 404 for any unhandled /api route so Vite does not serve index.html
  app.all('/api/*', (req, res) => {
    res.status(404).json({ error: `API route not found: ${req.method} ${req.path}` });
  });

  const isProduction = process.env.NODE_ENV === 'production';

  if (!isProduction) {
    // In development mode, mount Vite middlewares for hot browser SPA delivery
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    // In production mode, serve built dist files
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.resolve(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Smart Parking Full-Stack Server running at http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
