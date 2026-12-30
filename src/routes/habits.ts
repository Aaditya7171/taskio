import { Router } from 'express';
import { authenticateToken } from '../middleware/auth';
import { validateHabitCreate, validateHabitUpdate } from '../middleware/validation';
import {
  getHabits,
  getHabit,
  createHabit,
  updateHabit,
  deleteHabit,
  completeHabit
} from '../controllers/habitController';

const router = Router();

router.use(authenticateToken);

router.get('/', getHabits);
router.post('/', validateHabitCreate, createHabit);
router.get('/:id', getHabit);
router.put('/:id', validateHabitUpdate, updateHabit);
router.delete('/:id', deleteHabit);
router.post('/:id/complete', completeHabit);

export default router;
