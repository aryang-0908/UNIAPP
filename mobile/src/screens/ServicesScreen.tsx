import React, { useEffect, useState } from 'react';
import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import {
  ArrowLeft,
  BellOff,
  CheckCircle2,
  Dumbbell,
  Lock,
  MapPin,
  MessageCircle,
  Plus,
  Radio,
  Reply,
  Search,
  Send,
  ShieldAlert,
  Vote,
  X,
} from 'lucide-react-native';
import { apiRequest, UserProfile, WS_URL } from '../api/client';
import { AnimatedEntrance, FlipCard3D, QRMatrixSvg, TextStagger } from '../components/MotionPrimitives';
import { ReportModal } from '../components/ReportModal';
import { colors, fonts, radii, shadows } from '../theme/tokens';

interface LostFoundPost {
  id: number;
  authorId: number;
  authorName: string;
  type: 'lost' | 'found';
  title: string;
  category: string;
  location: string;
  eventTime: string;
  description: string;
  hasVerification: boolean;
  verificationPrompt: string;
  status: string;
  isOwner: boolean;
  myClaim: { id: number; status: string; chatId: number | null } | null;
  claims: Array<{
    id: number;
    claimantName: string;
    claimantRegNo: string;
    answer: string;
    status: string;
    chatId: number | null;
  }>;
}

interface ChatSummary {
  id: number;
  type: 'dm' | 'group';
  title: string;
  memberCount: number;
  muted: boolean;
  lastMessage: string;
}

interface ChatMsg {
  id: number;
  chatId: number;
  senderId: number;
  senderName: string;
  isMine: boolean;
  content: string;
  replyToText: string;
  reactions: Record<string, number>;
}

export function ServicesScreen({
  user,
  initialSub = 'lost',
  initialChatId = null,
}: {
  user: UserProfile;
  initialSub?: string;
  initialChatId?: number | null;
}) {
  const [sub, setSub] = useState<'lost' | 'chat' | 'gym' | 'polls'>(
    initialSub === 'chat' || initialSub === 'gym' || initialSub === 'polls' ? initialSub : 'lost'
  );

  useEffect(() => {
    if (initialSub === 'lost' || initialSub === 'chat' || initialSub === 'gym' || initialSub === 'polls') {
      setSub(initialSub);
    }
  }, [initialSub]);

  // Lost & Found
  const [lfPosts, setLfPosts] = useState<LostFoundPost[]>([]);
  const [lfFilter, setLfFilter] = useState<'all' | 'lost' | 'found'>('all');
  const [newLfOpen, setNewLfOpen] = useState(false);
  const [lfType, setLfType] = useState<'lost' | 'found'>('found');
  const [lfTitle, setLfTitle] = useState('');
  const [lfCat, setLfCat] = useState('Electronics');
  const [lfLoc, setLfLoc] = useState('');
  const [lfPrompt, setLfPrompt] = useState('');
  const [claimPost, setClaimPost] = useState<LostFoundPost | null>(null);
  const [claimAnswer, setClaimAnswer] = useState('');

  // Chat
  const [chats, setChats] = useState<ChatSummary[]>([]);
  const [activeChat, setActiveChat] = useState<ChatSummary | null>(null);
  const [messages, setMessages] = useState<ChatMsg[]>([]);
  const [chatInput, setChatInput] = useState('');
  const [replyQuote, setReplyQuote] = useState<string>('');

  // Gym
  const [gym, setGym] = useState<{
    slots: Array<{ id: string; label: string; capacity: number; occupied: number }>;
    plans: Array<{ id: string; label: string; fee: number }>;
    rules: string[];
    myApplication: { id: number; slot: string; plan: string; status: string; qr_token: string | null } | null;
    adminApplications: Array<{ id: number; name: string; reg_no: string; slot: string; plan: string; status: string; receipt_ref: string }>;
  } | null>(null);
  const [gymSlot, setGymSlot] = useState('Morning (6:00–7:30 AM)');
  const [gymPlan, setGymPlan] = useState('Semester Pass (₹3,600)');
  const [gymReceipt, setGymReceipt] = useState('UPI-VIT-508219');
  const [medicalAck, setMedicalAck] = useState(true);

  // Polls & Announcements
  const [polls, setPolls] = useState<Array<{
    id: number;
    clubName: string;
    question: string;
    options: string[];
    counts: number[];
    totalVotes: number;
    myVoteIndex: number | null;
  }>>([]);
  const [announcements, setAnnouncements] = useState<Array<{ id: number; club_name: string; message: string; severity: string }>>([]);
  const [newAnn, setNewAnn] = useState('');
  const [newPollQ, setNewPollQ] = useState('');
  const [newPollOpts, setNewPollOpts] = useState('Option A, Option B, Option C');

  const [reportTarget, setReportTarget] = useState<{ targetType: 'lost_found' | 'message'; targetId: number; label: string } | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const loadAll = async () => {
    try {
      const [lfRes, cRes, gRes, pRes] = await Promise.all([
        apiRequest<{ posts: LostFoundPost[] }>('/lost-found'),
        apiRequest<{ chats: ChatSummary[] }>('/chats'),
        apiRequest<any>('/gym'),
        apiRequest<any>('/polls'),
      ]);
      setLfPosts(lfRes.posts);
      setChats(cRes.chats);
      setGym(gRes);
      setPolls(pRes.polls);
      setAnnouncements(pRes.announcements);
      if (initialChatId) {
        const match = cRes.chats.find((c) => c.id === initialChatId);
        if (match) {
          setActiveChat(match);
          loadMessages(match.id);
        }
      }
    } catch {
      // ignore
    }
  };

  const loadMessages = async (chatId: number) => {
    const res = await apiRequest<{ messages: ChatMsg[] }>(`/chats/${chatId}/messages`);
    setMessages(res.messages);
  };

  useEffect(() => {
    loadAll();
  }, [user.id, initialChatId]);

  // Real-time WebSocket subscription for live chat & polls
  useEffect(() => {
    let ws: WebSocket | null = null;
    try {
      ws = new WebSocket(WS_URL);
      ws.onmessage = (ev) => {
        try {
          const parsed = JSON.parse(ev.data);
          if (parsed.event === 'chat:message') {
            if (activeChat && parsed.payload.chatId === activeChat.id) {
              loadMessages(activeChat.id);
            }
            apiRequest<{ chats: ChatSummary[] }>('/chats').then((r) => setChats(r.chats));
          } else if (parsed.event === 'chat:reaction') {
            if (activeChat) loadMessages(activeChat.id);
          } else if (parsed.event === 'poll:update' || parsed.event === 'announcement:new') {
            apiRequest<any>('/polls').then((p) => {
              setPolls(p.polls);
              setAnnouncements(p.announcements);
            });
          }
        } catch {
          // ignore
        }
      };
    } catch {
      // ignore WS failure
    }
    return () => ws?.close();
  }, [activeChat?.id]);

  const createLfPost = async () => {
    if (!lfTitle.trim() || !lfLoc.trim()) return;
    await apiRequest('/lost-found', {
      method: 'POST',
      body: {
        type: lfType,
        title: lfTitle.trim(),
        category: lfCat,
        location: lfLoc.trim(),
        verificationPrompt: lfType === 'found' ? lfPrompt.trim() : '',
      },
    });
    setNewLfOpen(false);
    setLfTitle('');
    setLfLoc('');
    setLfPrompt('');
    await loadAll();
  };

  const submitClaim = async () => {
    if (!claimPost || !claimAnswer.trim()) return;
    await apiRequest(`/lost-found/${claimPost.id}/claim`, {
      method: 'POST',
      body: { answer: claimAnswer.trim() },
    });
    setClaimPost(null);
    setClaimAnswer('');
    setToast('Verification answer sent securely to finder!');
    await loadAll();
  };

  const approveClaim = async (claimId: number) => {
    const res = await apiRequest<{ chatId: number }>(`/lost-found/claims/${claimId}/approve`, {
      method: 'POST',
    });
    setToast('Match approved! 1:1 Handover chat opened.');
    await loadAll();
    setSub('chat');
    const cList = await apiRequest<{ chats: ChatSummary[] }>('/chats');
    const target = cList.chats.find((c) => c.id === res.chatId);
    if (target) {
      setActiveChat(target);
      await loadMessages(target.id);
    }
  };

  const sendMessage = async () => {
    if (!activeChat || !chatInput.trim()) return;
    await apiRequest(`/chats/${activeChat.id}/messages`, {
      method: 'POST',
      body: { content: chatInput.trim(), replyToText: replyQuote },
    });
    setChatInput('');
    setReplyQuote('');
    await loadMessages(activeChat.id);
  };

  const reactMessage = async (msgId: number, emoji: string) => {
    await apiRequest(`/messages/${msgId}/react`, { method: 'POST', body: { emoji } });
    if (activeChat) await loadMessages(activeChat.id);
  };

  const toggleMute = async (chatId: number) => {
    await apiRequest(`/chats/${chatId}/mute`, { method: 'POST' });
    await loadAll();
  };

  const submitGymApp = async () => {
    if (!medicalAck) {
      setToast('Please confirm the medical declaration first.');
      return;
    }
    await apiRequest('/gym/apply', {
      method: 'POST',
      body: { slot: gymSlot, plan: gymPlan, medicalAck: true, receiptRef: gymReceipt },
    });
    setToast('Gym application submitted for Facility Admin review!');
    await loadAll();
  };

  const reviewGym = async (id: number, decision: 'approved' | 'rejected') => {
    await apiRequest(`/gym/${id}/review`, { method: 'POST', body: { decision } });
    await loadAll();
  };

  const votePoll = async (pollId: number, optionIndex: number) => {
    await apiRequest(`/polls/${pollId}/vote`, { method: 'POST', body: { optionIndex } });
    await loadAll();
  };

  const publishLiveAnnouncement = async () => {
    if (!newAnn.trim()) return;
    await apiRequest('/announcements', {
      method: 'POST',
      body: { clubName: `${user.name} (Live Mode)`, message: newAnn.trim(), severity: 'urgent' },
    });
    setNewAnn('');
    await loadAll();
  };

  const publishPoll = async () => {
    if (!newPollQ.trim()) return;
    const opts = newPollOpts.split(',').map((s) => s.trim()).filter(Boolean);
    if (opts.length < 2) return;
    await apiRequest('/polls', { method: 'POST', body: { question: newPollQ.trim(), options: opts } });
    setNewPollQ('');
    await loadAll();
  };

  const shownLf = lfFilter === 'all' ? lfPosts : lfPosts.filter((p) => p.type === lfFilter);
  const isClubAdmin = user.role === 'club_admin' || user.role === 'moderator';
  const isGymAdmin = user.role === 'gym_admin' || user.role === 'moderator';

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <View style={styles.header}>
        <View>
          <Text style={styles.overline}>CAMPUS SERVICES & REAL-TIME</Text>
          <TextStagger text="Explore & Utilities" style={styles.screenTitle} staggerMs={120} durationMs={260} />
        </View>
        {sub === 'lost' && (
          <Pressable onPress={() => setNewLfOpen(true)} style={styles.addBtn}>
            <Plus size={15} color="#FFFFFF" />
            <Text style={styles.addBtnText}>Post Item</Text>
          </Pressable>
        )}
      </View>

      {toast && (
        <Pressable onPress={() => setToast(null)} style={styles.toast}>
          <Text style={styles.toastText}>{toast}</Text>
        </Pressable>
      )}

      {/* 4 Sub-tabs */}
      <View style={styles.segmentWrap}>
        {(
          [
            ['lost', 'Lost&Found'],
            ['chat', 'Messages'],
            ['gym', 'Gym Pass'],
            ['polls', 'Live Polls'],
          ] as const
        ).map(([key, label]) => {
          const active = sub === key;
          return (
            <Pressable
              key={key}
              onPress={() => {
                setSub(key);
                if (key !== 'chat') setActiveChat(null);
              }}
              style={[styles.segmentBtn, active && styles.segmentBtnActive]}
            >
              <Text style={[styles.segmentText, active && styles.segmentTextActive]}>{label}</Text>
            </Pressable>
          );
        })}
      </View>

      {/* 1. LOST & FOUND */}
      {sub === 'lost' && (
        <View style={{ gap: 12 }}>
          <View style={{ flexDirection: 'row', gap: 8 }}>
            {(['all', 'found', 'lost'] as const).map((f) => (
              <Pressable
                key={f}
                onPress={() => setLfFilter(f)}
                style={[styles.pill, lfFilter === f && styles.pillActive]}
              >
                <Text style={[styles.pillText, lfFilter === f && { color: '#FFFFFF' }]}>
                  {f.toUpperCase()}
                </Text>
              </Pressable>
            ))}
          </View>

          {shownLf.map((post, idx) => {
            const isFound = post.type === 'found';
            return (
              <AnimatedEntrance key={post.id} delay={idx * 65}>
                <View style={[styles.card, shadows.card]}>
                  <View style={styles.rowBetween}>
                    <View
                      style={[
                        styles.badge,
                        { backgroundColor: isFound ? colors.accentPeachSoft : colors.accentRoseSoft },
                      ]}
                    >
                      <Text
                        style={[
                          styles.badgeText,
                          { color: isFound ? colors.accentPeach : colors.accentRose },
                        ]}
                      >
                        {post.type.toUpperCase()} • {post.category}
                      </Text>
                    </View>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                      <Text style={[styles.statusBadge, post.status === 'resolved' && { color: colors.accentMint }]}>
                        {post.status.toUpperCase()}
                      </Text>
                      <Pressable
                        onPress={() =>
                          setReportTarget({ targetType: 'lost_found', targetId: post.id, label: post.title })
                        }
                      >
                        <ShieldAlert size={15} color={colors.textMuted} />
                      </Pressable>
                    </View>
                  </View>

                  <Text style={styles.itemTitle}>{post.title}</Text>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
                    <MapPin size={13} color={colors.textSecondary} />
                    <Text style={styles.metaText}>
                      {post.location} • {post.eventTime}
                    </Text>
                  </View>
                  {post.description ? <Text style={styles.descText}>{post.description}</Text> : null}

                  {post.hasVerification && post.status === 'open' && !post.isOwner && (
                    <View style={styles.verifyRow}>
                      <Lock size={13} color={colors.accentPeach} />
                      <Text style={styles.verifyText}>
                        Protected by Hidden Verification Question
                      </Text>
                    </View>
                  )}

                  {post.status === 'open' && !post.isOwner && !post.myClaim && (
                    <Pressable
                      onPress={() => {
                        setClaimAnswer('');
                        setClaimPost(post);
                      }}
                      style={styles.peachBtn}
                    >
                      <Search size={14} color="#FFFFFF" />
                      <Text style={styles.peachBtnText}>
                        {isFound ? 'Verify Ownership & Claim' : 'I Found This Item'}
                      </Text>
                    </Pressable>
                  )}

                  {post.myClaim && (
                    <Text style={styles.claimStatus}>
                      Your Claim Status: {post.myClaim.status.toUpperCase()}
                    </Text>
                  )}

                  {post.isOwner && post.claims.length > 0 && (
                    <View style={styles.claimsBox}>
                      <Text style={styles.miniLabel}>INCOMING VERIFICATION CLAIMS ({post.claims.length})</Text>
                      {post.claims.map((c) => (
                        <View key={c.id} style={styles.claimItem}>
                          <Text style={styles.claimWho}>
                            {c.claimantName} ({c.claimantRegNo})
                          </Text>
                          <Text style={styles.claimAns}>Answer: "{c.answer}"</Text>
                          {c.status === 'pending' && (
                            <Pressable onPress={() => approveClaim(c.id)} style={styles.approveBtn}>
                              <Text style={styles.approveBtnText}>Approve Match & Open 1:1 Chat</Text>
                            </Pressable>
                          )}
                        </View>
                      ))}
                    </View>
                  )}
                </View>
              </AnimatedEntrance>
            );
          })}
        </View>
      )}

      {/* 2. MESSAGES (LUMINA-STYLE REAL-TIME CHAT) */}
      {sub === 'chat' && !activeChat && (
        <View style={{ gap: 10 }}>
          {chats.map((c, idx) => (
            <AnimatedEntrance key={c.id} delay={idx * 55}>
              <Pressable
                onPress={() => {
                  setActiveChat(c);
                  loadMessages(c.id);
                }}
                style={[styles.card, shadows.card, { flexDirection: 'row', alignItems: 'center', gap: 12 }]}
              >
                <View
                  style={[
                    styles.chatAvatar,
                    { backgroundColor: c.type === 'group' ? colors.accentVioletSoft : colors.accentBlueSoft },
                  ]}
                >
                  <MessageCircle size={18} color={c.type === 'group' ? colors.accentViolet : colors.accentBlue} />
                </View>
                <View style={{ flex: 1 }}>
                  <View style={styles.rowBetween}>
                    <Text style={styles.chatTitle}>{c.title}</Text>
                    <Text style={styles.chatTag}>{c.type === 'group' ? `${c.memberCount} members` : '1:1 DM'}</Text>
                  </View>
                  <Text style={styles.chatPreview} numberOfLines={1}>
                    {c.lastMessage}
                  </Text>
                </View>
                <Pressable onPress={() => toggleMute(c.id)} style={{ padding: 6 }}>
                  <BellOff size={15} color={c.muted ? colors.accentRose : colors.textMuted} />
                </Pressable>
              </Pressable>
            </AnimatedEntrance>
          ))}
        </View>
      )}

      {sub === 'chat' && activeChat && (
        <View style={[styles.card, shadows.card, { gap: 10 }]}>
          <View style={styles.rowBetween}>
            <Pressable onPress={() => setActiveChat(null)} style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
              <ArrowLeft size={18} color={colors.textPrimary} />
              <Text style={styles.chatTitle}>{activeChat.title}</Text>
            </Pressable>
            <Text style={styles.chatTag}>{activeChat.type.toUpperCase()}</Text>
          </View>

          <View style={styles.messagesList}>
            {messages.map((m) => (
              <View key={m.id} style={[styles.msgBubble, m.isMine ? styles.msgMine : styles.msgOther]}>
                <View style={styles.rowBetween}>
                  <Text style={[styles.msgSender, m.isMine && { color: colors.accentMintSoft }]}>
                    {m.senderName}
                  </Text>
                  <View style={{ flexDirection: 'row', gap: 8 }}>
                    <Pressable onPress={() => setReplyQuote(m.content)}>
                      <Reply size={12} color={m.isMine ? '#CBD5E1' : colors.textMuted} />
                    </Pressable>
                    {!m.isMine && (
                      <Pressable
                        onPress={() =>
                          setReportTarget({ targetType: 'message', targetId: m.id, label: m.content.slice(0, 30) })
                        }
                      >
                        <ShieldAlert size={12} color={colors.textMuted} />
                      </Pressable>
                    )}
                  </View>
                </View>
                {m.replyToText ? (
                  <Text style={[styles.quoteText, m.isMine && { color: '#CBD5E1' }]} numberOfLines={1}>
                    ↳ {m.replyToText}
                  </Text>
                ) : null}
                <Text style={[styles.msgBody, m.isMine && { color: '#FFFFFF' }]}>{m.content}</Text>
                <View style={{ flexDirection: 'row', gap: 6, marginTop: 4, flexWrap: 'wrap' }}>
                  {Object.entries(m.reactions || {}).map(([em, cnt]) => (
                    <Pressable key={em} onPress={() => reactMessage(m.id, em)} style={styles.rxPill}>
                      <Text style={styles.rxText}>
                        {em} {cnt}
                      </Text>
                    </Pressable>
                  ))}
                  <Pressable onPress={() => reactMessage(m.id, '❤️')} style={styles.rxPill}>
                    <Text style={styles.rxText}>+ ❤️</Text>
                  </Pressable>
                </View>
              </View>
            ))}
          </View>

          {replyQuote ? (
            <View style={styles.replyBanner}>
              <Text style={styles.metaText} numberOfLines={1}>
                Replying to: {replyQuote}
              </Text>
              <Pressable onPress={() => setReplyQuote('')}>
                <X size={14} color={colors.textSecondary} />
              </Pressable>
            </View>
          ) : null}

          <View style={{ flexDirection: 'row', gap: 8 }}>
            <TextInput
              value={chatInput}
              onChangeText={setChatInput}
              placeholder="Message campus group..."
              placeholderTextColor={colors.textMuted}
              style={[styles.input, { flex: 1 }]}
            />
            <Pressable onPress={sendMessage} style={styles.sendCircle}>
              <Send size={16} color="#FFFFFF" />
            </Pressable>
          </View>
        </View>
      )}

      {/* 3. GYM MEMBERSHIPS & 3D FLIP PASS */}
      {sub === 'gym' && gym && (
        <View style={{ gap: 14 }}>
          {gym.myApplication?.status === 'approved' && gym.myApplication.qr_token && (
            <FlipCard3D
              height={196}
              front={
                <View style={[styles.gymPassFront, shadows.hero]}>
                  <View style={styles.rowBetween}>
                    <Text style={styles.passOverline}>DIGITAL CAMPUS GYM PASS</Text>
                    <View style={styles.activeBadge}>
                      <Text style={styles.activeBadgeText}>ACTIVE • TAP TO FLIP 3D</Text>
                    </View>
                  </View>
                  <Text style={styles.passName}>
                    {user.name} • {user.regNo}
                  </Text>
                  <Text style={styles.passMeta}>
                    {gym.myApplication.slot} • {gym.myApplication.plan}
                  </Text>
                  <View style={styles.tokenBar}>
                    <Text style={styles.tokenText}>{gym.myApplication.qr_token}</Text>
                  </View>
                </View>
              }
              back={
                <View style={[styles.gymPassBack, shadows.hero]}>
                  <QRMatrixSvg token={gym.myApplication.qr_token} size={108} />
                  <View style={{ flex: 1, gap: 4 }}>
                    <Text style={[styles.passOverline, { color: colors.accentMintSoft }]}>TURNSTILE QR VERIFIED</Text>
                    <Text style={{ fontFamily: fonts.bold, fontSize: 15, color: '#FFFFFF' }}>
                      Main Campus Gym
                    </Text>
                    <Text style={{ fontFamily: fonts.medium, fontSize: 11, color: '#E2E8F0' }}>
                      Valid .edu member • Tap to flip back
                    </Text>
                  </View>
                </View>
              }
            />
          )}

          <View style={[styles.card, shadows.card]}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
              <Dumbbell size={16} color={colors.accentViolet} />
              <Text style={styles.cardTitle}>Campus Gym Slot Capacities</Text>
            </View>
            {gym.slots.map((s) => {
              const pct = Math.round((s.occupied / s.capacity) * 100);
              return (
                <View key={s.id} style={{ gap: 4 }}>
                  <View style={styles.rowBetween}>
                    <Text style={styles.metaText}>{s.label}</Text>
                    <Text style={styles.capMono}>
                      {s.occupied}/{s.capacity}
                    </Text>
                  </View>
                  <View style={styles.barTrack}>
                    <View style={[styles.barFill, { width: `${pct}%` }]} />
                  </View>
                </View>
              );
            })}
          </View>

          <View style={[styles.card, shadows.card]}>
            <Text style={styles.cardTitle}>Apply for Membership</Text>
            <Text style={styles.miniLabel}>PREFERRED SLOT</Text>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
              {gym.slots.map((s) => (
                <Pressable
                  key={s.id}
                  onPress={() => setGymSlot(s.label)}
                  style={[styles.pill, gymSlot === s.label && styles.pillActive]}
                >
                  <Text style={[styles.pillText, gymSlot === s.label && { color: '#FFFFFF' }]}>
                    {s.label.split(' ')[0]}
                  </Text>
                </Pressable>
              ))}
            </View>

            <Text style={styles.miniLabel}>DURATION & FEE</Text>
            <View style={{ flexDirection: 'row', gap: 8 }}>
              {gym.plans.map((p) => (
                <Pressable
                  key={p.id}
                  onPress={() => setGymPlan(p.label)}
                  style={[styles.pill, { flex: 1, alignItems: 'center' }, gymPlan === p.label && styles.pillActive]}
                >
                  <Text style={[styles.pillText, gymPlan === p.label && { color: '#FFFFFF' }]}>{p.label}</Text>
                </Pressable>
              ))}
            </View>

            <TextInput
              value={gymReceipt}
              onChangeText={setGymReceipt}
              placeholder="UPI / Fee Receipt Reference"
              placeholderTextColor={colors.textMuted}
              style={styles.input}
            />

            <Pressable onPress={() => setMedicalAck(!medicalAck)} style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              <CheckCircle2 size={16} color={medicalAck ? colors.accentMint : colors.textMuted} />
              <Text style={styles.metaText}>I confirm medical fitness for campus gym usage.</Text>
            </Pressable>

            <Pressable onPress={submitGymApp} style={styles.primaryBtn}>
              <Text style={styles.primaryBtnText}>
                {gym.myApplication ? `Re-Apply (Current: ${gym.myApplication.status.toUpperCase()})` : 'Submit Gym Form'}
              </Text>
            </Pressable>
          </View>

          {isGymAdmin && gym.adminApplications.length > 0 && (
            <View style={[styles.card, shadows.card]}>
              <Text style={styles.cardTitle}>Facility Admin Approval Queue</Text>
              {gym.adminApplications.map((app) => (
                <View key={app.id} style={styles.claimItem}>
                  <Text style={styles.claimWho}>
                    {app.name} ({app.reg_no}) • {app.status.toUpperCase()}
                  </Text>
                  <Text style={styles.metaText}>
                    {app.slot} • {app.plan} • {app.receipt_ref}
                  </Text>
                  {app.status === 'pending' && (
                    <View style={{ flexDirection: 'row', gap: 8, marginTop: 4 }}>
                      <Pressable onPress={() => reviewGym(app.id, 'approved')} style={[styles.approveBtn, { flex: 1 }]}>
                        <Text style={styles.approveBtnText}>Approve & Issue QR</Text>
                      </Pressable>
                      <Pressable
                        onPress={() => reviewGym(app.id, 'rejected')}
                        style={[styles.approveBtn, { flex: 1, backgroundColor: colors.accentRose }]}
                      >
                        <Text style={styles.approveBtnText}>Reject</Text>
                      </Pressable>
                    </View>
                  )}
                </View>
              ))}
            </View>
          )}
        </View>
      )}

      {/* 4. LIVE POLLS & LIVE EVENT MODE */}
      {sub === 'polls' && (
        <View style={{ gap: 12 }}>
          <View style={[styles.card, shadows.card]}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
              <Radio size={15} color={colors.accentRose} />
              <Text style={styles.cardTitle}>Live Event Mode Updates</Text>
            </View>
            {announcements.map((a) => (
              <View key={a.id} style={styles.annBox}>
                <Text style={styles.annClub}>{a.club_name}</Text>
                <Text style={styles.descText}>{a.message}</Text>
              </View>
            ))}
            {isClubAdmin && (
              <View style={{ flexDirection: 'row', gap: 8 }}>
                <TextInput
                  value={newAnn}
                  onChangeText={setNewAnn}
                  placeholder="Push live update (e.g. Room changed to SJT 402)..."
                  placeholderTextColor={colors.textMuted}
                  style={[styles.input, { flex: 1 }]}
                />
                <Pressable onPress={publishLiveAnnouncement} style={styles.sendCircle}>
                  <Send size={15} color="#FFFFFF" />
                </Pressable>
              </View>
            )}
          </View>

          {polls.map((poll) => (
            <View key={poll.id} style={[styles.card, shadows.card]}>
              <View style={styles.rowBetween}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                  <Vote size={15} color={colors.accentViolet} />
                  <Text style={styles.clubLabel}>{poll.clubName}</Text>
                </View>
                <Text style={styles.metaText}>{poll.totalVotes} votes</Text>
              </View>
              <Text style={styles.itemTitle}>{poll.question}</Text>
              {poll.options.map((opt, idx) => {
                const cnt = poll.counts[idx] || 0;
                const pct = poll.totalVotes > 0 ? Math.round((cnt / poll.totalVotes) * 100) : 0;
                const voted = poll.myVoteIndex === idx;
                return (
                  <Pressable
                    key={idx}
                    onPress={() => votePoll(poll.id, idx)}
                    style={[styles.pollOpt, voted && styles.pollOptActive]}
                  >
                    <View style={[styles.pollFill, { width: `${pct}%` }]} />
                    <View style={[styles.rowBetween, { zIndex: 2 }]}>
                      <Text style={[styles.pollText, voted && { fontFamily: fonts.bold, color: colors.accentViolet }]}>
                        {voted ? '✓ ' : ''}
                        {opt}
                      </Text>
                      <Text style={styles.capMono}>{pct}%</Text>
                    </View>
                  </Pressable>
                );
              })}
            </View>
          ))}

          {isClubAdmin && (
            <View style={[styles.card, shadows.card]}>
              <Text style={styles.cardTitle}>Launch Live Club Poll</Text>
              <TextInput
                value={newPollQ}
                onChangeText={setNewPollQ}
                placeholder="Poll Question..."
                placeholderTextColor={colors.textMuted}
                style={styles.input}
              />
              <TextInput
                value={newPollOpts}
                onChangeText={setNewPollOpts}
                placeholder="Comma-separated options"
                placeholderTextColor={colors.textMuted}
                style={styles.input}
              />
              <Pressable onPress={publishPoll} style={styles.primaryBtn}>
                <Text style={styles.primaryBtnText}>Publish Live Poll</Text>
              </Pressable>
            </View>
          )}
        </View>
      )}

      {/* New Lost & Found Modal */}
      <Modal visible={newLfOpen} transparent animationType="slide" onRequestClose={() => setNewLfOpen(false)}>
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <View style={styles.rowBetween}>
              <Text style={styles.modalTitle}>Post Lost or Found Item</Text>
              <Pressable onPress={() => setNewLfOpen(false)}>
                <X size={20} color={colors.textSecondary} />
              </Pressable>
            </View>
            <View style={{ flexDirection: 'row', gap: 8 }}>
              {(['found', 'lost'] as const).map((t) => (
                <Pressable key={t} onPress={() => setLfType(t)} style={[styles.pill, lfType === t && styles.pillActive]}>
                  <Text style={[styles.pillText, lfType === t && { color: '#FFFFFF' }]}>{t.toUpperCase()}</Text>
                </Pressable>
              ))}
            </View>
            <TextInput value={lfTitle} onChangeText={setLfTitle} placeholder="Item Name (e.g., Silver MacBook Charger)" placeholderTextColor={colors.textMuted} style={styles.input} />
            <TextInput value={lfCat} onChangeText={setLfCat} placeholder="Category (ID Card, Electronics, Keys, Bottle)" placeholderTextColor={colors.textMuted} style={styles.input} />
            <TextInput value={lfLoc} onChangeText={setLfLoc} placeholder="Campus Location (e.g., SJT 308)" placeholderTextColor={colors.textMuted} style={styles.input} />
            {lfType === 'found' && (
              <TextInput
                value={lfPrompt}
                onChangeText={setLfPrompt}
                placeholder="Hidden Verification Question (e.g., Last 4 digits of ID?)"
                placeholderTextColor={colors.textMuted}
                style={styles.input}
              />
            )}
            <Pressable onPress={createLfPost} style={styles.primaryBtn}>
              <Text style={styles.primaryBtnText}>Publish Item</Text>
            </Pressable>
          </View>
        </View>
      </Modal>

      {/* Claim Verification Modal */}
      <Modal visible={Boolean(claimPost)} transparent animationType="fade" onRequestClose={() => setClaimPost(null)}>
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <View style={styles.rowBetween}>
              <Text style={styles.modalTitle}>Anti-Fraud Verification</Text>
              <Pressable onPress={() => setClaimPost(null)}>
                <X size={20} color={colors.textSecondary} />
              </Pressable>
            </View>
            <Text style={styles.itemTitle}>{claimPost?.title}</Text>
            <View style={styles.verifyRow}>
              <Lock size={14} color={colors.accentPeach} />
              <Text style={styles.verifyText}>
                {claimPost?.verificationPrompt || 'Describe an identifying detail only the owner knows'}
              </Text>
            </View>
            <TextInput
              value={claimAnswer}
              onChangeText={setClaimAnswer}
              placeholder="Your private verification answer..."
              placeholderTextColor={colors.textMuted}
              style={styles.input}
            />
            <Pressable onPress={submitClaim} style={styles.peachBtn}>
              <Text style={styles.peachBtnText}>Submit Verification Answer</Text>
            </Pressable>
          </View>
        </View>
      </Modal>

      <ReportModal
        visible={Boolean(reportTarget)}
        target={reportTarget}
        onClose={() => setReportTarget(null)}
        onReported={(res) => {
          setToast(res.autoShielded ? 'Auto-Shielded! Item hidden for moderation.' : 'Report submitted.');
          loadAll();
        }}
      />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bgCanvas },
  content: { padding: 20, paddingTop: 22, paddingBottom: 32, gap: 14 },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  overline: { fontFamily: fonts.bold, fontSize: 10, letterSpacing: 0.9, color: colors.accentPeach },
  screenTitle: { fontFamily: fonts.bold, fontSize: 21, color: colors.textPrimary },
  addBtn: { flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: colors.accentPeach, paddingHorizontal: 12, paddingVertical: 8, borderRadius: 999 },
  addBtnText: { fontFamily: fonts.bold, fontSize: 12, color: '#FFFFFF' },
  toast: { backgroundColor: colors.bgNavy, padding: 11, borderRadius: radii.sm },
  toastText: { fontFamily: fonts.semiBold, fontSize: 12, color: colors.accentMint },
  segmentWrap: { flexDirection: 'row', backgroundColor: colors.bgSurface, padding: 4, borderRadius: radii.md, borderWidth: 1, borderColor: colors.borderSubtle },
  segmentBtn: { flex: 1, paddingVertical: 8, borderRadius: radii.sm, alignItems: 'center' },
  segmentBtnActive: { backgroundColor: colors.bgNavy },
  segmentText: { fontFamily: fonts.semiBold, fontSize: 11, color: colors.textSecondary },
  segmentTextActive: { color: '#FFFFFF', fontFamily: fonts.bold },
  pill: { paddingHorizontal: 12, paddingVertical: 7, borderRadius: 999, backgroundColor: colors.bgSurface, borderWidth: 1, borderColor: colors.borderSubtle },
  pillActive: { backgroundColor: colors.bgNavy, borderColor: colors.bgNavy },
  pillText: { fontFamily: fonts.bold, fontSize: 11, color: colors.textSecondary },
  card: { backgroundColor: colors.bgSurface, borderRadius: radii.md, borderWidth: 1, borderColor: colors.borderSubtle, padding: 15, gap: 9 },
  cardTitle: { fontFamily: fonts.bold, fontSize: 15, color: colors.textPrimary },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 6 },
  badge: { paddingHorizontal: 9, paddingVertical: 4, borderRadius: 999 },
  badgeText: { fontFamily: fonts.bold, fontSize: 10, letterSpacing: 0.6 },
  statusBadge: { fontFamily: fonts.monoBold, fontSize: 10, color: colors.textSecondary },
  itemTitle: { fontFamily: fonts.bold, fontSize: 15, color: colors.textPrimary },
  metaText: { fontFamily: fonts.medium, fontSize: 12, color: colors.textSecondary },
  descText: { fontFamily: fonts.regular, fontSize: 13, color: colors.textPrimary, lineHeight: 18 },
  verifyRow: { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: colors.accentPeachSoft, padding: 9, borderRadius: radii.sm },
  verifyText: { flex: 1, fontFamily: fonts.semiBold, fontSize: 12, color: colors.accentPeach },
  peachBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, backgroundColor: colors.accentPeach, paddingVertical: 10, borderRadius: radii.sm },
  peachBtnText: { fontFamily: fonts.bold, fontSize: 12, color: '#FFFFFF' },
  claimStatus: { fontFamily: fonts.bold, fontSize: 12, color: colors.accentMint },
  claimsBox: { backgroundColor: colors.bgCanvas, padding: 10, borderRadius: radii.sm, gap: 6 },
  miniLabel: { fontFamily: fonts.bold, fontSize: 10, letterSpacing: 0.7, color: colors.textSecondary },
  claimItem: { backgroundColor: colors.bgSurface, padding: 10, borderRadius: radii.sm, borderWidth: 1, borderColor: colors.borderSubtle, gap: 4 },
  claimWho: { fontFamily: fonts.bold, fontSize: 12, color: colors.textPrimary },
  claimAns: { fontFamily: fonts.medium, fontSize: 12, color: colors.textSecondary },
  approveBtn: { backgroundColor: colors.accentMint, paddingVertical: 8, borderRadius: radii.sm, alignItems: 'center', marginTop: 4 },
  approveBtnText: { fontFamily: fonts.bold, fontSize: 12, color: '#FFFFFF' },
  chatAvatar: { width: 42, height: 42, borderRadius: 21, alignItems: 'center', justifyContent: 'center' },
  chatTitle: { fontFamily: fonts.bold, fontSize: 14, color: colors.textPrimary },
  chatTag: { fontFamily: fonts.monoBold, fontSize: 10, color: colors.accentBlue },
  chatPreview: { fontFamily: fonts.medium, fontSize: 12, color: colors.textSecondary, marginTop: 2 },
  messagesList: { gap: 8, maxHeight: 360 },
  msgBubble: { padding: 11, borderRadius: radii.md, gap: 4, maxWidth: '88%' },
  msgMine: { alignSelf: 'flex-end', backgroundColor: colors.bgNavy },
  msgOther: { alignSelf: 'flex-start', backgroundColor: colors.bgCanvas },
  msgSender: { fontFamily: fonts.bold, fontSize: 11, color: colors.accentViolet },
  quoteText: { fontFamily: fonts.medium, fontSize: 11, color: colors.textSecondary, fontStyle: 'italic' },
  msgBody: { fontFamily: fonts.regular, fontSize: 13, color: colors.textPrimary },
  rxPill: { backgroundColor: 'rgba(255,255,255,0.85)', paddingHorizontal: 7, paddingVertical: 2, borderRadius: 999 },
  rxText: { fontFamily: fonts.medium, fontSize: 11, color: colors.textPrimary },
  replyBanner: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', backgroundColor: colors.bgCanvas, padding: 8, borderRadius: 8 },
  input: { backgroundColor: colors.bgCanvas, borderWidth: 1, borderColor: colors.borderSubtle, borderRadius: radii.sm, paddingHorizontal: 12, paddingVertical: 10, fontFamily: fonts.regular, fontSize: 13, color: colors.textPrimary },
  sendCircle: { width: 40, height: 40, borderRadius: 20, backgroundColor: colors.accentViolet, alignItems: 'center', justifyContent: 'center' },
  gymPassFront: { flex: 1, backgroundColor: colors.bgNavy, borderRadius: radii.lg, padding: 18, justifyContent: 'space-between' },
  gymPassBack: { flex: 1, backgroundColor: colors.accentViolet, borderRadius: radii.lg, padding: 18, flexDirection: 'row', alignItems: 'center', gap: 14 },
  passOverline: { fontFamily: fonts.bold, fontSize: 10, letterSpacing: 0.8, color: colors.accentMint },
  activeBadge: { backgroundColor: colors.bgNavyElevated, paddingHorizontal: 9, paddingVertical: 4, borderRadius: 999 },
  activeBadgeText: { fontFamily: fonts.monoBold, fontSize: 10, color: '#FFFFFF' },
  passName: { fontFamily: fonts.bold, fontSize: 19, color: '#FFFFFF' },
  passMeta: { fontFamily: fonts.medium, fontSize: 12, color: colors.textMuted },
  tokenBar: { backgroundColor: colors.accentViolet, paddingHorizontal: 12, paddingVertical: 7, borderRadius: radii.sm, alignSelf: 'flex-start' },
  tokenText: { fontFamily: fonts.monoBold, fontSize: 12, color: '#FFFFFF' },
  capMono: { fontFamily: fonts.monoBold, fontSize: 12, color: colors.textPrimary },
  barTrack: { height: 8, backgroundColor: colors.bgCanvas, borderRadius: 4, overflow: 'hidden' },
  barFill: { height: 8, backgroundColor: colors.accentViolet, borderRadius: 4 },
  primaryBtn: { backgroundColor: colors.accentViolet, borderRadius: radii.sm, paddingVertical: 11, alignItems: 'center' },
  primaryBtnText: { fontFamily: fonts.bold, fontSize: 13, color: '#FFFFFF' },
  annBox: { backgroundColor: colors.accentRoseSoft, padding: 10, borderRadius: radii.sm, gap: 2 },
  annClub: { fontFamily: fonts.bold, fontSize: 11, color: colors.accentRose },
  clubLabel: { fontFamily: fonts.bold, fontSize: 11, color: colors.accentViolet },
  pollOpt: { backgroundColor: colors.bgCanvas, borderRadius: radii.sm, padding: 11, borderWidth: 1, borderColor: colors.borderSubtle, overflow: 'hidden', position: 'relative' },
  pollOptActive: { borderColor: colors.accentViolet },
  pollFill: { position: 'absolute', left: 0, top: 0, bottom: 0, backgroundColor: colors.accentVioletSoft },
  pollText: { fontFamily: fonts.medium, fontSize: 13, color: colors.textPrimary },
  modalBackdrop: { flex: 1, backgroundColor: 'rgba(15, 23, 42, 0.58)', justifyContent: 'center', alignItems: 'center', padding: 20 },
  modalCard: { width: '100%', maxWidth: 400, backgroundColor: colors.bgSurface, borderRadius: radii.lg, padding: 18, gap: 11 },
  modalTitle: { fontFamily: fonts.bold, fontSize: 16, color: colors.textPrimary },
});
