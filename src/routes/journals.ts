import { Router } from 'express';
import { authenticateToken } from '../middleware/auth';
import { validateJournalCreate } from '../middleware/validation';
import {
  getJournals,
  createJournal,
  updateJournal,
  deleteJournal,
  getAllUserJournals
} from '../controllers/journalController';

const router = Router();

router.use(authenticateToken);

router.get('/', getAllUserJournals);
router.get('/tasks/:taskId', getJournals);
router.post('/tasks/:taskId', validateJournalCreate, createJournal);
router.put('/:id', validateJournalCreate, updateJournal);
router.delete('/:id', deleteJournal);

export default router;
