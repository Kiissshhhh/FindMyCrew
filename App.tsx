
import React, { useEffect, useState } from 'react';

import CreateCrewScreen from './src/screens/CreateCrewScreen';
import JoinCrewScreen from './src/screens/JoinCrewScreen';
import PhoneAuthScreen from './src/screens/PhoneAuthScreen';
import MyCrewsScreen from './src/screens/MyCrewsScreen';
import CrewDetailsScreen from './src/screens/CrewDetailsScreen';
import ProfileSetupScreen from './src/screens/ProfileSetupScreen';
import LiveCrewMapScreen from './src/screens/LiveCrewMapScreen';

import { fetchUserProfile } from './src/services/api';
import type { Crew } from './src/services/api';

import {
  getAuth,
  onAuthStateChanged,
} from '@react-native-firebase/auth';

import {
  ActivityIndicator,
  StatusBar,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';

import {
  SafeAreaProvider,
  SafeAreaView,
} from 'react-native-safe-area-context';

const COLORS = {
  background: '#08130F',
  green: '#A3F477',
  white: '#F3F7F3',
  muted: '#91A397',
};

export default function App() {
  const [currentScreen, setCurrentScreen] = useState<
    'crews' | 'create' | 'join' | 'details' | 'profile' | 'liveMap'
  >('crews');

  const [selectedCrewId, setSelectedCrewId] = useState<string | null>(null);

  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [authLoading, setAuthLoading] = useState(true);

  const [profileCheckError, setProfileCheckError] = useState<string | null>(
    null,
  );

  const [retryCount, setRetryCount] = useState(0);

  // ----------------------------------
  // FIREBASE AUTH + PROFILE CHECK
  // ----------------------------------

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(
      getAuth(),
      async user => {
        if (!user) {
          setIsAuthenticated(false);
          setCurrentScreen('crews');
          setSelectedCrewId(null);
          setProfileCheckError(null);
          setAuthLoading(false);
          return;
        }

        setIsAuthenticated(true);
        setAuthLoading(true);
        setProfileCheckError(null);

        try {
          const result = await fetchUserProfile();

          if (result.user) {
            setCurrentScreen('crews');
          } else {
            setCurrentScreen('profile');
          }
        } catch (error) {
          console.error('Profile check failed:', error);

          setProfileCheckError(
            error instanceof Error
              ? error.message
              : 'Unable to connect to the server.',
          );
        } finally {
          setAuthLoading(false);
        }
      },
    );

    return unsubscribe;
  }, [retryCount]);

  // ----------------------------------
  // NAVIGATION FUNCTIONS
  // ----------------------------------

  const handleCreateCrew = () => {
    setCurrentScreen('create');
  };

  const handleJoinCrew = () => {
    setCurrentScreen('join');
  };

  const handleBackToCrews = () => {
    setCurrentScreen('crews');
  };

  const handleOpenCrew = (crew: Crew) => {
    setSelectedCrewId(crew._id);
    setCurrentScreen('details');
  };

  const handleOpenLiveMap = () => {
    setCurrentScreen('liveMap');
  };

  const handleBackToCrewDetails = () => {
    setCurrentScreen('details');
  };

  // ----------------------------------
  // MAIN APP
  // ----------------------------------

  return (
    <SafeAreaProvider>
      <SafeAreaView style={styles.safeArea} edges={['top', 'bottom']}>
        <StatusBar barStyle="light-content" />

        {authLoading ? (
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" color={COLORS.green} />
            <Text style={styles.loadingText}>
              Checking your profile...
            </Text>
          </View>
        ) : !isAuthenticated ? (
          <PhoneAuthScreen
            onLoginSuccess={() => {
              // Firebase authentication listener handles navigation.
            }}
          />
        ) : profileCheckError ? (
          <View style={styles.errorContainer}>
            <Text style={styles.errorTitle}>
              Unable to connect
            </Text>

            <Text style={styles.errorMessage}>
              {profileCheckError}
            </Text>

            <TouchableOpacity
              style={styles.retryButton}
              onPress={() => {
                setAuthLoading(true);
                setRetryCount(previous => previous + 1);
              }}
            >
              <Text style={styles.retryButtonText}>
                Try again
              </Text>
            </TouchableOpacity>
          </View>
        ) : currentScreen === 'profile' ? (
          <ProfileSetupScreen
            onProfileComplete={() => {
              setCurrentScreen('crews');
            }}
          />
        ) : currentScreen === 'create' ? (
          <CreateCrewScreen onBack={handleBackToCrews} />
        ) : currentScreen === 'join' ? (
          <JoinCrewScreen onBack={handleBackToCrews} />
        ) : currentScreen === 'liveMap' && selectedCrewId ? (
          <LiveCrewMapScreen
            crewId={selectedCrewId}
            onBack={handleBackToCrewDetails}
          />
        ) : currentScreen === 'details' && selectedCrewId ? (
          <CrewDetailsScreen
            crewId={selectedCrewId}
            onBack={handleBackToCrews}
            onOpenLiveMap={handleOpenLiveMap}
          />
        ) : (
          <MyCrewsScreen
            onCreateCrew={handleCreateCrew}
            onJoinCrew={handleJoinCrew}
            onOpenCrew={handleOpenCrew}
          />
        )}
      </SafeAreaView>
    </SafeAreaProvider>
  );
}

// ----------------------------------
// STYLES
// ----------------------------------

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: COLORS.background,
  },

  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: COLORS.background,
  },

  loadingText: {
    color: COLORS.muted,
    marginTop: 16,
    fontSize: 14,
  },

  errorContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 28,
    backgroundColor: COLORS.background,
  },

  errorTitle: {
    color: COLORS.white,
    fontSize: 24,
    fontWeight: '800',
    marginBottom: 12,
  },

  errorMessage: {
    color: COLORS.muted,
    fontSize: 14,
    textAlign: 'center',
    lineHeight: 21,
    marginBottom: 28,
  },

  retryButton: {
    backgroundColor: COLORS.green,
    paddingHorizontal: 36,
    paddingVertical: 14,
    borderRadius: 12,
  },

  retryButtonText: {
    color: COLORS.background,
    fontSize: 15,
    fontWeight: '800',
  },
});
