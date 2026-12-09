import { Router } from 'express';
import { db } from '../db.ts';
import { requireAuth, AuthenticatedRequest } from '../auth.ts';

export const notificationRouter = Router();

// GET /api/notifications
notificationRouter.get('/', requireAuth, (req: AuthenticatedRequest, res) => {
  try {
    const user = req.user!;
    const notifications = db.prepare(`
      SELECT * FROM notifications
      WHERE user_id = ?
      ORDER BY created_at DESC
      LIMIT 20
    `).all(user.id);

    const unreadCount = (db.prepare(`
      SELECT COUNT(id) as count FROM notifications WHERE user_id = ? AND is_read = 0
    `).get(user.id) as any).count;

    res.json({ notifications, unreadCount });
  } catch (err: any) {
    res.status(500).json({ error: 'Failed to load notifications.' });
  }
});

// PUT /api/notifications/:id/read
notificationRouter.put('/:id/read', requireAuth, (req: AuthenticatedRequest, res) => {
  try {
    const user = req.user!;
    const { id } = req.params;

    db.prepare('UPDATE notifications SET is_read = 1 WHERE id = ? AND user_id = ?').run(id, user.id);
    res.json({ message: 'Notification marked as read.' });
  } catch (err: any) {
    res.status(500).json({ error: 'Failed to update notification.' });
  }
});

// POST /api/notifications/mark-all-read
notificationRouter.post('/mark-all-read', requireAuth, (req: AuthenticatedRequest, res) => {
  try {
    const user = req.user!;
    db.prepare('UPDATE notifications SET is_read = 1 WHERE user_id = ?').run(user.id);
    res.json({ message: 'All notifications marked as read.' });
  } catch (err: any) {
    res.status(500).json({ error: 'Failed to mark all as read.' });
  }
});
