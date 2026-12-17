import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import mongoose from 'mongoose';
import { createServer } from 'http';
import { Server } from 'socket.io';
import Crew from './models/Crew.js';
import User from './models/User.js';

import userRoutes from './routes/userRoutes.js';

import { adminAuth } from './config/firebaseAdmin.js';

import {
  verifyFirebaseToken,
  AuthenticatedRequest,
} from './middleware/authMiddleware.js';

import crewRoutes from './routes/crewRoutes.js';

dotenv.config();

const app = express();
const PORT = Number(process.env.PORT) || 5000;

// -----------------------------------------
// ACTIVE CREW LOCATION CACHE
// -----------------------------------------

interface ActiveCrewLocation {
  crewId: string;
  userId: string;
  fullName: string;
  latitude: number;
  longitude: number;
  accuracy: number | null;
  updatedAt: string;
  status: 'live' | 'offline';
}

// crewId -> userId -> latest location
const activeCrewLocations = new Map<string, Map<string, ActiveCrewLocation>>();

// Create HTTP server using Express.
const httpServer = createServer(app);

// Initialize Socket.IO.
const io = new Server(httpServer, {
  cors: {
    origin: '*',
    methods: ['GET', 'POST'],
  },
});

app.use(cors());
app.use(express.json());

console.log('Firebase Admin connected:', adminAuth.app.name);

// -----------------------------------------
// SOCKET.IO FIREBASE AUTHENTICATION
// -----------------------------------------

io.use(async (socket, next) => {
  try {
    const token = socket.handshake.auth?.token;

    if (!token || typeof token !== 'string') {
      return next(new Error('Authentication token required'));
    }

    const decodedToken = await adminAuth.verifyIdToken(token);

    socket.data.userId = decodedToken.uid;

    next();
  } catch (error) {
    console.error('Socket authentication failed:', error);
    next(new Error('Invalid or expired authentication token'));
  }
});

// -----------------------------------------
// SOCKET.IO CONNECTION HANDLING
// -----------------------------------------

io.on('connection', socket => {
  const userId = socket.data.userId;

  // Track crews in which this socket is actively sharing.
  const sharingCrewIds = new Set<string>();

  console.log(`Authenticated user connected: ${userId}`);

  // Join a crew's private Socket.IO room.
  socket.on(
    'joinCrewRoom',
    async (
      payload: { crewId: string },
      callback?: (response: { success: boolean; message: string }) => void,
    ) => {
      try {
        const { crewId } = payload || {};

        // Validate crew ID.
        if (!crewId || !mongoose.Types.ObjectId.isValid(crewId)) {
          callback?.({
            success: false,
            message: 'Invalid crew ID.',
          });
          return;
        }

        // Verify that the crew exists, is active,
        // and contains the authenticated user.
        const crew = await Crew.findOne({
          _id: crewId,
          isActive: true,
          'members.userId': userId,
        }).select('_id');

        if (!crew) {
          callback?.({
            success: false,
            message: 'You are not a member of this active crew.',
          });
          return;
        }

        // Add the authenticated socket to the crew room.
        const roomName = `crew:${crewId}`;

        await socket.join(roomName);

        // Retrieve currently sharing members.
        const existingLocations = activeCrewLocations.get(crewId);

        const members = existingLocations
          ? Array.from(existingLocations.values()).filter(
              member => member.userId !== userId,
            )
          : [];

        // Send the current locations to this socket only.
        socket.emit('crewLocationsSnapshot', {
          crewId,
          members,
        });

        console.log(
          `User ${userId} joined crew room ${crewId}. Active members: ${members.length}`,
        );

        callback?.({
          success: true,
          message: 'Successfully joined crew room.',
        });
      } catch (error) {
        console.error('Crew room join error:', error);

        callback?.({
          success: false,
          message: 'Unable to join crew room.',
        });
      }
    },
  );

  // -----------------------------------------
  // SHARE LIVE LOCATION WITH CREW
  // -----------------------------------------

  socket.on(
    'shareLocation',
    async (
      payload: {
        crewId: string;
        latitude: number;
        longitude: number;
        accuracy?: number;
      },
      callback?: (response: { success: boolean; message: string }) => void,
    ) => {
      try {
        const { crewId, latitude, longitude, accuracy } = payload || {};

        // Validate crew ID.
        if (!crewId || !mongoose.Types.ObjectId.isValid(crewId)) {
          callback?.({
            success: false,
            message: 'Invalid crew ID.',
          });
          return;
        }

        // Validate GPS coordinates.
        if (
          typeof latitude !== 'number' ||
          typeof longitude !== 'number' ||
          !Number.isFinite(latitude) ||
          !Number.isFinite(longitude) ||
          latitude < -90 ||
          latitude > 90 ||
          longitude < -180 ||
          longitude > 180
        ) {
          callback?.({
            success: false,
            message: 'Invalid GPS coordinates.',
          });
          return;
        }

        // Validate optional GPS accuracy.
        if (
          accuracy !== undefined &&
          (typeof accuracy !== 'number' ||
            !Number.isFinite(accuracy) ||
            accuracy < 0)
        ) {
          callback?.({
            success: false,
            message: 'Invalid GPS accuracy.',
          });
          return;
        }

        const roomName = `crew:${crewId}`;

        // Only users who have successfully joined this room
        // can share locations with it.
        if (!socket.rooms.has(roomName)) {
          callback?.({
            success: false,
            message: 'You have not joined this crew room.',
          });
          return;
        }

        // Remember that this socket is actively sharing in this crew.
        sharingCrewIds.add(crewId);

        // Use the authenticated Firebase UID.
        // Never trust a user ID supplied by the client.
        // Retrieve the member's profile name.
        const profile = await User.findOne({
          userId,
        })
          .select('fullName')
          .lean();

        const locationData: ActiveCrewLocation = {
          crewId,
          userId,
          fullName: profile?.fullName || 'Crew member',
          latitude,
          longitude,
          accuracy: accuracy ?? null,
          updatedAt: new Date().toISOString(),
          status: 'live',
        };

        // Create the crew cache if it doesn't exist.
        if (!activeCrewLocations.has(crewId)) {
          activeCrewLocations.set(crewId, new Map());
        }

        // Store or update this member's latest location.
        activeCrewLocations.get(crewId)!.set(userId, locationData);

        // Broadcast to other members of this crew,
        // excluding the sender.
        socket.to(roomName).emit('locationUpdated', locationData);

        callback?.({
          success: true,
          message: 'Location shared successfully.',
        });
      } catch (error) {
        console.error('Location sharing error:', error);

        callback?.({
          success: false,
          message: 'Unable to share location.',
        });
      }
    },
  );

  // -----------------------------------------
  // STOP SHARING LIVE LOCATION
  // -----------------------------------------

  socket.on(
    'stopSharing',
    (
      payload: { crewId: string },
      callback?: (response: { success: boolean; message: string }) => void,
    ) => {
      try {
        const { crewId } = payload || {};

        // Validate crew ID.
        if (!crewId || !mongoose.Types.ObjectId.isValid(crewId)) {
          callback?.({
            success: false,
            message: 'Invalid crew ID.',
          });
          return;
        }

        const roomName = `crew:${crewId}`;

        // Only members who joined this crew room
        // can announce that they stopped sharing.
        if (!socket.rooms.has(roomName)) {
          callback?.({
            success: false,
            message: 'You have not joined this crew room.',
          });
          return;
        }

        // Mark this crew as no longer actively sharing.
        sharingCrewIds.delete(crewId);

        // Remove this member's cached location.
        const crewLocations = activeCrewLocations.get(crewId);

        crewLocations?.delete(userId);

        // Remove the crew cache if nobody is sharing.
        if (crewLocations?.size === 0) {
          activeCrewLocations.delete(crewId);
        }

        // Notify other crew members.
        socket.to(roomName).emit('locationSharingStopped', {
          crewId,
          userId: socket.data.userId,
          stoppedAt: new Date().toISOString(),
        });

        callback?.({
          success: true,
          message: 'Location sharing stopped successfully.',
        });

        console.log(
          `User ${socket.data.userId} stopped sharing in crew ${crewId}`,
        );
      } catch (error) {
        console.error('Stop sharing error:', error);

        callback?.({
          success: false,
          message: 'Unable to stop location sharing.',
        });
      }
    },
  );

  socket.on('disconnect', reason => {
    console.log(`User ${userId} disconnected: ${reason}`);

    // Remove locations and notify crew members.
    for (const crewId of sharingCrewIds) {
      const crewLocations = activeCrewLocations.get(crewId);

      crewLocations?.delete(userId);

      if (crewLocations?.size === 0) {
        activeCrewLocations.delete(crewId);
      }

      socket.to(`crew:${crewId}`).emit('locationSharingStopped', {
        crewId,
        userId,
        stoppedAt: new Date().toISOString(),
        reason: 'disconnected',
      });

      console.log(
        `Stopped sharing notification sent for user ${userId} in crew ${crewId}`,
      );
    }

    sharingCrewIds.clear();
  });
});

// -----------------------------------------
// BASIC API ROUTES
// -----------------------------------------

app.get('/', (_req, res) => {
  res.json({
    success: true,
    message: 'FindMyCrew API is running!',
  });
});

// Health check.
app.get('/health', (_req, res) => {
  res.status(200).json({
    success: true,
    status: 'healthy',
    service: 'FindMyCrew Backend',
    database:
      mongoose.connection.readyState === 1 ? 'connected' : 'disconnected',
  });
});

// Authenticated user profile.
app.get('/api/me', verifyFirebaseToken, (req, res) => {
  const authenticatedReq = req as AuthenticatedRequest;

  res.status(200).json({
    success: true,
    message: 'User authenticated successfully!',
    user: {
      uid: authenticatedReq.user?.uid,
      phoneNumber: authenticatedReq.user?.phoneNumber,
    },
  });
});

// Crew routes.
app.use('/api/crews', crewRoutes);
app.use('/api/users', userRoutes);

// -----------------------------------------
// CONNECT TO MONGODB AND START SERVER
// -----------------------------------------

const startServer = async () => {
  try {
    const mongoURI = process.env.MONGODB_URI;

    if (!mongoURI) {
      throw new Error('MONGODB_URI is missing from the .env file');
    }

    await mongoose.connect(mongoURI);

    console.log('MongoDB Atlas connected successfully!');

    httpServer.listen(PORT, '0.0.0.0', () => {
      console.log(`FindMyCrew server running on port ${PORT}`);
      console.log('Socket.IO server initialized successfully!');
    });
  } catch (error) {
    console.error('Failed to start FindMyCrew server:', error);
    process.exit(1);
  }
};

startServer();
