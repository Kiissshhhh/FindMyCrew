import React, { useState } from 'react';
import { joinCrewAPI } from '../services/api';

import {
  Alert,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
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

type JoinCrewScreenProps = {
  onBack: () => void;
};

export default function JoinCrewScreen({
  onBack,
}: JoinCrewScreenProps) {
  const [inviteCode, setInviteCode] = useState('');
  const [loading, setLoading] = useState(false);

  const handleJoin = async () => {
  const code = inviteCode.trim().toUpperCase();

  if (!code) {
    Alert.alert(
      'Invite code required',
      'Please enter the invitation code shared with you.'
    );
    return;
  }

  if (loading) {
    return;
  }

  try {
    setLoading(true);

    const response = await joinCrewAPI(code);

    if (response.success) {
      Alert.alert(
        'Welcome to the crew!',
        `You have successfully joined "${response.crew?.name}".`,
        [
          {
            text: 'Done',
            onPress: onBack,
          },
        ]
      );
    }
  } catch (error) {
    const message =
      error instanceof Error
        ? error.message
        : 'Something went wrong. Please try again.';

    Alert.alert('Could not join crew', message);
  } finally {
    setLoading(false);
  }
};

  return (
    <KeyboardAvoidingView
      style={styles.screen}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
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
              Join a Crew
            </Text>

            <View style={styles.headerSpacer} />
          </View>

          {/* INTRODUCTION */}

          <View style={styles.intro}>
            <Text style={styles.eyebrow}>
              YOUR PEOPLE ARE WAITING
            </Text>

            <Text style={styles.heading}>
              One invite,{'\n'}
              <Text style={styles.headingAccent}>
                one crew.
              </Text>
            </Text>

            <Text style={styles.description}>
              Enter the invitation code shared by your
              friend to join their crew and connect on
              one map.
            </Text>
          </View>

          {/* INVITE ILLUSTRATION */}

          <View style={styles.illustration}>
            <View style={styles.illustrationCircle}>
              <Text style={styles.groupIcon}>⌘</Text>
            </View>

            <View style={styles.illustrationText}>
              <Text style={styles.illustrationTitle}>
                Better together.
              </Text>

              <Text style={styles.illustrationSubtitle}>
                Your crew is just one invite away.
              </Text>
            </View>
          </View>

          {/* INVITE CODE FORM */}

          <View style={styles.form}>
            <Text style={styles.label}>
              INVITATION CODE
            </Text>

            <TextInput
              editable={!loading}
              style={styles.input}
              value={inviteCode}
              onChangeText={setInviteCode}
              placeholder="Enter your invite code"
              placeholderTextColor="#63776A"
              autoCapitalize="characters"
              autoCorrect={false}
              maxLength={20}
              returnKeyType="done"
              onSubmitEditing={handleJoin}
              accessibilityLabel="Invitation code"
            />

            <Text style={styles.helperText}>
              Ask a crew member to share their invitation code.
            </Text>
          </View>

          {/* INVITE PREVIEW */}

          <View style={styles.previewCard}>
            <Text style={styles.previewEyebrow}>
              JOINING A PRIVATE CREW
            </Text>

            <View style={styles.previewContent}>
              <View style={styles.previewIcon}>
                <Text style={styles.previewIconText}>
                  ↗
                </Text>
              </View>

              <View style={styles.previewDetails}>
                <Text style={styles.previewTitle}>
                  Invitation access
                </Text>

                <Text style={styles.previewDescription}>
                  Your code will be checked before you join.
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
                Your privacy comes first.
              </Text>

              <Text style={styles.privacyDescription}>
                Only people with a valid invitation can
                join. Your location is shared only when
                you choose to share it.
              </Text>
            </View>
          </View>

          {/* JOIN BUTTON */}

          <Pressable
  onPress={handleJoin}
  disabled={loading}
  style={({ pressed }) => [
    styles.joinButton,
    pressed && styles.pressed,
    loading && { opacity: 0.7 },
  ]}
  accessibilityRole="button"
  accessibilityLabel="Join Crew"
>
  {loading ? (
    <ActivityIndicator color="#102014" />
  ) : (
    <>
      <Text style={styles.joinButtonText}>
        Join Crew
      </Text>

      <Text style={styles.joinArrow}>
        →
      </Text>
    </>
  )}
</Pressable>

          <Text style={styles.footer}>
            NO PUBLIC CREWS. ONLY YOUR PEOPLE.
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

  // INTRODUCTION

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
    fontSize: 13,
    fontWeight: '800',
  },

  illustrationSubtitle: {
    color: COLORS.muted,
    fontSize: 10,
    marginTop: 5,
  },

  // FORM

  form: {
    marginTop: 29,
  },

  label: {
    color: COLORS.green,
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 1.5,
    marginBottom: 12,
  },

  input: {
    height: 57,
    backgroundColor: COLORS.surface,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingHorizontal: 15,
    color: COLORS.white,
    fontSize: 14,
    fontWeight: '600',
    letterSpacing: 1,
  },

  helperText: {
    color: COLORS.muted,
    fontSize: 10,
    lineHeight: 16,
    marginTop: 9,
  },

  // PREVIEW

  previewCard: {
    backgroundColor: COLORS.surface,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 15,
    marginTop: 25,
  },

  previewEyebrow: {
    color: COLORS.muted,
    fontSize: 8,
    fontWeight: '800',
    letterSpacing: 1.3,
    marginBottom: 13,
  },

  previewContent: {
    flexDirection: 'row',
    alignItems: 'center',
  },

  previewIcon: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: COLORS.greenDark,
    alignItems: 'center',
    justifyContent: 'center',
  },

  previewIconText: {
    color: COLORS.green,
    fontSize: 21,
    fontWeight: '800',
  },

  previewDetails: {
    flex: 1,
    marginLeft: 11,
  },

  previewTitle: {
    color: COLORS.white,
    fontSize: 11,
    fontWeight: '700',
  },

  previewDescription: {
    color: COLORS.muted,
    fontSize: 9,
    marginTop: 5,
  },

  privateBadge: {
    backgroundColor: COLORS.greenDark,
    paddingHorizontal: 8,
    paddingVertical: 6,
    borderRadius: 7,
  },

  privateBadgeText: {
    color: COLORS.green,
    fontSize: 8,
    fontWeight: '800',
  },

  // PRIVACY

  privacyCard: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    backgroundColor: COLORS.surfaceLight,
    borderRadius: 15,
    padding: 15,
    marginTop: 15,
  },

  privacyIcon: {
    color: COLORS.green,
    fontSize: 18,
    marginRight: 11,
  },

  privacyContent: {
    flex: 1,
  },

  privacyTitle: {
    color: COLORS.white,
    fontSize: 11,
    fontWeight: '800',
  },

  privacyDescription: {
    color: COLORS.muted,
    fontSize: 10,
    lineHeight: 16,
    marginTop: 5,
  },

  // JOIN BUTTON

  joinButton: {
    height: 57,
    backgroundColor: COLORS.green,
    borderRadius: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
    marginTop: 25,
  },

  joinButtonText: {
    color: '#102014',
    fontSize: 15,
    fontWeight: '800',
  },

  joinArrow: {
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
    color: '#52665A',
    fontSize: 8,
    fontWeight: '700',
    letterSpacing: 1.3,
    textAlign: 'center',
    marginTop: 25,
  },
});