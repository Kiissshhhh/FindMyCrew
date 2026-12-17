import BackgroundService from 'react-native-background-actions';
import { DeviceEventEmitter } from 'react-native';

import {
  DeviceLocation,
  watchLocation,
  stopWatchingLocation,
} from './locationService';

import { connectSocket, shareLocation, stopSharing } from './socketService';

import type { Socket } from 'socket.io-client';

interface BackgroundTaskParameters {
  crewId: string;
  initialLocation: DeviceLocation;
}

const LOCATION_EVENT = 'FindMyCrewBackgroundLocation';

let watchId: number | null = null;
let activeCrewId: string | null = null;
let activeSocket: Socket | null = null;
let latestLocation: DeviceLocation | null = null;

let stopTaskResolve: (() => void) | null = null;
let readyResolve: (() => void) | null = null;
let readyReject: ((error: Error) => void) | null = null;
let stopRequested = false;

const joinCrewRoom = (socket: Socket, crewId: string): Promise<void> => {
  return new Promise((resolve, reject) => {
    socket.emit(
      'joinCrewRoom',
      { crewId },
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

const backgroundTask = async (
  parameters?: BackgroundTaskParameters,
): Promise<void> => {
  if (!parameters) {
    throw new Error('Background tracking parameters are missing.');
  }

  const { crewId, initialLocation } = parameters;

  try {
    if (stopRequested) {
      return;
    }

    const socket = await connectSocket();

    if (stopRequested) {
      return;
    }

    activeSocket = socket;

    await joinCrewRoom(socket, crewId);

    if (stopRequested) {
      return;
    }

    await shareLocation({
      crewId,
      latitude: initialLocation.latitude,
      longitude: initialLocation.longitude,
      accuracy: initialLocation.accuracy,
    });

    if (stopRequested) {
      await stopSharing(crewId);
      return;
    }

    latestLocation = initialLocation;

    DeviceEventEmitter.emit(LOCATION_EVENT, initialLocation);

    const handleReconnect = async () => {
      if (stopRequested) {
        return;
      }

      try {
        console.log('Socket reconnected. Rejoining crew room.');

        await joinCrewRoom(socket, crewId);

        if (stopRequested) {
          return;
        }

        if (latestLocation) {
          await shareLocation({
            crewId,
            latitude: latestLocation.latitude,
            longitude: latestLocation.longitude,
            accuracy: latestLocation.accuracy,
          });

          console.log('Latest location shared after reconnection.');
        }
      } catch (error) {
        console.log(
          'Background reconnection recovery failed:',
          error instanceof Error ? error.message : error,
        );
      }
    };

    socket.on('connect', handleReconnect);

    watchId = watchLocation(
      location => {
        if (stopRequested) {
          return;
        }

        latestLocation = location;

        DeviceEventEmitter.emit(LOCATION_EVENT, location);

        shareLocation({
          crewId,
          latitude: location.latitude,
          longitude: location.longitude,
          accuracy: location.accuracy,
        }).catch(error => {
          console.log('Background location update failed:', error.message);
        });
      },
      error => {
        console.log('Background GPS error:', error.message);
      },
    );

    readyResolve?.();
    readyResolve = null;
    readyReject = null;

    await new Promise<void>(resolve => {
      stopTaskResolve = resolve;
    });

    socket.off('connect', handleReconnect);
  } catch (error) {
    const trackingError =
      error instanceof Error ? error : new Error('Background tracking failed.');

    readyReject?.(trackingError);
    readyResolve = null;
    readyReject = null;

    throw trackingError;
  }
};

export const isBackgroundLocationSharingActive = (): boolean => {
  return BackgroundService.isRunning() && activeCrewId !== null;
};

export const getActiveBackgroundCrewId = (): string | null => {
  return isBackgroundLocationSharingActive() ? activeCrewId : null;
};

export const getLatestBackgroundLocation = (): DeviceLocation | null => {
  return latestLocation;
};

export const startBackgroundLocationSharing = async (
  crewId: string,
  initialLocation: DeviceLocation,
): Promise<void> => {
  if (BackgroundService.isRunning()) {
    if (activeCrewId === crewId) {
      return;
    }

    throw new Error('Another background tracking session is active.');
  }

  stopRequested = false;
  activeCrewId = crewId;
  latestLocation = initialLocation;

  const readyPromise = new Promise<void>((resolve, reject) => {
    readyResolve = resolve;
    readyReject = reject;
  });

  try {
    await BackgroundService.start(backgroundTask, {
      taskName: 'FindMyCrewLocation',
      taskTitle: 'FindMyCrew is sharing your location',
      taskDesc: 'Your crew can see your live location.',
      taskIcon: {
        name: 'ic_launcher',
        type: 'mipmap',
      },
      color: '#A3F477',
      foregroundServiceType: ['location'],
      parameters: {
        crewId,
        initialLocation,
      },
    });

    await readyPromise;

    console.log('Background location tracking started.');
  } catch (error) {
    stopRequested = true;

    if (watchId !== null) {
      stopWatchingLocation(watchId);
      watchId = null;
    }

    if (activeSocket) {
      activeSocket.off('connect');
    }

    if (BackgroundService.isRunning()) {
      await BackgroundService.stop();
    }

    activeSocket = null;
    activeCrewId = null;
    latestLocation = null;

    readyResolve = null;
    readyReject = null;

    throw error;
  }
};

export const stopBackgroundLocationSharing = async (): Promise<void> => {
  const crewId = activeCrewId;

  stopRequested = true;

  if (watchId !== null) {
    stopWatchingLocation(watchId);
    watchId = null;
  }

  if (crewId) {
    try {
      await stopSharing(crewId);
    } catch (error) {
      console.log('Background stop-sharing notification failed:', error);
    }
  }

  stopTaskResolve?.();
  stopTaskResolve = null;

  if (BackgroundService.isRunning()) {
    await BackgroundService.stop();
  }

  if (activeSocket) {
    activeSocket.off('connect');
  }

  activeSocket = null;
  activeCrewId = null;
  latestLocation = null;

  console.log('Background location tracking stopped.');
};
