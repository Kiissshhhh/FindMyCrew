
import React, { useCallback, useEffect, useState } from 'react';

import {
  ActivityIndicator,
  Alert,
  FlatList,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import { getAuth } from '@react-native-firebase/auth';

import { Crew, fetchMyCrews } from '../services/api';

interface Props {
  onCreateCrew: () => void;
  onJoinCrew: () => void;
  onOpenCrew: (crew: Crew) => void;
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

export default function MyCrewsScreen({
  onCreateCrew,
  onJoinCrew,
  onOpenCrew,
}: Props) {
  const [crews, setCrews] = useState<Crew[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');

  const loadCrews = useCallback(async () => {
    try {
      setError('');

      const result = await fetchMyCrews();

      setCrews(result.crews || []);
    } catch (err) {
      const message =
        err instanceof Error
          ? err.message
          : 'Unable to load your crews.';

      setError(message);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadCrews();
  }, [loadCrews]);

  const handleRefresh = () => {
    setRefreshing(true);
    loadCrews();
  };

  const currentUserId = getAuth().currentUser?.uid;

  const renderCrew = ({ item }: { item: Crew }) => {
    const currentMember = item.members.find(
      member => member.userId === currentUserId,
    );

    const role = currentMember?.role || 'member';

    return (
      <Pressable
        style={({ pressed }) => [
          styles.crewCard,
          pressed && styles.pressed,
        ]}
        onPress={() => onOpenCrew(item)}
      >
        <View style={styles.crewTopRow}>
          <View style={styles.crewIcon}>
            <Text style={styles.crewIconText}>
              {item.name.charAt(0).toUpperCase()}
            </Text>
          </View>

          <View style={styles.roleBadge}>
            <Text style={styles.roleText}>
              {role.toUpperCase()}
            </Text>
          </View>
        </View>

        <Text style={styles.crewName}>{item.name}</Text>

        <View style={styles.crewBottomRow}>
          <Text style={styles.memberCount}>
            {item.members.length}{' '}
            {item.members.length === 1 ? 'member' : 'members'}
          </Text>

          <Text style={styles.openText}>Open crew →</Text>
        </View>
      </Pressable>
    );
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <View>
          <Text style={styles.brandName}>FindMyCrew</Text>
          <Text style={styles.subtitle}>YOUR PEOPLE. ONE MAP.</Text>
        </View>

        <View style={styles.statusBadge}>
          <View style={styles.statusDot} />
          <Text style={styles.statusText}>CONNECTED</Text>
        </View>
      </View>

      <View style={styles.headingSection}>
        <Text style={styles.eyebrow}>YOUR CIRCLES</Text>
        <Text style={styles.heading}>My Crews</Text>
        <Text style={styles.description}>
          All your people, together in one place.
        </Text>
      </View>

      <View style={styles.actions}>
        <Pressable
          style={({ pressed }) => [
            styles.primaryButton,
            pressed && styles.pressed,
          ]}
          onPress={onCreateCrew}
        >
          <Text style={styles.primaryButtonText}>+ Create a Crew</Text>
        </Pressable>

        <Pressable
          style={({ pressed }) => [
            styles.secondaryButton,
            pressed && styles.pressed,
          ]}
          onPress={onJoinCrew}
        >
          <Text style={styles.secondaryButtonText}>Join a Crew +</Text>
        </Pressable>
      </View>

      <View style={styles.sectionHeader}>
        <Text style={styles.sectionTitle}>YOUR CREWS</Text>
        <Text style={styles.crewTotal}>{crews.length} TOTAL</Text>
      </View>

      {loading ? (
        <View style={styles.centerState}>
          <ActivityIndicator size="large" color={COLORS.green} />
          <Text style={styles.stateText}>Loading your crews...</Text>
        </View>
      ) : error ? (
        <View style={styles.centerState}>
          <Text style={styles.errorText}>{error}</Text>

          <Pressable style={styles.retryButton} onPress={loadCrews}>
            <Text style={styles.retryText}>Try again</Text>
          </Pressable>
        </View>
      ) : (
        <FlatList
          data={crews}
          keyExtractor={item => item._id}
          renderItem={renderCrew}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={
            crews.length === 0
              ? styles.emptyList
              : styles.listContent
          }
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={handleRefresh}
              tintColor={COLORS.green}
              colors={[COLORS.green]}
            />
          }
          ListEmptyComponent={
            <View style={styles.emptyState}>
              <Text style={styles.emptyIcon}>◎</Text>
              <Text style={styles.emptyTitle}>No crews yet</Text>
              <Text style={styles.emptyDescription}>
                Create your first crew or join your friends
                using an invite code.
              </Text>
            </View>
          }
        />
      )}

      <View style={styles.footer}>
        <Text style={styles.footerText}>
          YOUR LOCATION. YOUR CHOICE.
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
    paddingHorizontal: 24,
    paddingTop: 20,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  brandName: {
    color: COLORS.white,
    fontSize: 19,
    fontWeight: '800',
  },
  subtitle: {
    color: COLORS.green,
    fontSize: 8,
    fontWeight: '700',
    letterSpacing: 1.5,
    marginTop: 4,
  },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: COLORS.surface,
    paddingHorizontal: 9,
    paddingVertical: 7,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  statusDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: COLORS.green,
  },
  statusText: {
    color: COLORS.green,
    fontSize: 8,
    fontWeight: '700',
  },
  headingSection: {
    marginTop: 42,
  },
  eyebrow: {
    color: COLORS.green,
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 2,
  },
  heading: {
    color: COLORS.white,
    fontSize: 35,
    fontWeight: '800',
    marginTop: 9,
  },
  description: {
    color: COLORS.muted,
    fontSize: 13,
    marginTop: 8,
  },
  actions: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 27,
  },
  primaryButton: {
    flex: 1,
    height: 52,
    backgroundColor: COLORS.green,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryButtonText: {
    color: '#102014',
    fontSize: 13,
    fontWeight: '800',
  },
  secondaryButton: {
    flex: 1,
    height: 52,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  secondaryButtonText: {
    color: COLORS.white,
    fontSize: 13,
    fontWeight: '700',
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 35,
    marginBottom: 15,
  },
  sectionTitle: {
    color: COLORS.white,
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 1.5,
  },
  crewTotal: {
    color: COLORS.muted,
    fontSize: 9,
    fontWeight: '700',
    letterSpacing: 1,
  },
  listContent: {
    paddingBottom: 20,
    gap: 13,
  },
  crewCard: {
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 19,
    padding: 17,
  },
  crewTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  crewIcon: {
    width: 43,
    height: 43,
    borderRadius: 13,
    backgroundColor: COLORS.greenDark,
    alignItems: 'center',
    justifyContent: 'center',
  },
  crewIconText: {
    color: COLORS.green,
    fontSize: 19,
    fontWeight: '800',
  },
  roleBadge: {
    backgroundColor: COLORS.surfaceLight,
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  roleText: {
    color: COLORS.green,
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 0.8,
  },
  crewName: {
    color: COLORS.white,
    fontSize: 19,
    fontWeight: '800',
    marginTop: 15,
  },
  crewBottomRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 14,
  },
  memberCount: {
    color: COLORS.muted,
    fontSize: 12,
  },
  openText: {
    color: COLORS.green,
    fontSize: 11,
    fontWeight: '700',
  },
  pressed: {
    opacity: 0.75,
  },
  centerState: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingBottom: 70,
  },
  stateText: {
    color: COLORS.muted,
    marginTop: 13,
    fontSize: 13,
  },
  errorText: {
    color: '#FF8B8B',
    fontSize: 13,
    textAlign: 'center',
  },
  retryButton: {
    marginTop: 18,
    backgroundColor: COLORS.greenDark,
    paddingHorizontal: 20,
    paddingVertical: 11,
    borderRadius: 10,
  },
  retryText: {
    color: COLORS.green,
    fontWeight: '700',
  },
  emptyList: {
    flexGrow: 1,
  },
  emptyState: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 25,
    paddingBottom: 65,
  },
  emptyIcon: {
    color: COLORS.green,
    fontSize: 48,
  },
  emptyTitle: {
    color: COLORS.white,
    fontSize: 20,
    fontWeight: '800',
    marginTop: 12,
  },
  emptyDescription: {
    color: COLORS.muted,
    fontSize: 13,
    lineHeight: 21,
    textAlign: 'center',
    marginTop: 9,
  },
  footer: {
    paddingVertical: 15,
    alignItems: 'center',
  },
  footerText: {
    color: '#52675A',
    fontSize: 8,
    fontWeight: '700',
    letterSpacing: 1.5,
  },
});
