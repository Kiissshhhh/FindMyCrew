import { Request, Response } from 'express';
import Crew from '../models/Crew.js';
import User from '../models/User.js';
import { generateInviteCode } from '../utils/inviteCode.js';
import { AuthenticatedRequest } from '../middleware/authMiddleware.js';

// Create a new crew
export const createCrew = async (req: Request, res: Response) => {
  try {
    const { name } = req.body;
    const userId = req.user?.uid;

    if (!userId) {
      return res.status(401).json({
        success: false,
        message: 'User authentication required.',
      });
    }

    if (typeof name !== 'string' || name.trim().length < 3 || name.trim().length > 30) {
      return res.status(400).json({
        success: false,
        message: 'Crew name must be between 3 and 30 characters.',
      });
    }

    const crew = await Crew.create({
      name: name.trim(),
      inviteCode: generateInviteCode(),
      createdBy: userId,
      members: [
        {
          userId,
          role: 'admin',
        },
      ],
    });

    return res.status(201).json({
      success: true,
      message: 'Crew created successfully!',
      crew,
    });
  } catch (error) {
    console.error('Create crew error:', error);

    return res.status(500).json({
      success: false,
      message: 'Unable to create crew. Please try again.',
    });
  }
};

// Join an existing crew using its invite code
export const joinCrew = async (
  req: AuthenticatedRequest,
  res: Response
): Promise<void> => {
  try {
    const userId = req.user?.uid;
    const inviteCode = req.body.inviteCode;

    if (!userId) {
      res.status(401).json({
        success: false,
        message: 'User authentication required.',
      });
      return;
    }

    if (
      typeof inviteCode !== 'string' ||
      inviteCode.trim().length === 0
    ) {
      res.status(400).json({
        success: false,
        message: 'Please provide an invite code.',
      });
      return;
    }

    const cleanedCode = inviteCode.trim().toUpperCase();

    // Find an active crew with this invite code
    const crew = await Crew.findOne({
      inviteCode: cleanedCode,
      isActive: true,
    });

    if (!crew) {
      res.status(404).json({
        success: false,
        message: 'Invalid invite code or this crew is no longer active.',
      });
      return;
    }

    // Prevent the same user from joining twice
    const alreadyMember = crew.members.some(
      (member) => member.userId === userId
    );

    if (alreadyMember) {
      res.status(409).json({
        success: false,
        message: 'You are already a member of this crew.',
        crew: {
          id: crew._id,
          name: crew.name,
          inviteCode: crew.inviteCode,
        },
      });
      return;
    }

    // Add the authenticated user as a regular member
    crew.members.push({
      userId,
      role: 'member',
      joinedAt: new Date(),
    });

    await crew.save();

    res.status(200).json({
      success: true,
      message: `You successfully joined ${crew.name}!`,
      crew: {
        id: crew._id,
        name: crew.name,
        inviteCode: crew.inviteCode,
        createdBy: crew.createdBy,
        members: crew.members,
      },
    });
  } catch (error) {
    console.error('Join crew error:', error);

    res.status(500).json({
      success: false,
      message: 'Something went wrong while joining the crew.',
    });
  }
};

// Get all crews belonging to the authenticated user
export const getMyCrews = async (req: Request, res: Response) => {
  try {
    const userId = req.user?.uid;

    if (!userId) {
      return res.status(401).json({
        success: false,
        message: 'User authentication required.',
      });
    }

    const crews = await Crew.find({
      'members.userId': userId,
      isActive: true,
    }).sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      crews,
    });
  } catch (error) {
    console.error('Get crews error:', error);

    return res.status(500).json({
      success: false,
      message: 'Unable to retrieve crews.',
    });
  }
};


// Get a crew by its MongoDB ID, including member names
export const getCrewById = async (req: Request, res: Response) => {
  try {
    const userId = req.user?.uid;
    const { crewId } = req.params;

    // Only active crew members can access crew details.
    const crew = await Crew.findOne({
      _id: crewId,
      'members.userId': userId,
      isActive: true,
    });

    if (!crew) {
      return res.status(404).json({
        success: false,
        message: 'Crew not found or you are not a member.',
      });
    }

    // Collect Firebase user IDs of all crew members.
    const memberUserIds = crew.members.map(
      member => member.userId,
    );

    // Fetch only names and user IDs. Phone numbers remain private.
    const users = await User.find({
      userId: { $in: memberUserIds },
    })
      .select('userId fullName')
      .lean();

    // Match each crew member with their MongoDB profile.
    const membersWithNames = crew.members.map(member => {
      const profile = users.find(
        user => user.userId === member.userId,
      );

      return {
        userId: member.userId,
        role: member.role,
        joinedAt: member.joinedAt,
        fullName: profile?.fullName || 'Unknown member',
      };
    });

    const crewWithMembers = {
      ...crew.toObject(),
      members: membersWithNames,
    };

    return res.status(200).json({
      success: true,
      crew: crewWithMembers,
    });
  } catch (error) {
    console.error('Get crew error:', error);

    return res.status(500).json({
      success: false,
      message: 'Unable to retrieve crew.',
    });
  }
};
