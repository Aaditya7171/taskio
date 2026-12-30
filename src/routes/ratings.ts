import { Router } from 'express';
import { authenticateToken } from '../middleware/auth';
import { getRatingStats, submitRating, getUserRating } from '../controllers/ratingController';

const router = Router();

router.get('/stats', getRatingStats);

router.use(authenticateToken);

router.post('/', submitRating);
router.get('/user', getUserRating);

export default router;
