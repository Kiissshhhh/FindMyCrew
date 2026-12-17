
import React, { useState } from 'react';

import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';

import { saveUserProfile } from '../services/api';

const COLORS = {
  background: '#08130F',
  surface: '#102019',
  green: '#A3F477',
  white: '#F3F7F3',
  muted: '#91A397',
  border: '#294333',
};

interface ProfileSetupScreenProps {
  onProfileComplete: () => void;
}

export default function ProfileSetupScreen({
  onProfileComplete,
}: ProfileSetupScreenProps) {
  const [fullName, setFullName] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSaveProfile = async () => {
    const trimmedName = fullName.trim();

    if (trimmedName.length < 2 || trimmedName.length > 50) {
      Alert.alert(
        'Invalid name',
        'Your name must contain between 2 and 50 characters.',
      );
      return;
    }

    try {
      setLoading(true);

      await saveUserProfile(trimmedName);

      onProfileComplete();
    } catch (error) {
      console.error('Profile save error:', error);

      Alert.alert(
        'Unable to save profile',
        error instanceof Error
          ? error.message
          : 'Something went wrong. Please try again.',
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <View style={styles.content}>
        <View style={styles.logoContainer}>
          <Text style={styles.logoText}>F</Text>
        </View>

        <Text style={styles.title}>Welcome to FindMyCrew</Text>

        <Text style={styles.subtitle}>
          What should your crew call you?
        </Text>

        <Text style={styles.label}>YOUR FULL NAME</Text>

        <TextInput
          style={styles.input}
          placeholder="Enter your full name"
          placeholderTextColor={COLORS.muted}
          value={fullName}
          onChangeText={setFullName}
          autoCapitalize="words"
          autoCorrect={false}
          maxLength={50}
          editable={!loading}
          returnKeyType="done"
          onSubmitEditing={handleSaveProfile}
        />

        <Text style={styles.helperText}>
          Your name will be visible to members of the crews you join.
        </Text>

        <TouchableOpacity
          style={[
            styles.button,
            loading && styles.buttonDisabled,
          ]}
          onPress={handleSaveProfile}
          disabled={loading}
          activeOpacity={0.8}
        >
          {loading ? (
            <ActivityIndicator color={COLORS.background} />
          ) : (
            <Text style={styles.buttonText}>Continue</Text>
          )}
        </TouchableOpacity>

        <Text style={styles.footer}>
          Your people. One map. Always connected.
        </Text>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  content: {
    flex: 1,
    justifyContent: 'center',
    paddingHorizontal: 28,
  },
  logoContainer: {
    width: 64,
    height: 64,
    borderRadius: 20,
    backgroundColor: COLORS.green,
    justifyContent: 'center',
    alignItems: 'center',
    alignSelf: 'center',
    marginBottom: 28,
  },
  logoText: {
    fontSize: 36,
    fontWeight: '900',
    color: COLORS.background,
  },
  title: {
    fontSize: 27,
    fontWeight: '800',
    color: COLORS.white,
    textAlign: 'center',
    marginBottom: 10,
  },
  subtitle: {
    fontSize: 16,
    color: COLORS.muted,
    textAlign: 'center',
    marginBottom: 42,
  },
  label: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.green,
    letterSpacing: 1.2,
    marginBottom: 10,
  },
  input: {
    height: 56,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 12,
    paddingHorizontal: 16,
    fontSize: 16,
    color: COLORS.white,
  },
  helperText: {
    color: COLORS.muted,
    fontSize: 12,
    lineHeight: 18,
    marginTop: 10,
    marginBottom: 28,
  },
  button: {
    height: 54,
    backgroundColor: COLORS.green,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
  },
  buttonDisabled: {
    opacity: 0.6,
  },
  buttonText: {
    color: COLORS.background,
    fontSize: 16,
    fontWeight: '800',
  },
  footer: {
    color: COLORS.muted,
    fontSize: 12,
    textAlign: 'center',
    marginTop: 36,
  },
});
