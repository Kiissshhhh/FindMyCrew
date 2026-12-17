
import Geolocation from 'react-native-geolocation-service';

import {
  PermissionsAndroid,
  Platform,
} from 'react-native';

export interface DeviceLocation {
  latitude: number;
  longitude: number;
  accuracy: number;
}

// Request foreground location permission
export const requestLocationPermission = async (): Promise<boolean> => {
  if (Platform.OS === 'ios') {
    return false; // Android-first implementation for now
  }

  const permission = await PermissionsAndroid.request(
    PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION,
    {
      title: 'FindMyCrew Location Permission',
      message:
        'FindMyCrew needs access to your location to show your position and help your crew find you.',
      buttonPositive: 'Allow',
      buttonNegative: 'Deny',
    },
  );

  return permission === PermissionsAndroid.RESULTS.GRANTED;
};

// Get the device's current GPS location
export const getCurrentLocation = async (): Promise<DeviceLocation> => {
  return new Promise((resolve, reject) => {
    Geolocation.getCurrentPosition(
      position => {
        resolve({
          latitude: position.coords.latitude,
          longitude: position.coords.longitude,
          accuracy: position.coords.accuracy,
        });
      },
      error => {
        reject(new Error(error.message));
      },
      {
        enableHighAccuracy: true,
        timeout: 20000,
        maximumAge: 5000,
        forceRequestLocation: true,
        showLocationDialog: true,
      },
    );
  });
};


export const watchLocation = (
  onLocationUpdate: (location: DeviceLocation) => void,
  onError: (error: Error) => void,
): number => {
  return Geolocation.watchPosition(
    position => {
      onLocationUpdate({
        latitude: position.coords.latitude,
        longitude: position.coords.longitude,
        accuracy: position.coords.accuracy,
      });
    },
    error => {
      onError(new Error(error.message));
    },
    {
      enableHighAccuracy: true,
      distanceFilter: 5,
      interval: 3000,
      fastestInterval: 2000,
      forceRequestLocation: true,
      showLocationDialog: true,
    },
  );
};

export const stopWatchingLocation = (watchId: number): void => {
  Geolocation.clearWatch(watchId);
};