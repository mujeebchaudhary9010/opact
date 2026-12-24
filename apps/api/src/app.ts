import { Hono } from 'hono';
import { cors } from 'hono/cors';
import { type AppVariables, loadSession } from './auth';
import type { Db } from './db';
import { fail, requireClientHeader } from './http';
import { adminRoutes, publicRoutes } from './routes/admin';
import { aiRoutes } from './routes/ai';
import { applicationsRoutes } from './routes/applications';
import { authRoutes } from './routes/auth';
import { careerRoutes } from './routes/career';
import { companiesRoutes, peopleRoutes } from './routes/companies';
import { dashboardRoutes } from './routes/dashboard';
import { developmentRoutes } from './routes/development';
import { inboxRoutes } from './routes/inbox';
import { interviewsRoutes, offersRoutes } from './routes/interviews';
import { jobsRoutes } from './routes/jobs';
import { networkRoutes } from './routes/network';
import { notificationsRoutes } from './routes/notifications';
import { relationshipsRoutes } from './routes/relationships';
import { settingsRoutes } from './routes/settings';

export type AppConfig = {
  db: Db;
  encryptionKey: string | null;
  webOrigin: string;
  isProd: boolean;
  driver?: string;
};

export function createApp(config: AppConfig) {
  const app = new Hono<{ Variables: AppVariables }>();

  app.onError((err) => fail(err));

  app.use(
    '/api/*',
    cors({
      origin: (origin) => {
        if (!origin) return config.webOrigin;
        if (origin === config.webOrigin) return origin;
        if (
          process.env.VERCEL === '1' &&
          /^https:\/\/[a-z0-9-]+\.vercel\.app$/i.test(origin)
        ) {
          return origin;
        }
        return '';
      },
      credentials: true,
      allowHeaders: ['Content-Type', 'x-opact-client'],
      allowMethods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    }),
  );

  app.use('/api/*', async (c, next) => {
    c.set('db', config.db);
    c.set('encryptionKey', config.encryptionKey);
    c.set('webOrigin', config.webOrigin);
    c.set('isProd', config.isProd);
    return next();
  });

  app.use('/api/*', loadSession);
  app.use('/api/*', requireClientHeader);

  app.get('/api/health', async (c) => {
    await c.get('db').get('select 1 as ok');
    return c.json({
      data: {
        ok: true,
        db: 'connected',
        driver: config.driver || 'local',
        timestamp: new Date().toISOString(),
      },
    });
  });

  app.route('/api/auth', authRoutes);
  app.route('/api/career', careerRoutes);
  app.route('/api', dashboardRoutes);
  app.route('/api/jobs', jobsRoutes);
  app.route('/api/companies', companiesRoutes);
  app.route('/api/people', peopleRoutes);
  app.route('/api/network', networkRoutes);
  app.route('/api/relationships', relationshipsRoutes);
  app.route('/api/applications', applicationsRoutes);
  app.route('/api/ai', aiRoutes);
  app.route('/api/inbox', inboxRoutes);
  app.route('/api/development', developmentRoutes);
  app.route('/api/interviews', interviewsRoutes);
  app.route('/api/offers', offersRoutes);
  app.route('/api/notifications', notificationsRoutes);
  app.route('/api/settings', settingsRoutes);
  app.route('/api/admin', adminRoutes);
  app.route('/api/public', publicRoutes);

  app.notFound((c) =>
    c.json(
      { error: { code: 'not_found', message: 'Endpoint not found.' } },
      404,
    ),
  );

  return app;
}
