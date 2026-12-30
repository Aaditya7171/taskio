import { Router } from 'express';
import { authenticateToken } from '../middleware/auth';
import {
  validateTaskCreate,
  validateTaskUpdate,
  validateTaskQuery
} from '../middleware/validation';
import {
  getTasks,
  getTask,
  createTask,
  updateTask,
  deleteTask
} from '../controllers/taskController';

const router = Router();

router.use(authenticateToken);

router.get('/', validateTaskQuery, getTasks);
router.post('/', validateTaskCreate, createTask);
router.get('/:id', getTask);
router.put('/:id', validateTaskUpdate, updateTask);
router.delete('/:id', deleteTask);

export default router;
