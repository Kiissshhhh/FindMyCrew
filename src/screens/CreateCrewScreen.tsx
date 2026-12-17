
import React, { useState } from 'react';
import { getAuth, getIdToken } from '@react-native-firebase/auth';

import {
  Alert,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

const COLORS = {
  background: '#08130F',
  surface: '#102019',
  surfaceLight: '#172B20',
  green: '#A3F477',
  greenDark: '#25432B',
  white: '#F3F7F3',
  muted: '#91A397',
  border: '#294333',
};

type CreateCrewScreenProps = {
  onBack: () => void;
};

interface CreateCrewResponse {
  success?: boolean;
  message?: string;
  crew?: {
    inviteCode?: string;
  };
  inviteCode?: string;
  data?: {
    crew?: {
      inviteCode?: string;
    };
  };
}

export default function CreateCrewScreen({
  onBack,
}: CreateCrewScreenProps) {
  const [crewName, setCrewName] = useState('');
  const [isCreating, setIsCreating] = useState(false);

  const handleCreate = async () => {
    const trimmedName = crewName.trim();

    if (!trimmedName) {
      Alert.alert(
        'Crew name required',
        'Please enter a name for your crew.',
      );
      return;
    }

    if (trimmedName.length < 3) {
      Alert.alert(
        'Name too short',
        'Your crew name must contain at least 3 characters.',
      );
      return;
    }

    if (trimmedName.length > 30) {
      Alert.alert(
        'Name too long',
        'Your crew name cannot exceed 30 characters.',
      );
      return;
    }

    if (isCreating) {
      return;
    }

    try {
      setIsCreating(true);

      const currentUser = getAuth().currentUser;

      if (!currentUser) {
        throw new Error('Please sign in again before creating a crew.');
      }

      const idToken = await getIdToken(currentUser);

      const response = await fetch('http://10.0.2.2:5000/api/crews', {
        method: 'POST',
        headers: {
          Accept: 'application/json',
          'Content-Type': 'application/json',
          Authorization: `Bearer ${idToken}`,
        },
        body: JSON.stringify({ name: trimmedName }),
      });

      const responseText = await response.text();
      console.log('CREATE CREW STATUS:', response.status);
      console.log('CREATE CREW RESPONSE:', responseText);
      let data: CreateCrewResponse;
      try {
        data = JSON.parse(responseText) as CreateCrewResponse;
      } catch {
        throw new Error(
          `Backend returned a non-JSON response: ${responseText.slice(0, 200)}`
        );
      }

      if (!response.ok || data.success === false) {
        throw new Error(data.message || 'Could not create your crew. Please try again.');
      }

      const inviteCode =
        data.crew?.inviteCode ??
        data.inviteCode ??
        data.data?.crew?.inviteCode;

      if (typeof inviteCode === 'string' && inviteCode.length > 0) {
        Alert.alert(
          'Crew created!',
          `“${trimmedName}” is ready. Share this invite code with your friends:\n\n${inviteCode}`,
          [{ text: 'Done' }],
        );
      } else {
        Alert.alert(
          'Crew created!',
          data.message || `Your crew “${trimmedName}” was created successfully.`,
        );
      }
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : 'Something went wrong while creating your crew.';

      Alert.alert('Could not create crew', message);
    } finally {
      setIsCreating(false);
    }
  };

  return (
    <KeyboardAvoidingView
      style={styles.screen}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <StatusBar barStyle="light-content" />

      <ScrollView
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={styles.scrollContent}
      >
        <View style={styles.container}>

          {/* HEADER */}

          <View style={styles.header}>
            <Pressable
              onPress={onBack}
              style={({ pressed }) => [
                styles.backButton,
                pressed && styles.pressed,
              ]}
              accessibilityRole="button"
              accessibilityLabel="Go back"
            >
              <Text style={styles.backArrow}>‹</Text>
            </Pressable>

            <Text style={styles.headerTitle}>
              Create a Crew
            </Text>

            <View style={styles.headerSpacer} />
          </View>

          {/* INTRODUCTION */}

          <View style={styles.intro}>
            <Text style={styles.eyebrow}>
              BRING YOUR PEOPLE TOGETHER
            </Text>

            <Text style={styles.heading}>
              Your crew,{'\n'}
              <Text style={styles.headingAccent}>
                your rules.
              </Text>
            </Text>

            <Text style={styles.description}>
              Create a shared space for your friends.
              Invite them in and stay connected wherever
              you go.
            </Text>
          </View>

          {/* CREW ICON */}

          <View style={styles.illustration}>
            <View style={styles.illustrationCircle}>
              <Text style={styles.groupIcon}>⌘</Text>
            </View>

            <View style={styles.illustrationText}>
              <Text style={styles.illustrationTitle}>
                One crew. One map.
              </Text>

              <Text style={styles.illustrationSubtitle}>
                Everyone stays connected.
              </Text>
            </View>
          </View>

          {/* FORM */}

          <View style={styles.form}>
            <Text style={styles.label}>
              CREW NAME
            </Text>

            <TextInput
              style={styles.input}
              value={crewName}
              onChangeText={setCrewName}
              placeholder="e.g. Weekend Wanderers"
              placeholderTextColor="#63776A"
              maxLength={30}
              autoCapitalize="words"
              autoCorrect={false}
              returnKeyType="done"
              accessibilityLabel="Crew name"
            />

            <View style={styles.inputFooter}>
              <Text style={styles.helperText}>
                Give your crew a name everyone will recognize.
              </Text>

              <Text style={styles.characterCount}>
                {crewName.length}/30
              </Text>
            </View>
          </View>

          {/* PREVIEW */}

          <View style={styles.previewCard}>
            <Text style={styles.previewEyebrow}>
              CREW PREVIEW
            </Text>

            <View style={styles.previewContent}>
              <View style={styles.previewIcon}>
                <Text style={styles.previewIconText}>
                  {crewName.trim()
                    ? crewName.trim().charAt(0).toUpperCase()
                    : 'C'}
                </Text>
              </View>

              <View style={styles.previewDetails}>
                <Text style={styles.previewName}>
                  {crewName.trim() || 'Your crew name'}
                </Text>

                <Text style={styles.previewMembers}>
                  Just you for now · Invite friends next
                </Text>
              </View>

              <View style={styles.privateBadge}>
                <Text style={styles.privateBadgeText}>
                  PRIVATE
                </Text>
              </View>
            </View>
          </View>

          {/* PRIVACY NOTE */}

          <View style={styles.privacyCard}>
            <Text style={styles.privacyIcon}>◈</Text>

            <View style={styles.privacyContent}>
              <Text style={styles.privacyTitle}>
                Your crew stays private.
              </Text>

              <Text style={styles.privacyDescription}>
                Only people you invite can join your crew
                and access its shared location information.
              </Text>
            </View>
          </View>

          {/* CREATE BUTTON */}

          <Pressable
            onPress={handleCreate}
            disabled={isCreating}
            style={({ pressed }) => [
              styles.createButton,
              (pressed || isCreating) && styles.pressed,
            ]}
            accessibilityRole="button"
          >
            <Text style={styles.createButtonText}>
              {isCreating ? 'Creating...' : 'Create Crew'}
            </Text>

            <Text style={styles.createArrow}>
              →
            </Text>
          </Pressable>

          <Text style={styles.footer}>
            YOU CAN INVITE FRIENDS AFTER CREATING YOUR CREW.
          </Text>

        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: COLORS.background,
  },

  scrollContent: {
    flexGrow: 1,
  },

  container: {
    flex: 1,
    paddingHorizontal: 24,
    paddingTop: 16,
    paddingBottom: 30,
  },

  // HEADER

  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },

  backButton: {
    width: 42,
    height: 42,
    borderRadius: 14,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: 'center',
    justifyContent: 'center',
  },

  backArrow: {
    color: COLORS.white,
    fontSize: 32,
    lineHeight: 35,
    marginTop: -4,
  },

  headerTitle: {
    color: COLORS.white,
    fontSize: 16,
    fontWeight: '700',
  },

  headerSpacer: {
    width: 42,
  },

  // INTRO

  intro: {
    marginTop: 38,
  },

  eyebrow: {
    color: COLORS.green,
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 1.8,
    marginBottom: 14,
  },

  heading: {
    color: COLORS.white,
    fontSize: 39,
    lineHeight: 46,
    fontWeight: '800',
    letterSpacing: -1.5,
  },

  headingAccent: {
    color: COLORS.green,
  },

  description: {
    color: COLORS.muted,
    fontSize: 13,
    lineHeight: 22,
    marginTop: 13,
    maxWidth: 310,
  },

  // ILLUSTRATION

  illustration: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.surface,
    borderRadius: 19,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 17,
    marginTop: 27,
  },

  illustrationCircle: {
    width: 52,
    height: 52,
    borderRadius: 17,
    backgroundColor: COLORS.greenDark,
    alignItems: 'center',
    justifyContent: 'center',
  },

  groupIcon: {
    color: COLORS.green,
    fontSize: 29,
    fontWeight: '700',
  },

  illustrationText: {
    marginLeft: 14,
    flex: 1,
  },

  illustrationTitle: {
    color: COLORS.white,
    fontSize: 14,
    fontWeight: '700',
  },

  illustrationSubtitle: {
    color: COLORS.muted,
    fontSize: 11,
    marginTop: 5,
  },

  // FORM

  form: {
    marginTop: 30,
  },

  label: {
    color: COLORS.green,
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 1.2,
    marginBottom: 11,
  },

  input: {
    height: 57,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 14,
    paddingHorizontal: 16,
    color: COLORS.white,
    fontSize: 14,
  },

  inputFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 9,
    gap: 8,
  },

  helperText: {
    color: COLORS.muted,
    fontSize: 10,
    flex: 1,
  },

  characterCount: {
    color: COLORS.muted,
    fontSize: 10,
  },

  // PREVIEW

  previewCard: {
    backgroundColor: COLORS.surface,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 16,
    marginTop: 25,
  },

  previewEyebrow: {
    color: COLORS.muted,
    fontSize: 9,
    fontWeight: '700',
    letterSpacing: 1.1,
    marginBottom: 15,
  },

  previewContent: {
    flexDirection: 'row',
    alignItems: 'center',
  },

  previewIcon: {
    width: 43,
    height: 43,
    borderRadius: 14,
    backgroundColor: COLORS.greenDark,
    alignItems: 'center',
    justifyContent: 'center',
  },

  previewIconText: {
    color: COLORS.green,
    fontSize: 19,
    fontWeight: '800',
  },

  previewDetails: {
    flex: 1,
    marginLeft: 12,
  },

  previewName: {
    color: COLORS.white,
    fontSize: 13,
    fontWeight: '700',
  },

  previewMembers: {
    color: COLORS.muted,
    fontSize: 9,
    marginTop: 5,
  },

  privateBadge: {
    backgroundColor: COLORS.greenDark,
    borderRadius: 7,
    paddingHorizontal: 8,
    paddingVertical: 6,
  },

  privateBadgeText: {
    color: COLORS.green,
    fontSize: 8,
    fontWeight: '800',
    letterSpacing: 0.6,
  },

  // PRIVACY

  privacyCard: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    backgroundColor: '#11251A',
    borderRadius: 15,
    padding: 15,
    marginTop: 18,
    gap: 12,
  },

  privacyIcon: {
    color: COLORS.green,
    fontSize: 20,
  },

  privacyContent: {
    flex: 1,
  },

  privacyTitle: {
    color: COLORS.white,
    fontSize: 12,
    fontWeight: '700',
  },

  privacyDescription: {
    color: COLORS.muted,
    fontSize: 10,
    lineHeight: 17,
    marginTop: 5,
  },

  // BUTTON

  createButton: {
    height: 57,
    backgroundColor: COLORS.green,
    borderRadius: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 28,
  },

  createButtonText: {
    color: '#102014',
    fontSize: 15,
    fontWeight: '800',
  },

  createArrow: {
    position: 'absolute',
    right: 20,
    color: '#102014',
    fontSize: 21,
    fontWeight: '700',
  },

  pressed: {
    opacity: 0.75,
    transform: [{ scale: 0.98 }],
  },

  // FOOTER

  footer: {
    color: '#52675A',
    fontSize: 8,
    fontWeight: '700',
    letterSpacing: 0.9,
    textAlign: 'center',
    marginTop: 20,
    lineHeight: 15,
  },
});
