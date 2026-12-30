import { Router } from 'express';
import { authenticateToken } from '../middleware/auth';
import { testWelcomeEmail } from '../controllers/testController';

const router = Router();

router.use(authenticateToken);

router.post('/welcome-email', testWelcomeEmail);

export default router;
