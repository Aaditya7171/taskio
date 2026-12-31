import { Router } from 'express';
import { authenticateToken } from '../middleware/auth';
import { authRateLimit } from '../middleware/security';
import {
  sendEmailVerification,
  verifyEmail,
  updateTaskReminders,
  getEmailVerificationStatus
} from '../controllers/emailController';

const router = Router();

router.use(authenticateToken);

router.post('/send-verification', authRateLimit, sendEmailVerification);
router.post('/verify', authRateLimit, verifyEmail);
router.put('/task-reminders', updateTaskReminders);
router.get('/status', getEmailVerificationStatus);

export default router;
