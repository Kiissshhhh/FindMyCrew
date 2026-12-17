import React, { useEffect, useRef, useState } from 'react';
import { connectSocket } from '../services/socketService';

import {
  ActivityIndicator,
  Alert,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';

import {
  getCurrentLocation,
  requestLocationPermission,
  watchLocation,
  stopWatchingLocation,
  DeviceLocation,
} from '../services/locationService';

import MapScreen from './MapScreen';

const COLORS = {
  background: '#08130F',
  surface: '#102019',
  green: '#A3F477',
  white: '#F3F7F3',
  muted: '#91A397',
  border: '#294333',
};

export default function LocationTestScreen() {
  const [location, setLocation] = useState<DeviceLocation | null>(null);
  const [loading, setLoading] = useState(false);
  const [isTracking, setIsTracking] = useState(false);

  const watchId = useRef<number | null>(null);

  // Stop GPS tracking when this screen is unmounted.
  useEffect(() => {
    return () => {
      if (watchId.current !== null) {
        stopWatchingLocation(watchId.current);
        watchId.current = null;
      }
    };
  }, []);

  const handleGetLocation = async () => {
    try {
      setLoading(true);

      const permissionGranted = await requestLocationPermission();

      if (!permissionGranted) {
        Alert.alert(
          'Permission required',
          'Please allow location access to continue.',
        );
        return;
      }

      // Retrieve the initial GPS location.
      const currentLocation = await getCurrentLocation();

      setLocation(currentLocation);

      // Connect to the Socket.IO backend.
      try {
        await connectSocket();
        console.log('FindMyCrew Socket.IO connection successful!');
      } catch (socketError) {
        console.log('Socket.IO connection failed:', socketError);
      }

      // Stop an existing watcher before starting another.
      if (watchId.current !== null) {
        stopWatchingLocation(watchId.current);
        watchId.current = null;
      }

      // Start continuous GPS tracking.
      watchId.current = watchLocation(
        updatedLocation => {
          setLocation(updatedLocation);
        },
        error => {
          console.log('GPS tracking error:', error.message);
        },
      );

      setIsTracking(true);
    } catch (error) {
      Alert.alert(
        'Location error',
        error instanceof Error
          ? error.message
          : 'Unable to retrieve your location.',
      );
    } finally {
      setLoading(false);
    }
  };

  const handleStopTracking = () => {
    if (watchId.current !== null) {
      stopWatchingLocation(watchId.current);
      watchId.current = null;
    }

    setIsTracking(false);
  };

  // Display the map after the first location is detected.
  if (location) {
    return (
      <View style={styles.mapContainer}>
        <MapScreen
          latitude={location.latitude}
          longitude={location.longitude}
        />

        <View style={styles.trackingPanel}>
          <View style={styles.trackingInfo}>
            <View
              style={[
                styles.statusDot,
                {
                  backgroundColor: isTracking ? COLORS.green : COLORS.muted,
                },
              ]}
            />

            <View style={styles.trackingTextContainer}>
              <Text style={styles.trackingTitle}>
                {isTracking ? 'Live tracking active' : 'Tracking paused'}
              </Text>

              <Text style={styles.coordinates}>
                {location.latitude.toFixed(6)}, {location.longitude.toFixed(6)}
              </Text>
            </View>
          </View>

          <TouchableOpacity
            style={styles.trackingButton}
            onPress={isTracking ? handleStopTracking : handleGetLocation}
            disabled={loading}
          >
            {loading ? (
              <ActivityIndicator color={COLORS.background} />
            ) : (
              <Text style={styles.trackingButtonText}>
                {isTracking ? 'Stop' : 'Resume'}
              </Text>
            )}
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  // Initial location permission and loading screen.
  return (
    <View style={styles.container}>
      <Text style={styles.title}>Find Your Crew</Text>

      <Text style={styles.subtitle}>
        Allow location access to see your position on the map.
      </Text>

      <View style={styles.locationCard}>
        <Text style={styles.placeholder}>
          Your location will appear on the map once detected.
        </Text>
      </View>

      <TouchableOpacity
        style={styles.button}
        onPress={handleGetLocation}
        disabled={loading}
      >
        {loading ? (
          <ActivityIndicator color={COLORS.background} />
        ) : (
          <Text style={styles.buttonText}>Get My Current Location</Text>
        )}
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
    justifyContent: 'center',
    paddingHorizontal: 24,
  },
  title: {
    color: COLORS.white,
    fontSize: 26,
    fontWeight: '800',
    textAlign: 'center',
  },
  subtitle: {
    color: COLORS.muted,
    fontSize: 13,
    textAlign: 'center',
    marginTop: 10,
    marginBottom: 30,
    lineHeight: 20,
  },
  locationCard: {
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 16,
    padding: 22,
    minHeight: 140,
    justifyContent: 'center',
  },
  placeholder: {
    color: COLORS.muted,
    textAlign: 'center',
    fontSize: 13,
    lineHeight: 20,
  },
  button: {
    height: 54,
    backgroundColor: COLORS.green,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 24,
  },
  buttonText: {
    color: COLORS.background,
    fontSize: 15,
    fontWeight: '800',
  },
  mapContainer: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  trackingPanel: {
    position: 'absolute',
    bottom: 25,
    left: 16,
    right: 16,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 16,
    padding: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  trackingInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  statusDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    marginRight: 12,
  },
  trackingTextContainer: {
    flex: 1,
  },
  trackingTitle: {
    color: COLORS.white,
    fontSize: 14,
    fontWeight: '700',
  },
  coordinates: {
    color: COLORS.muted,
    fontSize: 10,
    marginTop: 5,
  },
  trackingButton: {
    backgroundColor: COLORS.green,
    paddingHorizontal: 20,
    paddingVertical: 11,
    borderRadius: 10,
    marginLeft: 10,
    minWidth: 75,
    alignItems: 'center',
  },
  trackingButtonText: {
    color: COLORS.background,
    fontSize: 13,
    fontWeight: '800',
  },
});
