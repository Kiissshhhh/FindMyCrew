
import { Response } from 'express';
import User from '../models/User.js';
import { AuthenticatedRequest } from '../middleware/authMiddleware.js';

// Get the logged-in user's profile
export const getMyProfile = async (
  req: AuthenticatedRequest,
  res: Response,
): Promise<void> => {
  try {
    const userId = req.user?.uid;

    if (!userId) {
      res.status(401).json({
        success: false,
        message: 'User authentication required.',
      });
      return;
    }

    const user = await User.findOne({ userId });

    if (!user) {
      res.status(404).json({
        success: false,
        message: 'Profile not found. Please complete your profile.',
      });
      return;
    }

    res.status(200).json({
      success: true,
      user,
    });
  } catch (error) {
    console.error('Get user profile error:', error);

    res.status(500).json({
      success: false,
      message: 'Unable to retrieve your profile.',
    });
  }
};

// Create or update the logged-in user's profile
export const saveMyProfile = async (
  req: AuthenticatedRequest,
  res: Response,
): Promise<void> => {
  try {
    const userId = req.user?.uid;
    const phoneNumber = req.user?.phoneNumber;
    const { fullName } = req.body;

    if (!userId || !phoneNumber) {
      res.status(401).json({
        success: false,
        message: 'Valid phone authentication is required.',
      });
      return;
    }

    if (
      typeof fullName !== 'string' ||
      fullName.trim().length < 2 ||
      fullName.trim().length > 50
    ) {
      res.status(400).json({
        success: false,
        message: 'Name must contain between 2 and 50 characters.',
      });
      return;
    }

    const user = await User.findOneAndUpdate(
      { userId },
      {
        $set: {
          fullName: fullName.trim(),
          phoneNumber,
        },
      },
      {
        new: true,
        upsert: true,
        runValidators: true,
        setDefaultsOnInsert: true,
      },
    );

    res.status(200).json({
      success: true,
      message: 'Profile saved successfully!',
      user,
    });
  } catch (error) {
    console.error('Save user profile error:', error);

    res.status(500).json({
      success: false,
      message: 'Unable to save your profile.',
    });
  }
};
