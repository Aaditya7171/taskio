import { Router } from 'express';
import { authenticateToken } from '../middleware/auth';
import {
  getProductivityInsights,
  getTaskTimeline,
  getWorkloadAnalysis
} from '../controllers/analyticsController';

const router = Router();

router.use(authenticateToken);

router.get('/insights', getProductivityInsights);
router.get('/timeline', getTaskTimeline);
router.get('/workload', getWorkloadAnalysis);

export default router;
