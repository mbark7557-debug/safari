import { Router } from 'express';
import { uploadProfilePicture } from './upload.controller';
import { requireAuth } from '../../middleware/authMiddleware';
import { upload } from './multer.config';

const router = Router();

// POST /api/upload/profile
router.post('/profile', requireAuth, upload.single('image'), uploadProfilePicture);

export default router;
