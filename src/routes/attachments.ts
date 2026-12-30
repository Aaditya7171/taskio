import { Router } from 'express';
import { authenticateToken } from '../middleware/auth';
import {
  uploadAttachment,
  getAttachments,
  deleteAttachment,
  upload
} from '../controllers/attachmentController';

const router = Router();

router.use(authenticateToken);

router.post('/tasks/:taskId', upload.single('file'), uploadAttachment);
router.get('/tasks/:taskId', getAttachments);
router.delete('/:id', deleteAttachment);

export default router;
