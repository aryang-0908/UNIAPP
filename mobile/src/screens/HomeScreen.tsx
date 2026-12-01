import React, { useEffect, useState } from 'react';
import {
  Modal,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import {
  Bell,
  Calendar,
  Clock,
  Search,
  MessageCircle,
  ArrowRight,
  Radio,
  Sparkles,
  X,
} from 'lucide-react-native';
import { apiRequest, UserProfile } from '../api/client';
import {
  AnimatedEntrance,
  Floating3DCard,
  ScalePulse,
  TextStagger,
} from '../components/MotionPrimitives';
import { colors, fonts, radii, shadows } from '../theme/tokens';

export interface HomeDashboardData {
  nextClass: {
    slot: string;
    course: string;
    timeLabel: string;
    venue: string;
    secondsRemaining: number;
    friendsInClass: number;
  };
  counts: {
    events: number;
    lostFound: number;
    messages: number;
    freeSlots: number;
  };
  featuredHackathon: {
    id: number;
    title: string;
    venue: string;
    clubName: string;
    goingCount: number;
    startAt: string;
  } | null;
  commonFreeSlot: {
    label: string;
    members: string[];
  } | null;
  announcements: Array<{
    id: number;
    club_name: string;
    message: string;
    severity: string;
  }>;
}

function formatCountdown(totalSec: number) {
  const s = Math.max(0, totalSec);
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  return [h, m, sec].map((n) => String(n).padStart(2, '0')).join(':');
}

export function HomeScreen({
  user,
  onNavigate,
}: {
  user: UserProfile;
  onNavigate: (dest: { tab: 'community' | 'confess' | 'services' | 'profile'; sub?: string }) => void;
}) {
  const [data, setData] = useState<HomeDashboardData | null>(null);
  const [secondsLeft, setSecondsLeft] = useState(5076);
  const [refreshing, setRefreshing] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [customizeOpen, setCustomizeOpen] = useState(false);
  const [visibleTiles, setVisibleTiles] = useState({
    events: true,
    freeSlots: true,
    lostFound: true,
    messages: true,
  });

  const loadDashboard = async () => {
    try {
      const res = await apiRequest<HomeDashboardData>('/dashboard');
      setData(res);
      setSecondsLeft(res.nextClass.secondsRemaining);
    } catch {
      // ignore transient offline error
    }
  };

  useEffect(() => {
    loadDashboard();
  }, [user.id]);

  useEffect(() => {
    const timer = setInterval(() => {
      setSecondsLeft((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  const firstName = user.name.split(' ')[0];

  const tiles = [
    {
      key: 'events' as const,
      title: 'Events',
      subtitle: `${data?.counts.events ?? 12} this week`,
      bg: colors.accentVioletSoft,
      fg: colors.accentViolet,
      Icon: Calendar,
      onPress: () => onNavigate({ tab: 'community', sub: 'events' }),
    },
    {
      key: 'freeSlots' as const,
      title: 'Free slots',
      subtitle: `${data?.counts.freeSlots ?? 6} matches`,
      bg: colors.accentMintSoft,
      fg: colors.accentMint,
      Icon: Clock,
      onPress: () => onNavigate({ tab: 'community', sub: 'ffcs' }),
    },
    {
      key: 'lostFound' as const,
      title: 'Lost & found',
      subtitle: `${data?.counts.lostFound ?? 3} near you`,
      bg: colors.accentPeachSoft,
      fg: colors.accentPeach,
      Icon: Search,
      onPress: () => onNavigate({ tab: 'services', sub: 'lost' }),
    },
    {
      key: 'messages' as const,
      title: 'Messages',
      subtitle: `${data?.counts.messages ?? 6} unread`,
      bg: colors.accentBlueSoft,
      fg: colors.accentBlue,
      Icon: MessageCircle,
      onPress: () => onNavigate({ tab: 'services', sub: 'chat' }),
    },
  ].filter((t) => visibleTiles[t.key]);

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={async () => {
            setRefreshing(true);
            await loadDashboard();
            setRefreshing(false);
          }}
        />
      }
    >
      {/* Header matching Figma 5:51 */}
      <View style={styles.header}>
        <View style={{ flex: 1 }}>
          <Text style={styles.dateOverline}>TUESDAY, 22 APRIL</Text>
          <TextStagger
            text={`Good morning, ${firstName}`}
            style={styles.greeting}
            staggerMs={125}
            durationMs={260}
            distance={12}
          />
        </View>
        <Pressable onPress={() => setNotifOpen(true)} style={[styles.bellBtn, shadows.card]}>
          <Bell size={19} color={colors.textPrimary} />
          {(data?.announcements?.length ?? 0) > 0 && <View style={styles.bellDot} />}
        </Pressable>
      </View>

      {/* Deep Navy 3D Hero Card matching Figma NextClassHeroCard 5:61 */}
      <Floating3DCard mode="settle">
        <View style={[styles.heroCard, shadows.hero]}>
          <View style={styles.heroTop}>
            <Text style={styles.heroOverline}>YOUR NEXT CLASS</Text>
            <ScalePulse minScale={1} maxScale={1.05}>
              <View style={styles.countdownPill}>
                <Text style={styles.countdownText}>{formatCountdown(secondsLeft)}</Text>
              </View>
            </ScalePulse>
          </View>

          <Text style={styles.heroCourse}>{data?.nextClass.course || 'Machine Learning'}</Text>
          <Text style={styles.heroMeta}>
            {data?.nextClass.timeLabel || '10:00 AM – 11:30 AM'} • {data?.nextClass.venue || 'SJT 308'}
          </Text>

          <View style={styles.heroFooter}>
            <View style={styles.overlapPill}>
              <Text style={styles.overlapText}>
                {data?.nextClass.friendsInClass ?? 3} friends in class
              </Text>
            </View>
            <Pressable
              onPress={() => onNavigate({ tab: 'community', sub: 'ffcs' })}
              style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}
            >
              <Text style={styles.heroAction}>View timetable</Text>
              <ArrowRight size={14} color={colors.textInverse} />
            </Pressable>
          </View>
        </View>
      </Floating3DCard>

      {/* Quick Access 2x2 Grid matching Figma 5:75 */}
      <View style={styles.sectionHeader}>
        <Text style={styles.sectionTitle}>Quick Access</Text>
        <Pressable onPress={() => setCustomizeOpen(true)}>
          <Text style={styles.sectionAction}>Customize</Text>
        </Pressable>
      </View>

      <View style={styles.qaGrid}>
        {tiles.map((tile, idx) => {
          const IconComp = tile.Icon;
          return (
            <AnimatedEntrance
              key={tile.key}
              delay={100 + idx * 75}
              duration={340}
              distance={18}
              style={styles.qaTileWrap}
            >
              <Pressable
                onPress={tile.onPress}
                style={({ pressed }) => [styles.qaTile, shadows.card, pressed && { transform: [{ scale: 0.97 }] }]}
              >
                <View style={[styles.qaIconBox, { backgroundColor: tile.bg }]}>
                  <IconComp size={18} color={tile.fg} />
                </View>
                <View>
                  <Text style={styles.qaTitle}>{tile.title}</Text>
                  <Text style={styles.qaSub}>{tile.subtitle}</Text>
                </View>
              </Pressable>
            </AnimatedEntrance>
          );
        })}
      </View>

      {/* Campus Pulse matching Figma 5:113 & 5:118 */}
      <View style={styles.sectionHeader}>
        <Text style={styles.sectionTitle}>Campus Pulse</Text>
        <Pressable onPress={() => onNavigate({ tab: 'community', sub: 'hackathons' })}>
          <Text style={styles.sectionAction}>See all</Text>
        </Pressable>
      </View>

      {data?.announcements?.[0] && (
        <AnimatedEntrance delay={320} duration={340}>
          <Pressable
            onPress={() => onNavigate({ tab: 'services', sub: 'polls' })}
            style={[styles.liveBanner, shadows.card]}
          >
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
              <Radio size={14} color={colors.accentRose} />
              <Text style={styles.liveTag}>LIVE EVENT MODE • {data.announcements[0].club_name}</Text>
            </View>
            <Text style={styles.liveMsg}>{data.announcements[0].message}</Text>
          </Pressable>
        </AnimatedEntrance>
      )}

      <AnimatedEntrance delay={380} duration={350} distance={18}>
        <Pressable
          onPress={() => onNavigate({ tab: 'community', sub: 'hackathons' })}
          style={[styles.pulseCard, shadows.card]}
        >
          <View style={[styles.pulseTag, { backgroundColor: colors.accentVioletSoft }]}>
            <Text style={[styles.pulseTagText, { color: colors.accentViolet }]}>HACKATHON</Text>
          </View>
          <Text style={styles.pulseTitle}>
            {data?.featuredHackathon?.title || 'Buildathon 6.0'}
          </Text>
          <Text style={styles.pulseMeta}>
            24 APR • {data?.featuredHackathon?.venue || 'Anna Auditorium'} •{' '}
            {data?.featuredHackathon?.goingCount ?? 248} students going
          </Text>
        </Pressable>
      </AnimatedEntrance>

      <AnimatedEntrance delay={460} duration={350} distance={18}>
        <Pressable
          onPress={() => onNavigate({ tab: 'community', sub: 'ffcs' })}
          style={[styles.pulseCard, shadows.card]}
        >
          <View style={[styles.pulseTag, { backgroundColor: colors.accentMintSoft }]}>
            <Text style={[styles.pulseTagText, { color: colors.accentMint }]}>COMMON FREE SLOT</Text>
          </View>
          <Text style={styles.pulseTitle}>
            You, {(data?.commonFreeSlot?.members || ['Arjun', 'Rahul', 'Priya']).slice(1, 3).join(' & ')}
          </Text>
          <Text style={styles.pulseMeta}>
            {data?.commonFreeSlot?.label || 'Tue • 2:00–4:00 PM'} • Free between slots
          </Text>
        </Pressable>
      </AnimatedEntrance>

      {/* Live Notifications Modal */}
      <Modal visible={notifOpen} transparent animationType="fade" onRequestClose={() => setNotifOpen(false)}>
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Live Campus Alerts</Text>
              <Pressable onPress={() => setNotifOpen(false)}>
                <X size={20} color={colors.textSecondary} />
              </Pressable>
            </View>
            {(data?.announcements || []).map((a) => (
              <View key={a.id} style={styles.notifItem}>
                <Text style={styles.notifClub}>{a.club_name}</Text>
                <Text style={styles.notifMsg}>{a.message}</Text>
              </View>
            ))}
          </View>
        </View>
      </Modal>

      {/* Quick Access Customize Modal */}
      <Modal visible={customizeOpen} transparent animationType="fade" onRequestClose={() => setCustomizeOpen(false)}>
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <View style={styles.modalHeader}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                <Sparkles size={16} color={colors.accentViolet} />
                <Text style={styles.modalTitle}>Customize Quick Access</Text>
              </View>
              <Pressable onPress={() => setCustomizeOpen(false)}>
                <X size={20} color={colors.textSecondary} />
              </Pressable>
            </View>
            {(
              [
                ['events', 'Events & Registrations'],
                ['freeSlots', 'FFCS Free Slots'],
                ['lostFound', 'Lost & Found'],
                ['messages', 'Campus Messages'],
              ] as const
            ).map(([k, label]) => {
              const on = visibleTiles[k];
              return (
                <Pressable
                  key={k}
                  onPress={() => setVisibleTiles((prev) => ({ ...prev, [k]: !prev[k] }))}
                  style={styles.toggleRow}
                >
                  <Text style={styles.toggleLabel}>{label}</Text>
                  <View style={[styles.togglePill, on && styles.togglePillOn]}>
                    <Text style={[styles.togglePillText, on && styles.togglePillTextOn]}>
                      {on ? 'Shown' : 'Hidden'}
                    </Text>
                  </View>
                </Pressable>
              );
            })}
          </View>
        </View>
      </Modal>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.bgCanvas,
  },
  content: {
    padding: 20,
    paddingTop: 22,
    paddingBottom: 28,
    gap: 14,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  dateOverline: {
    fontFamily: fonts.bold,
    fontSize: 10,
    letterSpacing: 0.9,
    color: colors.textMuted,
  },
  greeting: {
    fontFamily: fonts.bold,
    fontSize: 21,
    color: colors.textPrimary,
  },
  bellBtn: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: colors.bgSurface,
    borderWidth: 1,
    borderColor: colors.borderSubtle,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  bellDot: {
    position: 'absolute',
    top: 9,
    right: 10,
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: colors.accentViolet,
  },
  heroCard: {
    backgroundColor: colors.bgNavy,
    borderRadius: radii.lg,
    padding: 18,
    gap: 8,
  },
  heroTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  heroOverline: {
    fontFamily: fonts.bold,
    fontSize: 10,
    letterSpacing: 0.9,
    color: colors.textMuted,
  },
  countdownPill: {
    backgroundColor: colors.bgNavyElevated,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: radii.pill,
  },
  countdownText: {
    fontFamily: fonts.monoBold,
    fontSize: 13,
    color: colors.accentMint,
  },
  heroCourse: {
    fontFamily: fonts.bold,
    fontSize: 22,
    color: colors.textInverse,
  },
  heroMeta: {
    fontFamily: fonts.medium,
    fontSize: 13,
    color: colors.textMuted,
  },
  heroFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 6,
  },
  overlapPill: {
    backgroundColor: colors.accentMintSoft,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: radii.pill,
  },
  overlapText: {
    fontFamily: fonts.bold,
    fontSize: 11,
    color: colors.accentMint,
  },
  heroAction: {
    fontFamily: fonts.semiBold,
    fontSize: 12,
    color: colors.textInverse,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 2,
  },
  sectionTitle: {
    fontFamily: fonts.bold,
    fontSize: 16,
    color: colors.textPrimary,
  },
  sectionAction: {
    fontFamily: fonts.semiBold,
    fontSize: 12,
    color: colors.accentViolet,
  },
  qaGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  qaTileWrap: {
    width: '48.3%',
  },
  qaTile: {
    backgroundColor: colors.bgSurface,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.borderSubtle,
    padding: 14,
    gap: 10,
  },
  qaIconBox: {
    width: 36,
    height: 36,
    borderRadius: radii.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  qaTitle: {
    fontFamily: fonts.bold,
    fontSize: 15,
    color: colors.textPrimary,
  },
  qaSub: {
    fontFamily: fonts.medium,
    fontSize: 11,
    color: colors.textSecondary,
    marginTop: 2,
  },
  liveBanner: {
    backgroundColor: colors.accentRoseSoft,
    borderRadius: radii.md,
    padding: 12,
    gap: 4,
    borderWidth: 1,
    borderColor: '#FECDD3',
  },
  liveTag: {
    fontFamily: fonts.bold,
    fontSize: 10,
    letterSpacing: 0.7,
    color: colors.accentRose,
  },
  liveMsg: {
    fontFamily: fonts.semiBold,
    fontSize: 13,
    color: colors.textPrimary,
  },
  pulseCard: {
    backgroundColor: colors.bgSurface,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.borderSubtle,
    padding: 15,
    gap: 6,
  },
  pulseTag: {
    alignSelf: 'flex-start',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: radii.pill,
  },
  pulseTagText: {
    fontFamily: fonts.bold,
    fontSize: 10,
    letterSpacing: 0.7,
  },
  pulseTitle: {
    fontFamily: fonts.bold,
    fontSize: 15,
    color: colors.textPrimary,
  },
  pulseMeta: {
    fontFamily: fonts.medium,
    fontSize: 12,
    color: colors.textSecondary,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.55)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  modalCard: {
    width: '100%',
    maxWidth: 380,
    backgroundColor: colors.bgSurface,
    borderRadius: radii.lg,
    padding: 18,
    gap: 10,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
  },
  modalTitle: {
    fontFamily: fonts.bold,
    fontSize: 16,
    color: colors.textPrimary,
  },
  notifItem: {
    backgroundColor: colors.bgCanvas,
    padding: 12,
    borderRadius: radii.sm,
    gap: 3,
  },
  notifClub: {
    fontFamily: fonts.bold,
    fontSize: 11,
    color: colors.accentViolet,
  },
  notifMsg: {
    fontFamily: fonts.medium,
    fontSize: 13,
    color: colors.textPrimary,
  },
  toggleRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: colors.borderSubtle,
  },
  toggleLabel: {
    fontFamily: fonts.semiBold,
    fontSize: 14,
    color: colors.textPrimary,
  },
  togglePill: {
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 999,
    backgroundColor: colors.bgCanvas,
  },
  togglePillOn: {
    backgroundColor: colors.accentMintSoft,
  },
  togglePillText: {
    fontFamily: fonts.bold,
    fontSize: 11,
    color: colors.textSecondary,
  },
  togglePillTextOn: {
    color: colors.accentMint,
  },
});
