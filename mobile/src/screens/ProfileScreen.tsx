import React, { useEffect, useState } from 'react';
import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from 'react-native';
import {
  Award,
  CheckCircle2,
  Heart,
  LogOut,
  Pencil,
  Plus,
  Shield,
  ShieldAlert,
  ThumbsUp,
  Sparkles,
  X,
} from 'lucide-react-native';
import { apiRequest, UserProfile } from '../api/client';
import {
  AnimatedEntrance,
  FlipCard3D,
  QRMatrixSvg,
  TextStagger,
} from '../components/MotionPrimitives';
import { colors, fonts, radii, shadows } from '../theme/tokens';

export function ProfileScreen({
  user,
  onUserUpdated,
  onLogout,
}: {
  user: UserProfile;
  onUserUpdated: (u: UserProfile) => void;
  onLogout: () => void;
}) {
  const [sub, setSub] = useState<'wallet' | 'portfolio' | 'feedback' | 'mod'>('wallet');
  const [achievements, setAchievements] = useState<Array<{ id: number; title: string; type: string; date: string; proof_url: string }>>([]);
  const [posts, setPosts] = useState<Array<{ id: number; caption: string; tag: string; likes_count: number; likedBy: number[] }>>([]);
  const [feedback, setFeedback] = useState<Array<{ id: number; category: string; title: string; description: string; status: string; upvotes: number; hasUpvoted: boolean }>>([]);
  const [modQueue, setModQueue] = useState<{
    reports: Array<{ id: number; target_type: string; reason: string; status: string; targetPreview: string; reporter_name: string }>;
    clubs: Array<{ id: number; name: string; category: string; verified_status: string }>;
  } | null>(null);

  // Forms
  const [newAchTitle, setNewAchTitle] = useState('');
  const [newAchType, setNewAchType] = useState<'hackathon' | 'internship' | 'cert'>('hackathon');
  const [newPostCap, setNewPostCap] = useState('');
  const [fbTitle, setFbTitle] = useState('');
  const [fbDesc, setFbDesc] = useState('');
  const [fbCat, setFbCat] = useState<'Feature Request' | 'Bug Report' | 'Campus Service'>('Feature Request');
  const [editOpen, setEditOpen] = useState(false);
  const [editName, setEditName] = useState(user.name);
  const [editRegNo, setEditRegNo] = useState(user.regNo);
  const [editBranch, setEditBranch] = useState(user.branch);
  const [editBio, setEditBio] = useState(user.bio);

  const loadAll = async () => {
    try {
      const [prof, fb] = await Promise.all([
        apiRequest<any>(`/profile/${user.id}`),
        apiRequest<any>('/feedback'),
      ]);
      setAchievements(prof.achievements || []);
      setPosts(prof.posts || []);
      setFeedback(fb.feedback || []);
      if (user.role === 'moderator') {
        const mq = await apiRequest<any>('/moderation/queue');
        setModQueue(mq);
      }
    } catch {
      // ignore
    }
  };

  useEffect(() => {
    loadAll();
  }, [user.id]);

  const togglePrivacy = async (key: keyof UserProfile['privacySettings']) => {
    const next = { ...user.privacySettings, [key]: !user.privacySettings[key] };
    const res = await apiRequest<{ user: UserProfile }>('/profile/privacy', {
      method: 'PATCH',
      body: next,
    });
    onUserUpdated(res.user);
  };

  const addAchievement = async () => {
    if (!newAchTitle.trim()) return;
    await apiRequest('/achievements', {
      method: 'POST',
      body: { title: newAchTitle.trim(), type: newAchType, date: 'Apr 2026' },
    });
    setNewAchTitle('');
    await loadAll();
  };

  const addCampusPost = async () => {
    if (!newPostCap.trim()) return;
    await apiRequest('/campus-posts', {
      method: 'POST',
      body: { caption: newPostCap.trim(), tag: 'Campus Life' },
    });
    setNewPostCap('');
    await loadAll();
  };

  const toggleLike = async (postId: number) => {
    await apiRequest(`/campus-posts/${postId}/like`, { method: 'POST' });
    await loadAll();
  };

  const submitFeedback = async () => {
    if (!fbTitle.trim() || !fbDesc.trim()) return;
    await apiRequest('/feedback', {
      method: 'POST',
      body: { category: fbCat, title: fbTitle.trim(), description: fbDesc.trim() },
    });
    setFbTitle('');
    setFbDesc('');
    await loadAll();
  };

  const upvoteFeedback = async (id: number) => {
    await apiRequest(`/feedback/${id}/upvote`, { method: 'POST' });
    await loadAll();
  };

  const modAction = async (reportId: number, action: string) => {
    await apiRequest(`/moderation/reports/${reportId}/action`, {
      method: 'POST',
      body: { action },
    });
    await loadAll();
  };

  const verifyClub = async (clubId: number, status: 'verified' | 'rejected') => {
    await apiRequest(`/moderation/clubs/${clubId}/verify`, {
      method: 'POST',
      body: { status },
    });
    await loadAll();
  };

  const openEditProfile = () => {
    setEditName(user.name);
    setEditRegNo(user.regNo);
    setEditBranch(user.branch);
    setEditBio(user.bio);
    setEditOpen(true);
  };

  const saveProfile = async () => {
    const res = await apiRequest<{ user: UserProfile }>('/profile', {
      method: 'PATCH',
      body: {
        name: editName,
        regNo: editRegNo,
        branch: editBranch,
        bio: editBio,
      },
    });
    onUserUpdated(res.user);
    setEditOpen(false);
  };

  const initials = user.name
    .split(' ')
    .map((p) => p[0])
    .join('')
    .slice(0, 2);

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      {/* Profile Header Card */}
      <View style={[styles.profileCard, shadows.card]}>
        <View style={styles.rowBetween}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, flex: 1 }}>
            <View style={[styles.avatar, { backgroundColor: user.avatarColor }]}>
              <Text style={styles.avatarText}>{initials}</Text>
            </View>
            <View style={{ flex: 1 }}>
              <TextStagger text={user.name} style={styles.nameTitle} staggerMs={110} durationMs={250} />
              <Text style={styles.subMeta}>
                {user.regNo} • {user.branch} '{String(user.gradYear).slice(-2)}
              </Text>
              <Text style={styles.eduText}>{user.eduEmail}</Text>
            </View>
          </View>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <Pressable onPress={openEditProfile} style={styles.editBtn} accessibilityLabel="Edit profile">
              <Pencil size={15} color={colors.accentViolet} />
            </Pressable>
            <Pressable onPress={onLogout} style={styles.logoutBtn} accessibilityLabel="Sign out">
              <LogOut size={16} color={colors.accentRose} />
            </Pressable>
          </View>
        </View>
        <Text style={styles.bio}>{user.bio}</Text>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
          <View style={[styles.tagPill, { backgroundColor: colors.accentMintSoft }]}>
            <Text style={[styles.tagPillText, { color: colors.accentMint }]}>
              {user.role.replace('_', ' ').toUpperCase()}
            </Text>
          </View>
          {user.clubs.map((c) => (
            <View key={c} style={styles.tagPill}>
              <Text style={styles.tagPillText}>{c}</Text>
            </View>
          ))}
        </View>
      </View>

      {/* Sub-Tabs */}
      <View style={styles.segmentWrap}>
        {(
          [
            ['wallet', '3D Wallet'],
            ['portfolio', 'Portfolio'],
            ['feedback', 'Feedback'],
            ...(user.role === 'moderator' ? [['mod', 'Mod Queue'] as const] : []),
          ] as Array<['wallet' | 'portfolio' | 'feedback' | 'mod', string]>
        ).map(([k, label]) => {
          const active = sub === k;
          return (
            <Pressable
              key={k}
              onPress={() => setSub(k)}
              style={[styles.segmentBtn, active && styles.segmentBtnActive]}
            >
              <Text style={[styles.segmentText, active && styles.segmentTextActive]}>{label}</Text>
            </Pressable>
          );
        })}
      </View>

      {/* 1. 3D WALLET & DEPTH DECK (Translated from Figma CampusShowcase3D 5:150) */}
      {sub === 'wallet' && (
        <View style={{ gap: 14 }}>
          <Text style={styles.sectionLabel}>INTERACTIVE 3D CAMPUS WALLET (TAP CARD TO FLIP)</Text>
          <FlipCard3D
            height={196}
            front={
              <View style={[styles.walletFront, shadows.hero]}>
                <View style={styles.rowBetween}>
                  <Text style={styles.walletOverline}>VERIFIED .EDU STUDENT PASS</Text>
                  <View style={styles.walletBadge}>
                    <Text style={styles.walletBadgeText}>ACTIVE • SEM II</Text>
                  </View>
                </View>
                <Text style={styles.walletName}>
                  {user.name} • {user.regNo}
                </Text>
                <Text style={styles.walletSub}>
                  {user.branch} • Class of {user.gradYear}
                </Text>
                <View style={styles.walletChip}>
                  <Text style={styles.walletChipText}>ID-{user.regNo} • TAP TO FLIP 3D</Text>
                </View>
              </View>
            }
            back={
              <View style={[styles.walletBack, shadows.hero]}>
                <QRMatrixSvg token={`ID-${user.regNo}-${user.id}`} size={108} />
                <View style={{ flex: 1, gap: 4 }}>
                  <Text style={[styles.walletOverline, { color: colors.accentMintSoft }]}>SCAN AT CAMPUS GATES</Text>
                  <Text style={{ fontFamily: fonts.bold, fontSize: 16, color: '#FFFFFF' }}>
                    {user.eduEmail}
                  </Text>
                  <Text style={{ fontFamily: fonts.medium, fontSize: 11, color: '#E2E8F0' }}>
                    Valid for Gym, Library & Club Event Check-Ins
                  </Text>
                </View>
              </View>
            }
          />

          <Text style={styles.sectionLabel}>LIVE MODULE 3D DEPTH DECK</Text>
          {[
            { tag: 'FFCS TIMETABLE MATCH', bg: colors.accentMintSoft, fg: colors.accentMint, text: '3 Friends Free • Tue 2:00–4:00 PM', tilt: '-1.8deg' },
            { tag: 'LOST & FOUND SHIELD', bg: colors.accentPeachSoft, fg: colors.accentPeach, text: 'Anti-Fraud Hidden Verification Active', tilt: '-1.2deg' },
            { tag: 'ACCOUNTABLE CONFESSIONS', bg: colors.accentRoseSoft, fg: colors.accentRose, text: 'Zero Public ID • Auto-Shield at 3 Reports', tilt: '-0.6deg' },
          ].map((item, idx) => (
            <AnimatedEntrance key={item.tag} delay={idx * 90}>
              <View
                style={[
                  styles.deckCard,
                  shadows.card,
                  { transform: [{ perspective: 850 }, { rotateX: '6deg' }, { rotateY: item.tilt }] },
                ]}
              >
                <View style={[styles.deckBadge, { backgroundColor: item.bg }]}>
                  <Text style={[styles.deckBadgeText, { color: item.fg }]}>{item.tag}</Text>
                </View>
                <Text style={styles.deckTitle}>{item.text}</Text>
              </View>
            </AnimatedEntrance>
          ))}

          {/* Privacy Controls */}
          <View style={[styles.card, shadows.card]}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
              <Shield size={15} color={colors.accentViolet} />
              <Text style={styles.cardTitle}>Privacy Controls</Text>
            </View>
            {(
              [
                ['showTimetable', 'Share FFCS Timetable with Friends'],
                ['allowDmRequests', 'Allow 1:1 DM Requests'],
                ['showProfileFeed', 'Show Campus Life Feed on Profile'],
              ] as const
            ).map(([k, label]) => (
              <View key={k} style={styles.switchRow}>
                <Text style={styles.switchLabel}>{label}</Text>
                <Switch
                  value={user.privacySettings[k]}
                  onValueChange={() => togglePrivacy(k)}
                  trackColor={{ true: colors.accentViolet }}
                />
              </View>
            ))}
          </View>
        </View>
      )}

      {/* 2. PORTFOLIO & CAMPUS LIFE FEED */}
      {sub === 'portfolio' && (
        <View style={{ gap: 14 }}>
          <View style={[styles.card, shadows.card]}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
              <Award size={16} color={colors.accentViolet} />
              <Text style={styles.cardTitle}>Achievements & Portfolio</Text>
            </View>
            {achievements.map((a) => (
              <View key={a.id} style={styles.achItem}>
                <View style={styles.achBadge}>
                  <Text style={styles.achBadgeText}>{a.type.toUpperCase()}</Text>
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.achTitle}>{a.title}</Text>
                  <Text style={styles.subMeta}>{a.date}</Text>
                </View>
              </View>
            ))}
            <View style={{ flexDirection: 'row', gap: 6, marginTop: 4 }}>
              {(['hackathon', 'internship', 'cert'] as const).map((t) => (
                <Pressable
                  key={t}
                  onPress={() => setNewAchType(t)}
                  style={[styles.pill, newAchType === t && styles.pillActive]}
                >
                  <Text style={[styles.pillText, newAchType === t && { color: '#FFFFFF' }]}>{t}</Text>
                </Pressable>
              ))}
            </View>
            <View style={{ flexDirection: 'row', gap: 8 }}>
              <TextInput
                value={newAchTitle}
                onChangeText={setNewAchTitle}
                placeholder="Add achievement (e.g., Winner @ Buildathon)"
                placeholderTextColor={colors.textMuted}
                style={[styles.input, { flex: 1 }]}
              />
              <Pressable onPress={addAchievement} style={styles.iconBtn}>
                <Plus size={16} color="#FFFFFF" />
              </Pressable>
            </View>
          </View>

          <View style={[styles.card, shadows.card]}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
              <Sparkles size={16} color={colors.accentMint} />
              <Text style={styles.cardTitle}>Campus Life Feed</Text>
            </View>
            <View style={{ flexDirection: 'row', gap: 8 }}>
              <TextInput
                value={newPostCap}
                onChangeText={setNewPostCap}
                placeholder="Share a project demo or fest moment..."
                placeholderTextColor={colors.textMuted}
                style={[styles.input, { flex: 1 }]}
              />
              <Pressable onPress={addCampusPost} style={styles.iconBtn}>
                <Plus size={16} color="#FFFFFF" />
              </Pressable>
            </View>
            {posts.map((p) => {
              const liked = p.likedBy.includes(user.id);
              return (
                <View key={p.id} style={styles.postBox}>
                  <Text style={styles.postTag}>{p.tag}</Text>
                  <Text style={styles.postCap}>{p.caption}</Text>
                  <Pressable onPress={() => toggleLike(p.id)} style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
                    <Heart size={14} color={liked ? colors.accentRose : colors.textSecondary} />
                    <Text style={styles.subMeta}>{p.likes_count} likes</Text>
                  </Pressable>
                </View>
              );
            })}
          </View>
        </View>
      )}

      {/* 3. FEEDBACK & PUBLIC UPVOTE BOARD */}
      {sub === 'feedback' && (
        <View style={{ gap: 12 }}>
          <View style={[styles.card, shadows.card]}>
            <Text style={styles.cardTitle}>Submit App Feedback / Feature Request</Text>
            <View style={{ flexDirection: 'row', gap: 6, flexWrap: 'wrap' }}>
              {(['Feature Request', 'Bug Report', 'Campus Service'] as const).map((c) => (
                <Pressable key={c} onPress={() => setFbCat(c)} style={[styles.pill, fbCat === c && styles.pillActive]}>
                  <Text style={[styles.pillText, fbCat === c && { color: '#FFFFFF' }]}>{c}</Text>
                </Pressable>
              ))}
            </View>
            <TextInput value={fbTitle} onChangeText={setFbTitle} placeholder="Short title..." placeholderTextColor={colors.textMuted} style={styles.input} />
            <TextInput value={fbDesc} onChangeText={setFbDesc} placeholder="Describe what would help students..." placeholderTextColor={colors.textMuted} multiline style={[styles.input, { minHeight: 60 }]} />
            <Pressable onPress={submitFeedback} style={styles.primaryBtn}>
              <Text style={styles.primaryBtnText}>Post to Public Roadmap</Text>
            </Pressable>
          </View>

          {feedback.map((f) => (
            <View key={f.id} style={[styles.card, shadows.card, { flexDirection: 'row', alignItems: 'center', gap: 12 }]}>
              <Pressable
                onPress={() => upvoteFeedback(f.id)}
                style={[styles.upvoteBtn, f.hasUpvoted && styles.upvoteBtnActive]}
              >
                <ThumbsUp size={15} color={f.hasUpvoted ? '#FFFFFF' : colors.accentViolet} />
                <Text style={[styles.upvoteCount, f.hasUpvoted && { color: '#FFFFFF' }]}>{f.upvotes}</Text>
              </Pressable>
              <View style={{ flex: 1, gap: 3 }}>
                <Text style={styles.postTag}>
                  {f.category.toUpperCase()} • {f.status.replace('_', ' ').toUpperCase()}
                </Text>
                <Text style={styles.achTitle}>{f.title}</Text>
                <Text style={styles.subMeta}>{f.description}</Text>
              </View>
            </View>
          ))}
        </View>
      )}

      {/* 4. MODERATOR & SAFETY CONSOLE */}
      {sub === 'mod' && user.role === 'moderator' && modQueue && (
        <View style={{ gap: 12 }}>
          <View style={[styles.card, shadows.card]}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
              <ShieldAlert size={16} color={colors.accentRose} />
              <Text style={styles.cardTitle}>Safety Reports Queue ({modQueue.reports.length})</Text>
            </View>
            {modQueue.reports.map((r) => (
              <View key={r.id} style={styles.modItem}>
                <Text style={styles.postTag}>
                  {r.target_type.toUpperCase()} • {r.reason} • {r.status.toUpperCase()}
                </Text>
                <Text style={styles.achTitle}>{r.targetPreview}</Text>
                <Text style={styles.subMeta}>Reported by {r.reporter_name}</Text>
                {r.status === 'open' && (
                  <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 6 }}>
                    {[
                      ['dismiss', 'Dismiss', colors.textSecondary],
                      ['hide_content', 'Hide Content', colors.accentPeach],
                      ['warn_user', 'Warn', colors.accentViolet],
                      ['mute_user', 'Mute 24h', colors.accentRose],
                      ['ban_user', 'Ban .edu', '#991B1B'],
                    ].map(([act, lbl, col]) => (
                      <Pressable
                        key={act}
                        onPress={() => modAction(r.id, act)}
                        style={[styles.modActBtn, { backgroundColor: col }]}
                      >
                        <Text style={styles.modActText}>{lbl}</Text>
                      </Pressable>
                    ))}
                  </View>
                )}
              </View>
            ))}
          </View>

          <View style={[styles.card, shadows.card]}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
              <CheckCircle2 size={16} color={colors.accentMint} />
              <Text style={styles.cardTitle}>Club Verification Requests</Text>
            </View>
            {modQueue.clubs.map((c) => (
              <View key={c.id} style={styles.switchRow}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.achTitle}>{c.name}</Text>
                  <Text style={styles.subMeta}>
                    {c.category} • {c.verified_status.toUpperCase()}
                  </Text>
                </View>
                {c.verified_status === 'pending' && (
                  <Pressable onPress={() => verifyClub(c.id, 'verified')} style={styles.verifyBtn}>
                    <Text style={styles.modActText}>Verify Club</Text>
                  </Pressable>
                )}
              </View>
            ))}
          </View>
        </View>
      )}
      {/* Edit Profile Modal */}
      <Modal visible={editOpen} transparent animationType="fade" onRequestClose={() => setEditOpen(false)}>
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <View style={styles.rowBetween}>
              <Text style={styles.modalTitle}>Edit Student Profile</Text>
              <Pressable onPress={() => setEditOpen(false)}>
                <X size={20} color={colors.textSecondary} />
              </Pressable>
            </View>
            <Text style={styles.sectionLabel}>FULL NAME</Text>
            <TextInput
              value={editName}
              onChangeText={setEditName}
              placeholder="Student Name"
              placeholderTextColor={colors.textMuted}
              style={styles.input}
            />
            <Text style={styles.sectionLabel}>REGISTRATION NUMBER</Text>
            <TextInput
              value={editRegNo}
              onChangeText={setEditRegNo}
              placeholder="24BCE1042"
              placeholderTextColor={colors.textMuted}
              style={styles.input}
            />
            <Text style={styles.sectionLabel}>BRANCH / MAJOR</Text>
            <TextInput
              value={editBranch}
              onChangeText={setEditBranch}
              placeholder="CSE Core"
              placeholderTextColor={colors.textMuted}
              style={styles.input}
            />
            <Text style={styles.sectionLabel}>BIO</Text>
            <TextInput
              value={editBio}
              onChangeText={setEditBio}
              placeholder="Tell campus friends about your interests..."
              placeholderTextColor={colors.textMuted}
              multiline
              style={[styles.input, { minHeight: 60 }]}
            />
            <Pressable onPress={saveProfile} style={styles.primaryBtn}>
              <Text style={styles.primaryBtnText}>Save Profile Changes</Text>
            </Pressable>
          </View>
        </View>
      </Modal>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bgCanvas },
  content: { padding: 20, paddingTop: 22, paddingBottom: 34, gap: 14 },
  profileCard: { backgroundColor: colors.bgSurface, borderRadius: radii.lg, borderWidth: 1, borderColor: colors.borderSubtle, padding: 16, gap: 10 },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
  avatar: { width: 52, height: 52, borderRadius: 26, alignItems: 'center', justifyContent: 'center' },
  avatarText: { fontFamily: fonts.bold, fontSize: 18, color: '#FFFFFF' },
  nameTitle: { fontFamily: fonts.bold, fontSize: 18, color: colors.textPrimary },
  subMeta: { fontFamily: fonts.medium, fontSize: 12, color: colors.textSecondary },
  eduText: { fontFamily: fonts.monoMedium, fontSize: 11, color: colors.accentViolet, marginTop: 2 },
  editBtn: { width: 38, height: 38, borderRadius: 19, backgroundColor: colors.accentVioletSoft, alignItems: 'center', justifyContent: 'center' },
  logoutBtn: { width: 38, height: 38, borderRadius: 19, backgroundColor: colors.accentRoseSoft, alignItems: 'center', justifyContent: 'center' },
  modalBackdrop: { flex: 1, backgroundColor: 'rgba(15, 23, 42, 0.58)', justifyContent: 'center', alignItems: 'center', padding: 20 },
  modalCard: { width: '100%', maxWidth: 400, backgroundColor: colors.bgSurface, borderRadius: radii.lg, padding: 18, gap: 10 },
  modalTitle: { fontFamily: fonts.bold, fontSize: 16, color: colors.textPrimary },
  bio: { fontFamily: fonts.regular, fontSize: 13, color: colors.textPrimary, lineHeight: 18 },
  tagPill: { backgroundColor: colors.accentVioletSoft, paddingHorizontal: 10, paddingVertical: 4, borderRadius: 999 },
  tagPillText: { fontFamily: fonts.bold, fontSize: 10, color: colors.accentViolet },
  segmentWrap: { flexDirection: 'row', backgroundColor: colors.bgSurface, padding: 4, borderRadius: radii.md, borderWidth: 1, borderColor: colors.borderSubtle },
  segmentBtn: { flex: 1, paddingVertical: 8, borderRadius: radii.sm, alignItems: 'center' },
  segmentBtnActive: { backgroundColor: colors.bgNavy },
  segmentText: { fontFamily: fonts.semiBold, fontSize: 11, color: colors.textSecondary },
  segmentTextActive: { color: '#FFFFFF', fontFamily: fonts.bold },
  sectionLabel: { fontFamily: fonts.bold, fontSize: 10, letterSpacing: 0.8, color: colors.textSecondary },
  walletFront: { flex: 1, backgroundColor: colors.bgNavy, borderRadius: radii.lg, padding: 18, justifyContent: 'space-between' },
  walletBack: { flex: 1, backgroundColor: colors.accentViolet, borderRadius: radii.lg, padding: 18, flexDirection: 'row', alignItems: 'center', gap: 14 },
  walletOverline: { fontFamily: fonts.bold, fontSize: 10, letterSpacing: 0.8, color: colors.accentMint },
  walletBadge: { backgroundColor: colors.bgNavyElevated, paddingHorizontal: 9, paddingVertical: 4, borderRadius: 999 },
  walletBadgeText: { fontFamily: fonts.monoBold, fontSize: 10, color: '#FFFFFF' },
  walletName: { fontFamily: fonts.bold, fontSize: 19, color: '#FFFFFF' },
  walletSub: { fontFamily: fonts.medium, fontSize: 12, color: colors.textMuted },
  walletChip: { backgroundColor: colors.accentViolet, paddingHorizontal: 12, paddingVertical: 7, borderRadius: radii.sm, alignSelf: 'flex-start' },
  walletChipText: { fontFamily: fonts.monoBold, fontSize: 11, color: '#FFFFFF' },
  deckCard: { backgroundColor: colors.bgSurface, borderRadius: radii.md, borderWidth: 1, borderColor: colors.borderSubtle, padding: 14, gap: 6 },
  deckBadge: { alignSelf: 'flex-start', paddingHorizontal: 9, paddingVertical: 3, borderRadius: 999 },
  deckBadgeText: { fontFamily: fonts.bold, fontSize: 10, letterSpacing: 0.7 },
  deckTitle: { fontFamily: fonts.bold, fontSize: 14, color: colors.textPrimary },
  card: { backgroundColor: colors.bgSurface, borderRadius: radii.md, borderWidth: 1, borderColor: colors.borderSubtle, padding: 15, gap: 10 },
  cardTitle: { fontFamily: fonts.bold, fontSize: 15, color: colors.textPrimary },
  switchRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 6, borderBottomWidth: 1, borderBottomColor: colors.borderSubtle },
  switchLabel: { fontFamily: fonts.medium, fontSize: 13, color: colors.textPrimary, flex: 1 },
  achItem: { flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: colors.bgCanvas, padding: 10, borderRadius: radii.sm },
  achBadge: { backgroundColor: colors.accentVioletSoft, paddingHorizontal: 8, paddingVertical: 4, borderRadius: 6 },
  achBadgeText: { fontFamily: fonts.monoBold, fontSize: 10, color: colors.accentViolet },
  achTitle: { fontFamily: fonts.bold, fontSize: 13, color: colors.textPrimary },
  pill: { paddingHorizontal: 10, paddingVertical: 6, borderRadius: 999, backgroundColor: colors.bgCanvas, borderWidth: 1, borderColor: colors.borderSubtle },
  pillActive: { backgroundColor: colors.bgNavy, borderColor: colors.bgNavy },
  pillText: { fontFamily: fonts.bold, fontSize: 11, color: colors.textSecondary },
  input: { backgroundColor: colors.bgCanvas, borderWidth: 1, borderColor: colors.borderSubtle, borderRadius: radii.sm, paddingHorizontal: 12, paddingVertical: 10, fontFamily: fonts.regular, fontSize: 13, color: colors.textPrimary },
  iconBtn: { width: 42, height: 42, borderRadius: radii.sm, backgroundColor: colors.accentViolet, alignItems: 'center', justifyContent: 'center' },
  postBox: { backgroundColor: colors.bgCanvas, padding: 12, borderRadius: radii.sm, gap: 5 },
  postTag: { fontFamily: fonts.bold, fontSize: 10, letterSpacing: 0.6, color: colors.accentViolet },
  postCap: { fontFamily: fonts.medium, fontSize: 13, color: colors.textPrimary, lineHeight: 18 },
  primaryBtn: { backgroundColor: colors.accentViolet, borderRadius: radii.sm, paddingVertical: 12, alignItems: 'center' },
  primaryBtnText: { fontFamily: fonts.bold, fontSize: 13, color: '#FFFFFF' },
  upvoteBtn: { width: 52, paddingVertical: 10, borderRadius: radii.sm, backgroundColor: colors.accentVioletSoft, alignItems: 'center', gap: 3 },
  upvoteBtnActive: { backgroundColor: colors.accentViolet },
  upvoteCount: { fontFamily: fonts.monoBold, fontSize: 13, color: colors.accentViolet },
  modItem: { backgroundColor: colors.bgCanvas, padding: 11, borderRadius: radii.sm, gap: 4 },
  modActBtn: { paddingHorizontal: 10, paddingVertical: 6, borderRadius: 8 },
  modActText: { fontFamily: fonts.bold, fontSize: 11, color: '#FFFFFF' },
  verifyBtn: { backgroundColor: colors.accentMint, paddingHorizontal: 12, paddingVertical: 7, borderRadius: 8 },
});
