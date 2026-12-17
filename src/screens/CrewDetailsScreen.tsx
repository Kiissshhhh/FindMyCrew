import React, { useCallback, useEffect, useState } from 'react';
import Clipboard from '@react-native-clipboard/clipboard';
import { connectSocket } from '../services/socketService';

import {
  ActivityIndicator,
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import { getAuth } from '@react-native-firebase/auth';

import { Crew, fetchCrewById } from '../services/api';

interface Props {
  crewId: string;
  onBack: () => void;
  onOpenLiveMap: () => void;
}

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

export default function CrewDetailsScreen({
  crewId,
  onBack,
  onOpenLiveMap,
}: Props) {
  const [crew, setCrew] = useState<Crew | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');

  const loadCrew = useCallback(async () => {
    try {
      setError('');

      const result = await fetchCrewById(crewId);

      setCrew(result.crew);

      // Connect to Socket.IO and request access to this crew room.
      try {
        const socket = await connectSocket();

        socket.emit(
          'joinCrewRoom',
          { crewId },
          (response: { success: boolean; message: string }) => {
            if (response.success) {
              console.log('Successfully joined crew room:', crewId);
            } else {
              console.log('Unable to join crew room:', response.message);
            }
          },
        );
      } catch (socketError) {
        console.log('Crew room connection failed:', socketError);
      }
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Unable to load crew details.',
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [crewId]);

  useEffect(() => {
    loadCrew();
  }, [loadCrew]);

  const currentUserId = getAuth().currentUser?.uid;

  const copyInviteCode = () => {
    if (!crew) {
      return;
    }

    Clipboard.setString(crew.inviteCode);

    Alert.alert(
      'Copied!',
      `Invite code ${crew.inviteCode} has been copied to your clipboard.`,
      [{ text: 'Done' }],
    );
  };

  if (loading) {
    return (
      <View style={styles.centerState}>
        <ActivityIndicator size="large" color={COLORS.green} />
        <Text style={styles.stateText}>Loading crew details...</Text>
      </View>
    );
  }

  if (error || !crew) {
    return (
      <View style={styles.centerState}>
        <Text style={styles.errorText}>{error || 'Crew not found.'}</Text>

        <Pressable style={styles.retryButton} onPress={loadCrew}>
          <Text style={styles.retryText}>Try again</Text>
        </Pressable>

        <Pressable onPress={onBack} style={styles.backButton}>
          <Text style={styles.backText}>Go back</Text>
        </Pressable>
      </View>
    );
  }

  const currentMember = crew.members.find(
    member => member.userId === currentUserId,
  );

  return (
    <View style={styles.container}>
      {/* HEADER */}
      <View style={styles.header}>
        <Pressable onPress={onBack} style={styles.backButton}>
          <Text style={styles.backText}>← Back</Text>
        </Pressable>

        <Text style={styles.headerTitle}>CREW DETAILS</Text>

        <View style={{ width: 55 }} />
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        {/* CREW OVERVIEW */}
        <View style={styles.hero}>
          <View style={styles.crewIcon}>
            <Text style={styles.crewIconText}>
              {crew.name.charAt(0).toUpperCase()}
            </Text>
          </View>

          <Text style={styles.crewName}>{crew.name}</Text>

          <Text style={styles.crewDescription}>
            Your people. One map. Always connected.
          </Text>

          <View style={styles.roleBadge}>
            <Text style={styles.roleText}>
              YOUR ROLE: {currentMember?.role.toUpperCase() || 'MEMBER'}
            </Text>
          </View>
        </View>

                {/* OPEN LIVE MAP */}
        <Pressable
          style={styles.liveMapButton}
          onPress={onOpenLiveMap}
        >
          <Text style={styles.liveMapButtonText}>
            ⌖  Open Live Crew Map
          </Text>
        </Pressable>

        {/* INVITE CODE */}
        <View style={styles.inviteCard}>
          <View style={styles.inviteHeader}>
            <Text style={styles.cardEyebrow}>INVITE YOUR PEOPLE</Text>
            <Text style={styles.lockIcon}>◈</Text>
          </View>

          <Text style={styles.inviteDescription}>
            Share this code with friends so they can join your crew.
          </Text>

          <View style={styles.inviteCodeContainer}>
            <Text style={styles.inviteCode}>{crew.inviteCode}</Text>

            <Pressable style={styles.copyButton} onPress={copyInviteCode}>
              <Text style={styles.copyButtonText}>Copy code</Text>
            </Pressable>
          </View>
        </View>

        {/* MEMBER SUMMARY */}
        <View style={styles.memberHeader}>
          <View>
            <Text style={styles.sectionTitle}>CREW MEMBERS</Text>
            <Text style={styles.memberSubtitle}>Your people in this crew</Text>
          </View>

          <View style={styles.memberCountBadge}>
            <Text style={styles.memberCountText}>{crew.members.length}</Text>
          </View>
        </View>

        {/* MEMBERS LIST */}
        {crew.members.map(member => {
          const isCurrentUser = member.userId === currentUserId;

          const displayName = member.fullName || 'Unknown member';

          const initials = displayName
            .split(' ')
            .filter(Boolean)
            .slice(0, 2)
            .map(part => part.charAt(0).toUpperCase())
            .join('');

          return (
            <View key={member.userId} style={styles.memberCard}>
              <View style={styles.memberAvatar}>
                <Text style={styles.memberAvatarText}>{initials || '?'}</Text>
              </View>

              <View style={styles.memberInfo}>
                <Text style={styles.memberName}>
                  {displayName}
                  {isCurrentUser ? ' (You)' : ''}
                </Text>

                <Text style={styles.memberJoined}>
                  {isCurrentUser ? 'Your account' : 'FindMyCrew member'}
                </Text>
              </View>

              <View
                style={[
                  styles.memberRoleBadge,
                  member.role === 'admin' && styles.adminBadge,
                ]}
              >
                <Text
                  style={[
                    styles.memberRoleText,
                    member.role === 'admin' && styles.adminText,
                  ]}
                >
                  {member.role.toUpperCase()}
                </Text>
              </View>
            </View>
          );
        })}

        {/* REFRESH */}
        <Pressable
          style={styles.refreshButton}
          onPress={() => {
            setRefreshing(true);
            loadCrew();
          }}
        >
          {refreshing ? (
            <ActivityIndicator color={COLORS.green} />
          ) : (
            <Text style={styles.refreshText}>↻ Refresh crew details</Text>
          )}
        </Pressable>

        <Text style={styles.privacyText}>
          Your crew is private. Only its members can see these details.
        </Text>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
    paddingHorizontal: 22,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 15,
  },
  backButton: {
    paddingVertical: 8,
  },
  backText: {
    color: COLORS.green,
    fontSize: 13,
    fontWeight: '700',
  },
  headerTitle: {
    color: COLORS.muted,
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 1.5,
  },
  scrollContent: {
    paddingBottom: 30,
  },
  hero: {
    alignItems: 'center',
    paddingTop: 25,
    paddingBottom: 27,
  },
  crewIcon: {
    width: 65,
    height: 65,
    borderRadius: 20,
    backgroundColor: COLORS.greenDark,
    alignItems: 'center',
    justifyContent: 'center',
  },
  crewIconText: {
    color: COLORS.green,
    fontSize: 29,
    fontWeight: '800',
  },
  crewName: {
    color: COLORS.white,
    fontSize: 27,
    fontWeight: '800',
    marginTop: 17,
  },
  crewDescription: {
    color: COLORS.muted,
    fontSize: 12,
    marginTop: 7,
  },
  roleBadge: {
    backgroundColor: COLORS.surfaceLight,
    paddingHorizontal: 13,
    paddingVertical: 8,
    borderRadius: 9,
    marginTop: 16,
  },
  roleText: {
    color: COLORS.green,
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 0.8,
  },
    liveMapButton: {
    backgroundColor: COLORS.green,
    borderRadius: 14,
    paddingVertical: 16,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 5,
    marginBottom: 12,
  },
  liveMapButtonText: {
    color: '#102014',
    fontSize: 13,
    fontWeight: '800',
  },
  inviteCard: {
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 18,
    padding: 17,
    marginTop: 10,
  },
  inviteHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  cardEyebrow: {
    color: COLORS.green,
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 1.3,
  },
  lockIcon: {
    color: COLORS.green,
    fontSize: 17,
  },
  inviteDescription: {
    color: COLORS.muted,
    fontSize: 12,
    lineHeight: 19,
    marginTop: 10,
  },
  inviteCodeContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: COLORS.background,
    borderRadius: 12,
    padding: 12,
    marginTop: 15,
  },
  inviteCode: {
    color: COLORS.white,
    fontSize: 20,
    fontWeight: '800',
    letterSpacing: 3,
  },
  copyButton: {
    backgroundColor: COLORS.green,
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 9,
  },
  copyButtonText: {
    color: '#102014',
    fontSize: 10,
    fontWeight: '800',
  },
  memberHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 30,
    marginBottom: 15,
  },
  sectionTitle: {
    color: COLORS.white,
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 1.5,
  },
  memberSubtitle: {
    color: COLORS.muted,
    fontSize: 11,
    marginTop: 5,
  },
  memberCountBadge: {
    width: 32,
    height: 32,
    borderRadius: 10,
    backgroundColor: COLORS.greenDark,
    alignItems: 'center',
    justifyContent: 'center',
  },
  memberCountText: {
    color: COLORS.green,
    fontSize: 13,
    fontWeight: '800',
  },
  memberCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 14,
    padding: 13,
    marginBottom: 10,
  },
  memberAvatar: {
    width: 41,
    height: 41,
    borderRadius: 13,
    backgroundColor: COLORS.surfaceLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  memberAvatarText: {
    color: COLORS.green,
    fontSize: 13,
    fontWeight: '800',
  },
  memberInfo: {
    flex: 1,
    marginLeft: 12,
  },
  memberName: {
    color: COLORS.white,
    fontSize: 13,
    fontWeight: '700',
  },
  memberJoined: {
    color: COLORS.muted,
    fontSize: 10,
    marginTop: 4,
  },
  memberRoleBadge: {
    backgroundColor: COLORS.surfaceLight,
    paddingHorizontal: 9,
    paddingVertical: 6,
    borderRadius: 7,
  },
  adminBadge: {
    backgroundColor: COLORS.greenDark,
  },
  memberRoleText: {
    color: COLORS.muted,
    fontSize: 8,
    fontWeight: '800',
  },
  adminText: {
    color: COLORS.green,
  },
  refreshButton: {
    alignItems: 'center',
    paddingVertical: 17,
    marginTop: 8,
  },
  refreshText: {
    color: COLORS.green,
    fontSize: 12,
    fontWeight: '700',
  },
  privacyText: {
    color: COLORS.muted,
    fontSize: 10,
    textAlign: 'center',
    lineHeight: 17,
    marginTop: 5,
  },
  centerState: {
    flex: 1,
    backgroundColor: COLORS.background,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 25,
  },
  stateText: {
    color: COLORS.muted,
    marginTop: 12,
  },
  errorText: {
    color: '#FF8B8B',
    textAlign: 'center',
  },
  retryButton: {
    backgroundColor: COLORS.greenDark,
    padding: 12,
    borderRadius: 9,
    marginTop: 15,
  },
  retryText: {
    color: COLORS.green,
    fontWeight: '700',
  },
});
