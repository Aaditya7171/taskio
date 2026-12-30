import { Router } from 'express';
import multer from 'multer';
import { authenticateToken } from '../middleware/auth';
import { validateUserUpdate } from '../middleware/validation';
import {
  getProfile,
  updateProfile,
  deleteProfile,
  getUserStats,
  uploadProfilePicture,
  changePassword,
  toggle2FA,
  toggleTaskAlerts,
  getAlertPreferences
} from '../controllers/userController';

const router = Router();

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 5 * 1024 * 1024
  },
  fileFilter: (req, file, cb) => {
    if (file.mimetype.startsWith('image/')) {
      cb(null, true);
    } else {
      cb(new Error('Only image files are allowed'));
    }
  }
});

router.use(authenticateToken);

router.get('/profile', getProfile);
router.put('/profile', validateUserUpdate, updateProfile);
router.post('/profile-picture', upload.single('profilePicture'), uploadProfilePicture);
router.delete('/profile', deleteProfile);
router.get('/stats', getUserStats);
router.post('/change-password', changePassword);
router.post('/toggle-2fa', toggle2FA);
router.get('/alert-preferences', getAlertPreferences);
router.post('/toggle-alerts', toggleTaskAlerts);

export default router;
