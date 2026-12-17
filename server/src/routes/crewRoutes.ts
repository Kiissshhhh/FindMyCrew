
import { Router } from 'express';

import {
  createCrew,
  joinCrew,
  getMyCrews,
  getCrewById,
} from '../controllers/crewController.js';

import { verifyFirebaseToken } from '../middleware/authMiddleware.js';

const router = Router();

// All crew routes require Firebase authentication
router.post('/', verifyFirebaseToken, createCrew);
router.post('/join', verifyFirebaseToken, joinCrew);
router.get('/my', verifyFirebaseToken, getMyCrews);
router.get('/:crewId', verifyFirebaseToken, getCrewById);

export default router;
