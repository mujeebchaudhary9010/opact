import { Hono } from 'hono';
import { type AppVariables, requireUser } from '../auth';
import { now, type Row, str } from '../db';
import { HttpError } from '../http';

export const notificationsRoutes = new Hono<{ Variables: AppVariables }>();

notificationsRoutes.get('/', async (c) => {
  const userId = requireUser(c);
  const category = (c.req.query('category') || '').trim();
  const unreadOnly = c.req.query('unread') === '1';

  const rows = await c
    .get('db')
    .all<Row>(
      'select * from notifications where user_id = ? order by created_at desc limit 100',
      [userId],
    );
  let items = rows.map((r) => ({
    id: str(r, 'id'),
    category: str(r, 'category'),
    title: str(r, 'title'),
    body: str(r, 'body'),
    href: str(r, 'href'),
    readAt: r.read_at ? str(r, 'read_at') : null,
    createdAt: str(r, 'created_at'),
  }));
  const unreadCount = items.filter((n) => !n.readAt).length;
  if (category) items = items.filter((n) => n.category === category);
  if (unreadOnly) items = items.filter((n) => !n.readAt);

  return c.json({ data: { items, unreadCount } });
});

notificationsRoutes.post('/:notificationId/read', async (c) => {
  const userId = requireUser(c);
  const result = await c
    .get('db')
    .run('update notifications set read_at = ? where id = ? and user_id = ?', [
      now(),
      c.req.param('notificationId'),
      userId,
    ]);
  if (!result.changes)
    throw new HttpError(404, 'not_found', 'Notification not found.');
  return c.json({ data: { ok: true } });
});

notificationsRoutes.post('/read-all', async (c) => {
  const userId = requireUser(c);
  await c
    .get('db')
    .run(
      'update notifications set read_at = ? where user_id = ? and read_at is null',
      [now(), userId],
    );
  return c.json({ data: { ok: true } });
});
