import { getAuth, getIdToken } from '@react-native-firebase/auth';
import { io, Socket } from 'socket.io-client';

// Android emulator connects to the computer's localhost
const SOCKET_URL = 'http://10.0.2.2:5000';

let socket: Socket | null = null;

export const connectSocket = async (): Promise<Socket> => {
  // Reuse an existing connection.
  if (socket?.connected) {
    return socket;
  }

  const currentUser = getAuth().currentUser;

  if (!currentUser) {
    throw new Error('User is not authenticated.');
  }

  // Get the Firebase authentication token.
  const token = await getIdToken(currentUser);

  // Create the Socket.IO connection.
  if (!socket) {
    socket = io(SOCKET_URL, {
      autoConnect: false,
      transports: ['websocket'],
      reconnection: true,
      reconnectionAttempts: Infinity,
      reconnectionDelay: 1000,
      reconnectionDelayMax: 5000,
      randomizationFactor: 0.5,
      timeout: 20000,
      auth: {
        token,
      },
    });
  } else {
    // Refresh the token before reconnecting.
    socket.auth = { token };
  }

  return new Promise((resolve, reject) => {
    const currentSocket = socket!;

    const handleConnect = () => {
      console.log('Socket.IO connected:', currentSocket.id);
      cleanup();
      resolve(currentSocket);
    };

    const handleError = (error: Error) => {
      console.log('Socket.IO connection error:', error.message);
      cleanup();
      reject(error);
    };

    const cleanup = () => {
      currentSocket.off('connect', handleConnect);
      currentSocket.off('connect_error', handleError);
    };

    currentSocket.once('connect', handleConnect);
    currentSocket.once('connect_error', handleError);

    currentSocket.connect();
  });
};

// Return the existing socket instance.
export const getSocket = (): Socket | null => {
  return socket;
};

// Disconnect the socket.
export const disconnectSocket = (): void => {
  if (socket) {
    socket.disconnect();
    socket = null;
    console.log('Socket.IO disconnected.');
  }
};

export interface LocationPayload {
  crewId: string;
  latitude: number;
  longitude: number;
  accuracy?: number;
}

export const shareLocation = (location: LocationPayload): Promise<void> => {
  return new Promise((resolve, reject) => {
    if (!socket?.connected) {
      reject(new Error('Socket.IO is not connected.'));
      return;
    }

    socket.emit(
      'shareLocation',
      location,
      (response: { success: boolean; message: string }) => {
        if (response.success) {
          resolve();
        } else {
          reject(new Error(response.message));
        }
      },
    );
  });
};

export const stopSharing = (crewId: string): Promise<void> => {
  return new Promise((resolve, reject) => {
    if (!socket?.connected) {
      reject(new Error('Socket.IO is not connected.'));
      return;
    }

    socket.emit(
      'stopSharing',
      { crewId },
      (response: { success: boolean; message: string }) => {
        if (response.success) {
          console.log('Location sharing stopped for crew:', crewId);
          resolve();
        } else {
          reject(new Error(response.message));
        }
      },
    );
  });
};
