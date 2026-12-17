
import React, { useEffect, useRef, useState } from 'react';

import {
  ActivityIndicator,
  Alert,
  DeviceEventEmitter,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';

import { getAuth } from '@react-native-firebase/auth';

import {
  DeviceLocation,
  getCurrentLocation,
  requestLocationPermission,
} from '../services/locationService';

import { connectSocket } from '../services/socketService';

import {
  getActiveBackgroundCrewId,
  getLatestBackgroundLocation,
  isBackgroundLocationSharingActive,
  startBackgroundLocationSharing,
  stopBackgroundLocationSharing,
} from '../services/backgroundLocationService';

import type { CrewMapMember } from './MapScreen';

import MapScreen from './MapScreen';

interface Props {
  crewId: string;
  onBack: () => void;
}

const COLORS = {
  background: '#08130F',
  surface: '#102019',
  green: '#A3F477',
  white: '#F3F7F3',
  muted: '#91A397',
  border: '#294333',
};

const BACKGROUND_LOCATION_EVENT = 'FindMyCrewBackgroundLocation';

export default function LiveCrewMapScreen({
  crewId,
  onBack,
}: Props) {
  const [location, setLocation] = useState<DeviceLocation | null>(null);
  const [otherMembers, setOtherMembers] = useState<CrewMapMember[]>([]);
  const [loading, setLoading] = useState(true);
  const [isTracking, setIsTracking] = useState(false);
  const [error, setError] = useState('');

  const mounted = useRef(false);
  const startingRef = useRef(false);

  const socketRef = useRef<
    Awaited<ReturnType<typeof connectSocket>> | null
  >(null);

  const locationUpdateHandler = useRef<
    ((data: CrewMapMember & { crewId: string }) => void) | null
  >(null);

  const sharingStoppedHandler = useRef<
    ((data: { crewId: string; userId: string }) => void) | null
  >(null);

  const crewSnapshotHandler = useRef<
    ((data: { crewId: string; members: CrewMapMember[] }) => void) | null
  >(null);

  // -----------------------------------------
  // SOCKET LISTENERS
  // -----------------------------------------

  const setupSocketListeners = (
    socket: Awaited<ReturnType<typeof connectSocket>>,
  ) => {
    const currentUserId = getAuth().currentUser?.uid;

    // Receive existing locations when joining a crew.
    const handleCrewLocationsSnapshot = (data: {
      crewId: string;
      members: CrewMapMember[];
    }) => {
      if (!mounted.current || data.crewId !== crewId) {
        return;
      }

      const members = data.members
        .filter(member => member.userId !== currentUserId)
        .map(member => ({
          ...member,
          fullName: member.fullName || 'Crew member',
        }));

      setOtherMembers(members);
    };

    // Receive live location updates.
    const handleLocationUpdate = (
      data: CrewMapMember & { crewId: string },
    ) => {
      if (
        !mounted.current ||
        data.crewId !== crewId ||
        data.userId === currentUserId
      ) {
        return;
      }

      const updatedMember: CrewMapMember = {
        userId: data.userId,
        latitude: data.latitude,
        longitude: data.longitude,
        fullName: data.fullName || 'Crew member',
        updatedAt: data.updatedAt,
      };

      setOtherMembers(previous => {
        const existingIndex = previous.findIndex(
          member => member.userId === data.userId,
        );

        if (existingIndex === -1) {
          return [...previous, updatedMember];
        }

        return previous.map((member, index) =>
          index === existingIndex ? updatedMember : member,
        );
      });
    };

    // Remove a member when they stop sharing.
    const handleSharingStopped = (data: {
      crewId: string;
      userId: string;
    }) => {
      if (!mounted.current || data.crewId !== crewId) {
        return;
      }

      setOtherMembers(previous =>
        previous.filter(member => member.userId !== data.userId),
      );
    };

    // Remove old listeners before registering new ones.
    if (locationUpdateHandler.current) {
      socket.off('locationUpdated', locationUpdateHandler.current);
    }

    if (sharingStoppedHandler.current) {
      socket.off(
        'locationSharingStopped',
        sharingStoppedHandler.current,
      );
    }

    if (crewSnapshotHandler.current) {
      socket.off(
        'crewLocationsSnapshot',
        crewSnapshotHandler.current,
      );
    }

    locationUpdateHandler.current = handleLocationUpdate;
    sharingStoppedHandler.current = handleSharingStopped;
    crewSnapshotHandler.current = handleCrewLocationsSnapshot;

    socket.on('locationUpdated', handleLocationUpdate);
    socket.on('locationSharingStopped', handleSharingStopped);
    socket.on('crewLocationsSnapshot', handleCrewLocationsSnapshot);
  };

  // -----------------------------------------
  // JOIN CREW ROOM
  // -----------------------------------------

  const joinCrewRoom = async (
    socket: Awaited<ReturnType<typeof connectSocket>>,
  ) => {
    await new Promise<void>((resolve, reject) => {
      socket.emit(
        'joinCrewRoom',
        { crewId },
        (response: { success: boolean; message: string }) => {
          if (response?.success) {
            resolve();
          } else {
            reject(
              new Error(
                response?.message || 'Unable to join crew room.',
              ),
            );
          }
        },
      );
    });
  };

  // -----------------------------------------
  // START LOCATION TRACKING
  // -----------------------------------------

  const startLocationTracking = async () => {
    if (startingRef.current || !mounted.current) {
      return;
    }

    startingRef.current = true;

    try {
      setLoading(true);
      setError('');

      // Step 1: Request location permission.
      const permissionGranted = await requestLocationPermission();

      if (!permissionGranted) {
        throw new Error('Location permission is required.');
      }

      if (!mounted.current) {
        return;
      }

      // Step 2: Check whether background tracking is already running.
      const existingCrewId = getActiveBackgroundCrewId();

      if (existingCrewId && existingCrewId !== crewId) {
        throw new Error(
          'Location sharing is already active for another crew. Stop that session first.',
        );
      }

      // Step 3: Reuse the latest location if a session already exists.
      const existingLocation = existingCrewId
        ? getLatestBackgroundLocation()
        : null;

      const initialLocation =
        existingLocation ?? (await getCurrentLocation());

      if (!mounted.current) {
        return;
      }

      setLocation(initialLocation);

      // Step 4: Connect the foreground socket.
      const socket = await connectSocket();

      if (!mounted.current) {
        return;
      }

      socketRef.current = socket;

      // Step 5: Register listeners for other crew members.
      setupSocketListeners(socket);

      // Step 6: Join the crew room.
      await joinCrewRoom(socket);

      if (!mounted.current) {
        return;
      }

      // Step 7: Start background tracking if it isn't already running.
      if (!isBackgroundLocationSharingActive()) {
        await startBackgroundLocationSharing(
          crewId,
          initialLocation,
        );
      }

      if (!mounted.current) {
        return;
      }

      // Step 8: Update the screen.
      const latestLocation = getLatestBackgroundLocation();

      if (latestLocation) {
        setLocation(latestLocation);
      }

      setIsTracking(isBackgroundLocationSharingActive());

      console.log(
        'FindMyCrew: Location tracking initialized successfully.',
      );
    } catch (err) {
      const message =
        err instanceof Error
          ? err.message
          : 'Unable to start live location sharing.';

      console.log('Location tracking error:', err);

      if (mounted.current) {
        setError(message);
        setIsTracking(false);

        Alert.alert('Location sharing error', message);
      }
    } finally {
      startingRef.current = false;

      if (mounted.current) {
        setLoading(false);
      }
    }
  };

  // -----------------------------------------
  // COMPONENT LIFECYCLE
  // -----------------------------------------

  useEffect(() => {
    mounted.current = true;

    // Receive location updates from the background service.
    const locationSubscription = DeviceEventEmitter.addListener(
      BACKGROUND_LOCATION_EVENT,
      (updatedLocation: DeviceLocation) => {
        if (mounted.current) {
          setLocation(updatedLocation);
          setIsTracking(true);
        }
      },
    );

    startLocationTracking();

    return () => {
      mounted.current = false;

      locationSubscription.remove();

      // Remove foreground socket listeners.
      if (socketRef.current && locationUpdateHandler.current) {
        socketRef.current.off(
          'locationUpdated',
          locationUpdateHandler.current,
        );
      }

      if (socketRef.current && sharingStoppedHandler.current) {
        socketRef.current.off(
          'locationSharingStopped',
          sharingStoppedHandler.current,
        );
      }

      if (socketRef.current && crewSnapshotHandler.current) {
        socketRef.current.off(
          'crewLocationsSnapshot',
          crewSnapshotHandler.current,
        );
      }

      locationUpdateHandler.current = null;
      sharingStoppedHandler.current = null;
      crewSnapshotHandler.current = null;
      socketRef.current = null;

      // IMPORTANT:
      // Do not stop the background service here.
      // It must continue when the user leaves this screen.
      console.log(
        'FindMyCrew: Live map screen unmounted. Background tracking preserved.',
      );
    };
  }, [crewId]);

  // -----------------------------------------
  // STOP LOCATION TRACKING
  // -----------------------------------------

  const handleStopTracking = async () => {
    if (loading) {
      return;
    }

    setLoading(true);

    try {
      await stopBackgroundLocationSharing();

      setIsTracking(false);

      console.log('FindMyCrew: Background location sharing stopped.');
    } catch (err) {
      console.log('Unable to stop background tracking:', err);

      Alert.alert(
        'Unable to stop sharing',
        err instanceof Error
          ? err.message
          : 'Something went wrong while stopping location sharing.',
      );
    } finally {
      if (mounted.current) {
        setLoading(false);
      }
    }
  };

  // -----------------------------------------
  // RESUME LOCATION TRACKING
  // -----------------------------------------

  const handleResumeTracking = () => {
    if (!loading) {
      startLocationTracking();
    }
  };

  // -----------------------------------------
  // LOADING SCREEN
  // -----------------------------------------

  if (loading && !location) {
    return (
      <View style={styles.centerContainer}>
        <ActivityIndicator size="large" color={COLORS.green} />

        <Text style={styles.statusText}>
          Connecting to your crew...
        </Text>
      </View>
    );
  }

  // -----------------------------------------
  // ERROR SCREEN
  // -----------------------------------------

  if (error && !location) {
    return (
      <View style={styles.centerContainer}>
        <Text style={styles.errorTitle}>
          Unable to start live map
        </Text>

        <Text style={styles.statusText}>{error}</Text>

        <TouchableOpacity
          style={styles.actionButton}
          onPress={handleResumeTracking}
          disabled={loading}
        >
          <Text style={styles.actionButtonText}>
            {loading ? 'Please wait...' : 'Try again'}
          </Text>
        </TouchableOpacity>

        <TouchableOpacity onPress={onBack}>
          <Text style={styles.backText}>Go back</Text>
        </TouchableOpacity>
      </View>
    );
  }

  if (!location) {
    return null;
  }

  // -----------------------------------------
  // MAIN LIVE MAP SCREEN
  // -----------------------------------------

  return (
    <View style={styles.container}>
      {/* HEADER */}
      <View style={styles.header}>
        <TouchableOpacity onPress={onBack}>
          <Text style={styles.backText}>← Back</Text>
        </TouchableOpacity>

        <Text style={styles.headerTitle}>LIVE CREW MAP</Text>

        <View style={styles.memberBadge}>
          <Text style={styles.memberBadgeText}>
            {otherMembers.length + 1}
          </Text>
        </View>
      </View>

      {/* MAP */}
      <View style={styles.mapContainer}>
        <MapScreen
          latitude={location.latitude}
          longitude={location.longitude}
          otherMembers={otherMembers}
        />
      </View>

      {/* TRACKING STATUS */}
      <View style={styles.bottomPanel}>
        <View style={styles.statusRow}>
          <View
            style={[
              styles.statusDot,
              {
                backgroundColor: isTracking
                  ? COLORS.green
                  : '#E6B85C',
              },
            ]}
          />

          <View style={styles.statusInfo}>
            <Text style={styles.statusTitle}>
              {isTracking
                ? 'Sharing your live location'
                : 'Location sharing paused'}
            </Text>

            <Text style={styles.memberCount}>
              {otherMembers.length} other crew member(s) detected
            </Text>
          </View>

          <TouchableOpacity
            style={[
              styles.actionButton,
              loading && styles.disabledButton,
            ]}
            onPress={
              isTracking
                ? handleStopTracking
                : handleResumeTracking
            }
            disabled={loading}
          >
            {loading ? (
              <ActivityIndicator color={COLORS.background} />
            ) : (
              <Text style={styles.actionButtonText}>
                {isTracking ? 'Stop' : 'Resume'}
              </Text>
            )}
          </TouchableOpacity>
        </View>
      </View>
    </View>
  );
}

// -----------------------------------------
// STYLES
// -----------------------------------------

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },

  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 14,
    backgroundColor: COLORS.background,
  },

  headerTitle: {
    color: COLORS.white,
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 1.5,
  },

  backText: {
    color: COLORS.green,
    fontSize: 13,
    fontWeight: '700',
    marginTop: 18,
  },

  memberBadge: {
    backgroundColor: '#25432B',
    borderRadius: 10,
    minWidth: 32,
    padding: 8,
    alignItems: 'center',
  },

  memberBadgeText: {
    color: COLORS.green,
    fontWeight: '800',
  },

  mapContainer: {
    flex: 1,
  },

  bottomPanel: {
    backgroundColor: COLORS.surface,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    paddingHorizontal: 18,
    paddingVertical: 18,
  },

  statusRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },

  statusDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    marginRight: 12,
  },

  statusInfo: {
    flex: 1,
  },

  statusTitle: {
    color: COLORS.white,
    fontSize: 13,
    fontWeight: '800',
  },

  memberCount: {
    color: COLORS.muted,
    fontSize: 10,
    marginTop: 5,
  },

  actionButton: {
    backgroundColor: COLORS.green,
    borderRadius: 10,
    paddingHorizontal: 17,
    paddingVertical: 11,
    marginLeft: 10,
  },

  disabledButton: {
    opacity: 0.6,
  },

  actionButtonText: {
    color: COLORS.background,
    fontSize: 12,
    fontWeight: '800',
  },

  centerContainer: {
    flex: 1,
    backgroundColor: COLORS.background,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 25,
  },

  statusText: {
    color: COLORS.muted,
    fontSize: 13,
    textAlign: 'center',
    marginTop: 14,
    lineHeight: 20,
  },

  errorTitle: {
    color: COLORS.white,
    fontSize: 20,
    fontWeight: '800',
    textAlign: 'center',
  },
});
