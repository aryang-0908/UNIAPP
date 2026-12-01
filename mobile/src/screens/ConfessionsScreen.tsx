import React, { useEffect, useState } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Heart, MessageSquare, Shield, ShieldAlert, Sparkles, Send } from 'lucide-react-native';
import { apiRequest } from '../api/client';
import { AnimatedEntrance, TextStagger } from '../components/MotionPrimitives';
import { ReportModal } from '../components/ReportModal';
import { colors, fonts, radii, shadows } from '../theme/tokens';

interface ConfessionItem {
  id: number;
  content: string;
  tag: 'crush' | 'wholesome' | 'campus';
  reactions: { heart: number; relatable: number; wholesome: number };
  createdAt: string;
  replies: Array<{ id: number; content: string; created_at: string }>;
}

const TAG_META = {
  crush: { label: 'CRUSH', bg: colors.accentRoseSoft, fg: colors.accentRose },
  wholesome: { label: 'WHOLESOME', bg: colors.accentMintSoft, fg: colors.accentMint },
  campus: { label: 'CAMPUS THOUGHT', bg: colors.accentVioletSoft, fg: colors.accentViolet },
};

export function ConfessionsScreen() {
  const [confessions, setConfessions] = useState<ConfessionItem[]>([]);
  const [filter, setFilter] = useState<'all' | 'crush' | 'wholesome' | 'campus'>('all');
  const [draft, setDraft] = useState('');
  const [tag, setTag] = useState<'crush' | 'wholesome' | 'campus'>('campus');
  const [banner, setBanner] = useState<{ type: 'ok' | 'err'; msg: string } | null>(null);
  const [replyTargetId, setReplyTargetId] = useState<number | null>(null);
  const [replyText, setReplyText] = useState('');
  const [reportTarget, setReportTarget] = useState<{ targetType: 'confession'; targetId: number; label: string } | null>(null);

  const load = async () => {
    try {
      const res = await apiRequest<{ confessions: ConfessionItem[] }>('/confessions');
      setConfessions(res.confessions);
    } catch {
      // ignore
    }
  };

  useEffect(() => {
    load();
  }, []);

  const submitConfession = async () => {
    setBanner(null);
    try {
      await apiRequest('/confessions', {
        method: 'POST',
        body: { content: draft, tag },
      });
      setDraft('');
      setBanner({ type: 'ok', msg: 'Posted anonymously with accountable .edu protection.' });
      await load();
    } catch (e: any) {
      setBanner({ type: 'err', msg: e.message });
    }
  };

  const react = async (id: number, kind: 'heart' | 'relatable' | 'wholesome') => {
    const res = await apiRequest<{ id: number; reactions: ConfessionItem['reactions'] }>(
      `/confessions/${id}/react`,
      { method: 'POST', body: { kind } }
    );
    setConfessions((prev) => prev.map((c) => (c.id === id ? { ...c, reactions: res.reactions } : c)));
  };

  const sendReply = async (id: number) => {
    try {
      await apiRequest(`/confessions/${id}/replies`, { method: 'POST', body: { content: replyText } });
      setReplyText('');
      setReplyTargetId(null);
      await load();
    } catch (e: any) {
      setBanner({ type: 'err', msg: e.message });
    }
  };

  const shown = filter === 'all' ? confessions : confessions.filter((c) => c.tag === filter);

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <View style={styles.headerRow}>
        <View>
          <Text style={styles.overline}>ACCOUNTABLE ANONYMITY</Text>
          <TextStagger text="Campus Confessions" style={styles.screenTitle} staggerMs={120} durationMs={260} />
        </View>
        <View style={styles.shieldBadge}>
          <Shield size={14} color={colors.accentMint} />
          <Text style={styles.shieldBadgeText}>Auto-Shield</Text>
        </View>
      </View>

      {/* Composer */}
      <View style={[styles.composerCard, shadows.card]}>
        <TextInput
          value={draft}
          onChangeText={setDraft}
          placeholder="Share a crush shoutout or wholesome campus moment... (phone numbers & room numbers blocked)"
          placeholderTextColor={colors.textMuted}
          multiline
          style={styles.input}
        />
        <View style={styles.tagRow}>
          {(['campus', 'crush', 'wholesome'] as const).map((t) => {
            const active = tag === t;
            return (
              <Pressable
                key={t}
                onPress={() => setTag(t)}
                style={[styles.tagChip, active && { backgroundColor: TAG_META[t].bg, borderColor: TAG_META[t].fg }]}
              >
                <Text style={[styles.tagChipText, active && { color: TAG_META[t].fg }]}>
                  {TAG_META[t].label}
                </Text>
              </Pressable>
            );
          })}
          <Pressable onPress={submitConfession} style={styles.postBtn}>
            <Send size={14} color="#FFFFFF" />
            <Text style={styles.postBtnText}>Post</Text>
          </Pressable>
        </View>
        {banner && (
          <View style={[styles.banner, { backgroundColor: banner.type === 'err' ? colors.accentRoseSoft : colors.accentMintSoft }]}>
            <Text style={[styles.bannerText, { color: banner.type === 'err' ? colors.accentRose : colors.accentMint }]}>
              {banner.msg}
            </Text>
          </View>
        )}
      </View>

      {/* Filter Pills */}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
        {(['all', 'crush', 'wholesome', 'campus'] as const).map((f) => {
          const active = filter === f;
          return (
            <Pressable key={f} onPress={() => setFilter(f)} style={[styles.filterPill, active && styles.filterPillActive]}>
              <Text style={[styles.filterText, active && styles.filterTextActive]}>
                {f === 'all' ? 'All Confessions' : TAG_META[f].label}
              </Text>
            </Pressable>
          );
        })}
      </ScrollView>

      {/* Cards */}
      {shown.map((item, idx) => {
        const meta = TAG_META[item.tag] || TAG_META.campus;
        return (
          <AnimatedEntrance key={item.id} delay={idx * 65} duration={320} distance={14}>
            <View style={[styles.card, shadows.card]}>
              <View style={styles.cardTop}>
                <View style={[styles.badge, { backgroundColor: meta.bg }]}>
                  <Text style={[styles.badgeText, { color: meta.fg }]}>{meta.label}</Text>
                </View>
                <Pressable
                  onPress={() =>
                    setReportTarget({
                      targetType: 'confession',
                      targetId: item.id,
                      label: `Confession #${item.id}`,
                    })
                  }
                  style={styles.reportBtn}
                >
                  <ShieldAlert size={14} color={colors.textSecondary} />
                  <Text style={styles.reportBtnText}>Report</Text>
                </Pressable>
              </View>

              <Text style={styles.cardBody}>{item.content}</Text>

              <View style={styles.reactRow}>
                <Pressable onPress={() => react(item.id, 'heart')} style={styles.reactPill}>
                  <Heart size={13} color={colors.accentRose} />
                  <Text style={styles.reactCount}>{item.reactions.heart}</Text>
                </Pressable>
                <Pressable onPress={() => react(item.id, 'relatable')} style={styles.reactPill}>
                  <Text style={styles.reactEmoji}>🙌</Text>
                  <Text style={styles.reactCount}>{item.reactions.relatable}</Text>
                </Pressable>
                <Pressable onPress={() => react(item.id, 'wholesome')} style={styles.reactPill}>
                  <Sparkles size={13} color={colors.accentMint} />
                  <Text style={styles.reactCount}>{item.reactions.wholesome}</Text>
                </Pressable>
                <Pressable
                  onPress={() => setReplyTargetId(replyTargetId === item.id ? null : item.id)}
                  style={[styles.reactPill, { marginLeft: 'auto' }]}
                >
                  <MessageSquare size={13} color={colors.accentViolet} />
                  <Text style={[styles.reactCount, { color: colors.accentViolet }]}>
                    {item.replies.length} Replies
                  </Text>
                </Pressable>
              </View>

              {item.replies.length > 0 && (
                <View style={styles.repliesWrap}>
                  {item.replies.map((r) => (
                    <Text key={r.id} style={styles.replyLine}>
                      • Anonymous: {r.content}
                    </Text>
                  ))}
                </View>
              )}

              {replyTargetId === item.id && (
                <View style={styles.replyComposer}>
                  <TextInput
                    value={replyText}
                    onChangeText={setReplyText}
                    placeholder="Write a kind anonymous reply..."
                    placeholderTextColor={colors.textMuted}
                    style={styles.replyInput}
                  />
                  <Pressable onPress={() => sendReply(item.id)} style={styles.replySend}>
                    <Send size={14} color="#FFFFFF" />
                  </Pressable>
                </View>
              )}
            </View>
          </AnimatedEntrance>
        );
      })}

      <ReportModal
        visible={Boolean(reportTarget)}
        target={reportTarget}
        onClose={() => setReportTarget(null)}
        onReported={(res) => {
          setBanner({
            type: 'ok',
            msg: res.autoShielded
              ? 'Auto-Shield triggered (3+ reports): post hidden for moderator review.'
              : `Report logged (${res.reportCount}/3 toward Auto-Shield).`,
          });
          load();
        }}
      />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bgCanvas },
  content: { padding: 20, paddingTop: 22, paddingBottom: 32, gap: 14 },
  headerRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  overline: { fontFamily: fonts.bold, fontSize: 10, letterSpacing: 0.9, color: colors.accentRose },
  screenTitle: { fontFamily: fonts.bold, fontSize: 21, color: colors.textPrimary },
  shieldBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: colors.accentMintSoft,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
  },
  shieldBadgeText: { fontFamily: fonts.bold, fontSize: 11, color: colors.accentMint },
  composerCard: {
    backgroundColor: colors.bgSurface,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.borderSubtle,
    padding: 14,
    gap: 10,
  },
  input: {
    fontFamily: fonts.regular,
    fontSize: 13,
    color: colors.textPrimary,
    minHeight: 62,
    textAlignVertical: 'top',
  },
  tagRow: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 6 },
  tagChip: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: colors.borderSubtle,
    backgroundColor: colors.bgCanvas,
  },
  tagChipText: { fontFamily: fonts.bold, fontSize: 10, color: colors.textSecondary },
  postBtn: {
    marginLeft: 'auto',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: colors.accentViolet,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: radii.pill,
  },
  postBtnText: { fontFamily: fonts.bold, fontSize: 12, color: '#FFFFFF' },
  banner: { padding: 10, borderRadius: radii.sm },
  bannerText: { fontFamily: fonts.semiBold, fontSize: 12 },
  filterPill: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 999,
    backgroundColor: colors.bgSurface,
    borderWidth: 1,
    borderColor: colors.borderSubtle,
  },
  filterPillActive: { backgroundColor: colors.bgNavy, borderColor: colors.bgNavy },
  filterText: { fontFamily: fonts.semiBold, fontSize: 12, color: colors.textSecondary },
  filterTextActive: { color: '#FFFFFF' },
  card: {
    backgroundColor: colors.bgSurface,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.borderSubtle,
    padding: 16,
    gap: 10,
  },
  cardTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  badge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 999 },
  badgeText: { fontFamily: fonts.bold, fontSize: 10, letterSpacing: 0.7 },
  reportBtn: { flexDirection: 'row', alignItems: 'center', gap: 4, padding: 4 },
  reportBtnText: { fontFamily: fonts.medium, fontSize: 11, color: colors.textSecondary },
  cardBody: { fontFamily: fonts.medium, fontSize: 14, lineHeight: 20, color: colors.textPrimary },
  reactRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  reactPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: colors.bgCanvas,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 999,
  },
  reactEmoji: { fontSize: 12 },
  reactCount: { fontFamily: fonts.bold, fontSize: 12, color: colors.textPrimary },
  repliesWrap: {
    backgroundColor: colors.bgCanvas,
    borderRadius: radii.sm,
    padding: 10,
    gap: 4,
  },
  replyLine: { fontFamily: fonts.medium, fontSize: 12, color: colors.textSecondary },
  replyComposer: { flexDirection: 'row', gap: 8, alignItems: 'center' },
  replyInput: {
    flex: 1,
    backgroundColor: colors.bgCanvas,
    borderRadius: radii.sm,
    borderWidth: 1,
    borderColor: colors.borderSubtle,
    paddingHorizontal: 12,
    paddingVertical: 8,
    fontFamily: fonts.regular,
    fontSize: 13,
    color: colors.textPrimary,
  },
  replySend: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: colors.accentViolet,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
