
import { Request, Response, NextFunction } from 'express';
import { adminAuth } from '../config/firebaseAdmin.js';

declare global {
  namespace Express {
    interface Request {
      user?: {
        uid: string;
        phoneNumber?: string;
      };
    }
  }
}

export interface AuthenticatedRequest extends Request {
  user?: {
    uid: string;
    phoneNumber?: string;
  };
}

export const verifyFirebaseToken = async (
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      res.status(401).json({
        success: false,
        message: 'Authentication token is required.',
      });
      return;
    }

    const idToken = authHeader.split('Bearer ')[1];

    const decodedToken = await adminAuth.verifyIdToken(idToken);

    req.user = {
      uid: decodedToken.uid,
      phoneNumber: decodedToken.phone_number,
    };

    next();
  } catch (error) {
    console.error('Firebase token verification failed:', error);

    res.status(401).json({
      success: false,
      message: 'Invalid or expired authentication token.',
    });
  }
};
