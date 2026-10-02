import { Router } from 'express';
import { login, logout, me } from '../controllers/authController.js';
import { requireAuth } from '../middleware/requireAuth.js';

const router = Router();
router.post('/login', (req, res, next) => req.app.locals.loginLimiter(req, res, next), login);
router.get('/me', requireAuth, me);
router.post('/logout', logout);
export default router;
