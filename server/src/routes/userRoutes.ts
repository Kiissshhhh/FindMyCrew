
import { Router } from 'express';

import {
  getMyProfile,
  saveMyProfile,
} from '../controllers/userController.js';

import { verifyFirebaseToken } from '../middleware/authMiddleware.js';

const router = Router();

// Get the authenticated user's profile
router.get('/me', verifyFirebaseToken, getMyProfile);

// Create or update the authenticated user's profile
router.put('/me', verifyFirebaseToken, saveMyProfile);

export default router;
