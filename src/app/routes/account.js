import { Router } from 'express';
import { ApiError } from '../errors.js';
import { requireAuth, requireAntiCsrfHeader } from '../auth.js';
import { deleteConnection, deleteAuthUser } from '../supabase-admin.js';
import { writeRateLimit } from '../middleware/security.js';

export const accountRouter = Router();

/**
 * Delete the signed-in user's account. Only reachable with the service-role key
 * (server-side); the connection row is removed first, then the auth user, whose
 * deletion cascades to profiles/aws_connections via foreign keys.
 */
accountRouter.delete('/account', requireAuth, requireAntiCsrfHeader, writeRateLimit(), async (req, res, next) => {
  try {
    if (req.user.mode === 'demo') {
      // Demo sessions hold no server-side data; the client clears local state.
      res.json({ ok: true, mode: 'demo' });
      return;
    }
    await deleteConnection(req.user.id);
    try {
      await deleteAuthUser(req.user.id);
    } catch (err) {
      throw new ApiError(500, 'DELETE_FAILED', err.message || 'Could not delete the account.');
    }
    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
});
