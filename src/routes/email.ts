import { Router } from 'express';
import { authenticateToken } from '../middleware/auth';
import {
  sendEmailVerification,
  verifyEmail,
  updateTaskReminders,
  getEmailVerificationStatus
} from '../controllers/emailController';

const router = Router();

router.use(authenticateToken);

router.post('/send-verification', sendEmailVerification);
router.post('/verify', verifyEmail);
router.put('/task-reminders', updateTaskReminders);
router.get('/status', getEmailVerificationStatus);

export default router;
