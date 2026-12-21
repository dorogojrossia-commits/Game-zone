import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import compression from 'compression';
import morgan from 'morgan';
import { env, validateEnv } from './config/env';
import productsRouter from './routes/products';
import categoriesRouter from './routes/categories';
import ordersRouter from './routes/orders';
import supportRouter from './routes/support';
import telegramRouter from './routes/telegram';
import adminRouter from './routes/admin';

validateEnv();

const app = express();

app.use(compression());
app.use(helmet());
const allowedOrigins = [
  env.frontendUrl ? env.frontendUrl.replace(/\/+$/, '') : '',
  'https://game-zone-frontend-one.vercel.app',
  'http://localhost:5173',
  'http://localhost:3000',
].filter(Boolean);

app.use(
  cors({
    origin: (origin, callback) => {
      if (
        !origin ||
        env.frontendUrl === '*' ||
        allowedOrigins.includes(origin) ||
        origin.endsWith('.vercel.app')
      ) {
        callback(null, true);
      } else {
        callback(null, false);
      }
    },
    credentials: true,
  })
);
app.use(express.json({ limit: '2mb' }));
app.use(morgan('dev'));

app.get('/health', (_req, res) => {
  res.json({
    status: 'ok',
    service: 'gamezone-backend',
    telegramMode: 'webhook',
    timestamp: new Date().toISOString(),
  });
});

app.use('/api/products', productsRouter);
app.use('/api/categories', categoriesRouter);
app.use('/api/orders', ordersRouter);
app.use('/api/support', supportRouter);
app.use('/api/telegram', telegramRouter);
app.use('/api/admin', adminRouter);

app.use((_req, res) => {
  res.status(404).json({ error: 'Маршрут не найден' });
});

app.listen(env.port, () => {
  console.log(`[GameZone API] Сервер запущен на порту ${env.port} (${env.nodeEnv})`);
});
