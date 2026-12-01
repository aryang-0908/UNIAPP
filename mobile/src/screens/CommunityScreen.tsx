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
  Calendar,
  CheckCircle2,
  Clock,
  Code2,
  Download,
  MapPin,
  MessageCircle,
  Plus,
  QrCode,
  Sparkles,
  Trophy,
  Users,
  X,
} from 'lucide-react-native';
import { apiRequest, UserProfile } from '../api/client';
import { AnimatedEntrance, QRMatrixSvg, TextStagger } from '../components/MotionPrimitives';
import { colors, fonts, radii, shadows } from '../theme/tokens';

interface EventItem {
  id: number;
  clubName: string;
  clubVerified: string;
  title: string;
  type: 'event' | 'hackathon';
  startAt: string;
  regDeadline: string | null;
  teamDeadline: string | null;
  venue: string;
  capacity: number;
  registeredCount: number;
  tags: string[];
  prizePool: string;
  beginnerFriendly: boolean;
  domain: string;
  formSchema: Array<{ id: string; label: string; type: string; options?: string[]; placeholder?: string }>;
  myRegistration: { id: number; qrToken: string; checkedIn: boolean } | null;
  lftPosts: Array<{
    id: number;
    userId: number;
    userName: string;
    userBranch: string;
    skills: string[];
    pitch: string;
  }>;
}

function countdownLabel(iso: string | null) {
  if (!iso) return 'Open';
  const diff = new Date(iso).getTime() - Date.now();
  if (diff <= 0) return 'Live Now';
  const hrs = Math.floor(diff / 3600000);
  const mins = Math.floor((diff % 3600000) / 60000);
  return `${hrs}h ${mins}m left`;
}

export function CommunityScreen({
  user,
  initialSub = 'ffcs',
  onOpenChat,
}: {
  user: UserProfile;
  initialSub?: string;
  onOpenChat: (chatId: number) => void;
}) {
  const [sub, setSub] = useState<'ffcs' | 'events' | 'hackathons'>(
    initialSub === 'events' || initialSub === 'hackathons' ? initialSub : 'ffcs'
  );

  useEffect(() => {
    if (initialSub === 'events' || initialSub === 'hackathons' || initialSub === 'ffcs') {
      setSub(initialSub);
    }
  }, [initialSub]);

  // FFCS State
  const [ffcs, setFfcs] = useState<{
    catalog: Array<{ slot: string; defaultCourse: string; defaultVenue: string }>;
    mySlots: Array<{ slot: string; course: string; venue: string }>;
    friends: Array<{ id: number; name: string; branch: string; selected: boolean }>;
    freeWindows: Array<{ label: string; members: string[] }>;
    overlaps: Array<{ slot: string; course: string; venue: string; members: Array<{ name: string }>; includesSelf: boolean }>;
  } | null>(null);
  const [selectedFriends, setSelectedFriends] = useState<number[]>([2, 3]);
  const [rawFfcsText, setRawFfcsText] = useState('');
  const [ffcsBanner, setFfcsBanner] = useState<string | null>(null);

  // Events & Hackathons State
  const [events, setEvents] = useState<EventItem[]>([]);
  const [hackFilter, setHackFilter] = useState<'All' | 'Ongoing' | 'Cash Prize' | 'Beginner-Friendly' | 'AI' | 'Hardware'>('All');
  const [regModalEvent, setRegModalEvent] = useState<EventItem | null>(null);
  const [formAnswers, setFormAnswers] = useState<Record<string, string>>({});
  const [qrTicket, setQrTicket] = useState<{ title: string; venue: string; token: string } | null>(null);
  const [lftEventId, setLftEventId] = useState<number | null>(null);
  const [lftSkills, setLftSkills] = useState('React Native, TypeScript, UI/UX');
  const [lftPitch, setLftPitch] = useState('');

  // Club Admin modals
  const [createEventOpen, setCreateEventOpen] = useState(false);
  const [newEvTitle, setNewEvTitle] = useState('');
  const [newEvVenue, setNewEvVenue] = useState('SJT 308');
  const [newEvType, setNewEvType] = useState<'event' | 'hackathon'>('event');
  const [newEvFields, setNewEvFields] = useState<Array<{ id: string; label: string; type: 'text' | 'dropdown'; options?: string[] }>>([
    { id: 'github', label: 'GitHub / Portfolio Link', type: 'text' },
  ]);
  const [customFieldLabel, setCustomFieldLabel] = useState('');
  const [csvModal, setCsvModal] = useState<{ title: string; csv: string; count: number } | null>(null);

  const loadFfcs = async (friendIds = selectedFriends) => {
    try {
      const q = friendIds.length ? `?friendIds=${friendIds.join(',')}` : '';
      const res = await apiRequest(`/timetables/match${q}`);
      setFfcs(res);
    } catch {
      // ignore
    }
  };

  const loadEvents = async () => {
    try {
      const res = await apiRequest<{ events: EventItem[] }>('/events');
      setEvents(res.events);
    } catch {
      // ignore
    }
  };

  useEffect(() => {
    loadFfcs();
    loadEvents();
  }, [user.id]);

  const toggleSlot = async (slotCode: string) => {
    if (!ffcs) return;
    const exists = ffcs.mySlots.some((s) => s.slot === slotCode);
    const nextSlots = exists
      ? ffcs.mySlots.filter((s) => s.slot !== slotCode)
      : [...ffcs.mySlots, { slot: slotCode, course: '', venue: '' }];
    await apiRequest('/timetables/slots', { method: 'POST', body: { slots: nextSlots } });
    setFfcsBanner(`Updated slot ${slotCode} — free-slot overlaps recalculated.`);
    await loadFfcs();
  };

  const parseFfcsText = async () => {
    setFfcsBanner(null);
    try {
      const res = await apiRequest<{ parsed: Array<{ slot: string }> }>('/timetables/parse', {
        method: 'POST',
        body: { rawText: rawFfcsText, save: true },
      });
      setRawFfcsText('');
      setFfcsBanner(`Imported ${res.parsed.length} FFCS slots (${res.parsed.map((p) => p.slot).join(', ')})`);
      await loadFfcs();
    } catch (e: any) {
      setFfcsBanner(e.message);
    }
  };

  const toggleFriend = (fid: number) => {
    const next = selectedFriends.includes(fid)
      ? selectedFriends.filter((id) => id !== fid)
      : [...selectedFriends, fid];
    setSelectedFriends(next);
    loadFfcs(next);
  };

  const submitRegistration = async () => {
    if (!regModalEvent) return;
    const res = await apiRequest<{ registration: { qrToken: string } }>(
      `/events/${regModalEvent.id}/register`,
      { method: 'POST', body: { responses: formAnswers } }
    );
    const target = regModalEvent;
    setRegModalEvent(null);
    setFormAnswers({});
    await loadEvents();
    setQrTicket({ title: target.title, venue: target.venue, token: res.registration.qrToken });
  };

  const submitLft = async (eventId: number) => {
    if (!lftPitch.trim()) return;
    await apiRequest(`/hackathons/${eventId}/lft`, {
      method: 'POST',
      body: {
        skills: lftSkills.split(',').map((s) => s.trim()).filter(Boolean),
        pitch: lftPitch.trim(),
      },
    });
    setLftEventId(null);
    setLftPitch('');
    await loadEvents();
  };

  const startDm = async (targetUserId: number) => {
    const res = await apiRequest<{ chatId: number }>('/chats/dm', {
      method: 'POST',
      body: { targetUserId },
    });
    onOpenChat(res.chatId);
  };

  const createClubEvent = async () => {
    if (!newEvTitle.trim()) return;
    await apiRequest('/events', {
      method: 'POST',
      body: {
        title: newEvTitle.trim(),
        venue: newEvVenue.trim(),
        type: newEvType,
        tags: [newEvType === 'hackathon' ? 'Hackathon' : 'Club Event', 'Verified'],
        formSchema: newEvFields,
      },
    });
    setCreateEventOpen(false);
    setNewEvTitle('');
    await loadEvents();
  };

  const exportCsv = async (ev: EventItem) => {
    const res = await apiRequest<{ csv: string; count: number }>(`/events/${ev.id}/export`);
    setCsvModal({ title: ev.title, csv: res.csv, count: res.count });
  };

  const clubEvents = events.filter((e) => e.type === 'event');
  const hackathons = events.filter((e) => {
    if (e.type !== 'hackathon') return false;
    if (hackFilter === 'All') return true;
    if (hackFilter === 'Beginner-Friendly') return e.beginnerFriendly;
    if (hackFilter === 'Cash Prize') return e.prizePool.includes('₹');
    if (hackFilter === 'Ongoing') return e.tags.includes('Ongoing');
    return e.domain === hackFilter;
  });

  const isClubAdmin = user.role === 'club_admin' || user.role === 'moderator';

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <View style={styles.header}>
        <View>
          <Text style={styles.overline}>ACADEMICS, CLUBS & HACKATHONS</Text>
          <TextStagger text="Campus Community" style={styles.screenTitle} staggerMs={120} durationMs={260} />
        </View>
        {isClubAdmin && sub !== 'ffcs' && (
          <Pressable onPress={() => setCreateEventOpen(true)} style={styles.adminCreateBtn}>
            <Plus size={15} color="#FFFFFF" />
            <Text style={styles.adminCreateText}>New Event</Text>
          </Pressable>
        )}
      </View>

      {/* Segmented Control */}
      <View style={styles.segmentWrap}>
        {(
          [
            ['ffcs', 'FFCS Match'],
            ['events', 'Club Events'],
            ['hackathons', 'Hackathons'],
          ] as const
        ).map(([key, label]) => {
          const active = sub === key;
          return (
            <Pressable
              key={key}
              onPress={() => setSub(key)}
              style={[styles.segmentBtn, active && styles.segmentBtnActive]}
            >
              <Text style={[styles.segmentText, active && styles.segmentTextActive]}>{label}</Text>
            </Pressable>
          );
        })}
      </View>

      {/* SUB-TAB 1: FFCS TIMETABLE MATCH */}
      {sub === 'ffcs' && ffcs && (
        <View style={{ gap: 14 }}>
          <View style={[styles.card, shadows.card]}>
            <Text style={styles.cardTitle}>1. Pick Your FFCS Slots</Text>
            <Text style={styles.cardSub}>Tap slots to toggle your semester timetable</Text>
            <View style={styles.slotGrid}>
              {ffcs.catalog.map((item) => {
                const active = ffcs.mySlots.some((s) => s.slot === item.slot);
                return (
                  <Pressable
                    key={item.slot}
                    onPress={() => toggleSlot(item.slot)}
                    style={[styles.slotChip, active && styles.slotChipActive]}
                  >
                    <Text style={[styles.slotChipCode, active && { color: '#FFFFFF' }]}>{item.slot}</Text>
                    <Text style={[styles.slotChipCourse, active && { color: colors.accentMintSoft }]} numberOfLines={1}>
                      {item.defaultCourse}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </View>

          <View style={[styles.card, shadows.card]}>
            <Text style={styles.cardTitle}>2. Import FFCS Text / HTML</Text>
            <TextInput
              value={rawFfcsText}
              onChangeText={setRawFfcsText}
              placeholder="Paste FFCS export e.g. 'A1 - Machine Learning - SJT 308, L31+L32 - Deep Learning Lab'"
              placeholderTextColor={colors.textMuted}
              multiline
              style={styles.textArea}
            />
            <View style={{ flexDirection: 'row', gap: 8 }}>
              <Pressable
                onPress={() =>
                  setRawFfcsText('A1 - Machine Learning - SJT 308\nB1 - Distributed Systems - SJT 402\nL31+L32 - Deep Learning Lab - PRP 320')
                }
                style={styles.secondaryBtn}
              >
                <Text style={styles.secondaryBtnText}>Paste Sample</Text>
              </Pressable>
              <Pressable onPress={parseFfcsText} style={styles.primaryBtn}>
                <Text style={styles.primaryBtnText}>Parse & Sync Slots</Text>
              </Pressable>
            </View>
            {ffcsBanner && <Text style={styles.mintNotice}>{ffcsBanner}</Text>}
          </View>

          <View style={[styles.card, shadows.card]}>
            <Text style={styles.cardTitle}>3. Compare with Mutual Friends</Text>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
              {ffcs.friends.map((f) => {
                const on = selectedFriends.includes(f.id);
                return (
                  <Pressable
                    key={f.id}
                    onPress={() => toggleFriend(f.id)}
                    style={[styles.friendPill, on && styles.friendPillActive]}
                  >
                    <Text style={[styles.friendPillText, on && { color: colors.accentViolet }]}>
                      {on ? '✓ ' : '+ '}
                      {f.name}
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            <Text style={[styles.miniLabel, { marginTop: 6 }]}>COMMON FREE SLOTS ({ffcs.freeWindows.length})</Text>
            {ffcs.freeWindows.slice(0, 4).map((w, i) => (
              <View key={i} style={styles.freeRow}>
                <Clock size={14} color={colors.accentMint} />
                <Text style={styles.freeText}>
                  {w.label} • {w.members.join(', ')} free
                </Text>
              </View>
            ))}

            <Text style={[styles.miniLabel, { marginTop: 8 }]}>CLASSMATE SLOT OVERLAPS</Text>
            {ffcs.overlaps.map((o) => (
              <View key={o.slot} style={styles.overlapRow}>
                <View style={styles.slotBadge}>
                  <Text style={styles.slotBadgeText}>{o.slot}</Text>
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.overlapTitle}>
                    {o.course} • {o.venue}
                  </Text>
                  <Text style={styles.overlapMembers}>
                    {o.members.map((m) => m.name.split(' ')[0]).join(', ')}
                  </Text>
                </View>
              </View>
            ))}
          </View>
        </View>
      )}

      {/* SUB-TAB 2: CLUB EVENTS + DYNAMIC FORMS */}
      {sub === 'events' && (
        <View style={{ gap: 12 }}>
          {clubEvents.map((ev, idx) => (
            <AnimatedEntrance key={ev.id} delay={idx * 70}>
              <View style={[styles.card, shadows.card]}>
                <View style={styles.rowBetween}>
                  <View style={styles.clubPill}>
                    <CheckCircle2 size={12} color={colors.accentViolet} />
                    <Text style={styles.clubPillText}>{ev.clubName}</Text>
                  </View>
                  <Text style={styles.capText}>
                    {ev.registeredCount}/{ev.capacity} registered
                  </Text>
                </View>
                <Text style={styles.eventTitle}>{ev.title}</Text>
                <View style={styles.metaLine}>
                  <MapPin size={13} color={colors.textSecondary} />
                  <Text style={styles.metaText}>{ev.venue}</Text>
                  <Calendar size={13} color={colors.textSecondary} style={{ marginLeft: 8 }} />
                  <Text style={styles.metaText}>{countdownLabel(ev.startAt)}</Text>
                </View>

                <View style={styles.rowBetween}>
                  {ev.myRegistration ? (
                    <Pressable
                      onPress={() =>
                        setQrTicket({
                          title: ev.title,
                          venue: ev.venue,
                          token: ev.myRegistration!.qrToken,
                        })
                      }
                      style={styles.qrBtn}
                    >
                      <QrCode size={15} color={colors.accentMint} />
                      <Text style={styles.qrBtnText}>View QR Ticket</Text>
                    </Pressable>
                  ) : (
                    <Pressable
                      onPress={() => {
                        setFormAnswers({});
                        setRegModalEvent(ev);
                      }}
                      style={styles.primaryBtn}
                    >
                      <Text style={styles.primaryBtnText}>1-Tap Register</Text>
                    </Pressable>
                  )}

                  {isClubAdmin && (
                    <Pressable onPress={() => exportCsv(ev)} style={styles.secondaryBtn}>
                      <Download size={13} color={colors.textPrimary} />
                      <Text style={styles.secondaryBtnText}>Export CSV</Text>
                    </Pressable>
                  )}
                </View>
              </View>
            </AnimatedEntrance>
          ))}
        </View>
      )}

      {/* SUB-TAB 3: HACKATHONS HUB & LFT */}
      {sub === 'hackathons' && (
        <View style={{ gap: 12 }}>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
            {(['All', 'Ongoing', 'Cash Prize', 'Beginner-Friendly', 'AI', 'Hardware'] as const).map((f) => {
              const active = hackFilter === f;
              return (
                <Pressable
                  key={f}
                  onPress={() => setHackFilter(f)}
                  style={[styles.filterChip, active && styles.filterChipActive]}
                >
                  <Text style={[styles.filterChipText, active && { color: '#FFFFFF' }]}>{f}</Text>
                </Pressable>
              );
            })}
          </ScrollView>

          {hackathons.map((ev, idx) => (
            <AnimatedEntrance key={ev.id} delay={idx * 70}>
              <View style={[styles.card, shadows.card]}>
                <View style={styles.rowBetween}>
                  <View style={[styles.clubPill, { backgroundColor: colors.accentMintSoft }]}>
                    <Trophy size={12} color={colors.accentMint} />
                    <Text style={[styles.clubPillText, { color: colors.accentMint }]}>
                      {ev.prizePool || 'Campus Hackathon'}
                    </Text>
                  </View>
                  <Text style={styles.deadlineMono}>Reg: {countdownLabel(ev.regDeadline)}</Text>
                </View>

                <Text style={styles.eventTitle}>{ev.title}</Text>
                <Text style={styles.metaText}>
                  {ev.clubName} • {ev.venue} • Team Deadline: {countdownLabel(ev.teamDeadline)}
                </Text>

                <View style={{ flexDirection: 'row', gap: 8, marginTop: 4 }}>
                  {ev.myRegistration ? (
                    <Pressable
                      onPress={() =>
                        setQrTicket({ title: ev.title, venue: ev.venue, token: ev.myRegistration!.qrToken })
                      }
                      style={styles.qrBtn}
                    >
                      <QrCode size={15} color={colors.accentMint} />
                      <Text style={styles.qrBtnText}>QR Pass Ready</Text>
                    </Pressable>
                  ) : (
                    <Pressable
                      onPress={() => {
                        setFormAnswers({});
                        setRegModalEvent(ev);
                      }}
                      style={styles.primaryBtn}
                    >
                      <Text style={styles.primaryBtnText}>Register Team</Text>
                    </Pressable>
                  )}

                  <Pressable
                    onPress={() => setLftEventId(lftEventId === ev.id ? null : ev.id)}
                    style={styles.secondaryBtn}
                  >
                    <Code2 size={14} color={colors.accentViolet} />
                    <Text style={[styles.secondaryBtnText, { color: colors.accentViolet }]}>Post LFT</Text>
                  </Pressable>
                </View>

                {lftEventId === ev.id && (
                  <View style={styles.lftForm}>
                    <TextInput
                      value={lftSkills}
                      onChangeText={setLftSkills}
                      placeholder="Skills (comma-separated: React Native, ML)"
                      placeholderTextColor={colors.textMuted}
                      style={styles.miniInput}
                    />
                    <TextInput
                      value={lftPitch}
                      onChangeText={setLftPitch}
                      placeholder="Short team pitch..."
                      placeholderTextColor={colors.textMuted}
                      style={styles.miniInput}
                    />
                    <Pressable onPress={() => submitLft(ev.id)} style={styles.primaryBtn}>
                      <Text style={styles.primaryBtnText}>Publish Looking-for-Team Tag</Text>
                    </Pressable>
                  </View>
                )}

                {ev.lftPosts.length > 0 && (
                  <View style={styles.lftSection}>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
                      <Users size={13} color={colors.textSecondary} />
                      <Text style={styles.miniLabel}>LOOKING FOR TEAM ({ev.lftPosts.length})</Text>
                    </View>
                    {ev.lftPosts.map((lft) => (
                      <View key={lft.id} style={styles.lftItem}>
                        <View style={{ flex: 1 }}>
                          <Text style={styles.lftName}>
                            {lft.userName} ({lft.userBranch})
                          </Text>
                          <Text style={styles.lftPitch}>{lft.pitch}</Text>
                          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 4, marginTop: 4 }}>
                            {lft.skills.map((s) => (
                              <View key={s} style={styles.skillChip}>
                                <Text style={styles.skillChipText}>{s}</Text>
                              </View>
                            ))}
                          </View>
                        </View>
                        {lft.userId !== user.id && (
                          <Pressable onPress={() => startDm(lft.userId)} style={styles.dmBtn}>
                            <MessageCircle size={14} color="#FFFFFF" />
                          </Pressable>
                        )}
                      </View>
                    ))}
                  </View>
                )}
              </View>
            </AnimatedEntrance>
          ))}
        </View>
      )}

      {/* Dynamic Registration Modal */}
      <Modal visible={Boolean(regModalEvent)} transparent animationType="slide" onRequestClose={() => setRegModalEvent(null)}>
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <View style={styles.rowBetween}>
              <Text style={styles.modalTitle}>{regModalEvent?.title}</Text>
              <Pressable onPress={() => setRegModalEvent(null)}>
                <X size={20} color={colors.textSecondary} />
              </Pressable>
            </View>
            <View style={styles.autoFillBox}>
              <Text style={styles.autoFillLabel}>AUTO-FILLED STUDENT PROFILE</Text>
              <Text style={styles.autoFillVal}>
                {user.name} • {user.regNo} • {user.branch}
              </Text>
            </View>

            {(regModalEvent?.formSchema || []).map((field) => (
              <View key={field.id} style={{ gap: 6 }}>
                <Text style={styles.miniLabel}>{field.label.toUpperCase()}</Text>
                {field.options ? (
                  <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
                    {field.options.map((opt) => {
                      const sel = formAnswers[field.id] === opt;
                      return (
                        <Pressable
                          key={opt}
                          onPress={() => setFormAnswers((p) => ({ ...p, [field.id]: opt }))}
                          style={[styles.filterChip, sel && styles.filterChipActive]}
                        >
                          <Text style={[styles.filterChipText, sel && { color: '#FFFFFF' }]}>{opt}</Text>
                        </Pressable>
                      );
                    })}
                  </View>
                ) : (
                  <TextInput
                    value={formAnswers[field.id] || ''}
                    onChangeText={(t) => setFormAnswers((p) => ({ ...p, [field.id]: t }))}
                    placeholder={field.placeholder || 'Enter value...'}
                    placeholderTextColor={colors.textMuted}
                    style={styles.miniInput}
                  />
                )}
              </View>
            ))}

            <Pressable onPress={submitRegistration} style={styles.primaryBtn}>
              <Text style={styles.primaryBtnText}>Submit & Generate QR Ticket</Text>
            </Pressable>
          </View>
        </View>
      </Modal>

      {/* QR Ticket Modal */}
      <Modal visible={Boolean(qrTicket)} transparent animationType="fade" onRequestClose={() => setQrTicket(null)}>
        <View style={styles.modalBackdrop}>
          <View style={[styles.modalCard, { alignItems: 'center', backgroundColor: colors.bgNavy }]}>
            <Pressable onPress={() => setQrTicket(null)} style={{ alignSelf: 'flex-end' }}>
              <X size={20} color="#FFFFFF" />
            </Pressable>
            <Sparkles size={20} color={colors.accentMint} />
            <Text style={[styles.modalTitle, { color: '#FFFFFF', textAlign: 'center' }]}>{qrTicket?.title}</Text>
            <Text style={{ fontFamily: fonts.medium, fontSize: 12, color: colors.textMuted }}>
              {qrTicket?.venue} • {user.name} ({user.regNo})
            </Text>
            {qrTicket && <QRMatrixSvg token={qrTicket.token} size={148} />}
            <Text style={{ fontFamily: fonts.monoBold, fontSize: 13, color: colors.accentMint }}>
              {qrTicket?.token}
            </Text>
          </View>
        </View>
      </Modal>

      {/* Club Admin: Dynamic Form Builder + Event Creator */}
      <Modal visible={createEventOpen} transparent animationType="slide" onRequestClose={() => setCreateEventOpen(false)}>
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <View style={styles.rowBetween}>
              <Text style={styles.modalTitle}>Create Event + Dynamic Form</Text>
              <Pressable onPress={() => setCreateEventOpen(false)}>
                <X size={20} color={colors.textSecondary} />
              </Pressable>
            </View>
            <View style={{ flexDirection: 'row', gap: 8 }}>
              {(['event', 'hackathon'] as const).map((t) => (
                <Pressable
                  key={t}
                  onPress={() => setNewEvType(t)}
                  style={[styles.filterChip, newEvType === t && styles.filterChipActive]}
                >
                  <Text style={[styles.filterChipText, newEvType === t && { color: '#FFFFFF' }]}>
                    {t.toUpperCase()}
                  </Text>
                </Pressable>
              ))}
            </View>
            <TextInput
              value={newEvTitle}
              onChangeText={setNewEvTitle}
              placeholder="Event Title (e.g., Agentic AI Hackathon)"
              placeholderTextColor={colors.textMuted}
              style={styles.miniInput}
            />
            <TextInput
              value={newEvVenue}
              onChangeText={setNewEvVenue}
              placeholder="Venue (e.g., SJT 308)"
              placeholderTextColor={colors.textMuted}
              style={styles.miniInput}
            />
            <Text style={styles.miniLabel}>DYNAMIC REGISTRATION FIELDS ({newEvFields.length})</Text>
            {newEvFields.map((f) => (
              <Text key={f.id} style={styles.metaText}>
                • {f.label} ({f.type})
              </Text>
            ))}
            <View style={{ flexDirection: 'row', gap: 6 }}>
              <TextInput
                value={customFieldLabel}
                onChangeText={setCustomFieldLabel}
                placeholder="Add custom form field..."
                placeholderTextColor={colors.textMuted}
                style={[styles.miniInput, { flex: 1 }]}
              />
              <Pressable
                onPress={() => {
                  if (!customFieldLabel.trim()) return;
                  setNewEvFields((p) => [
                    ...p,
                    { id: `f_${Date.now()}`, label: customFieldLabel.trim(), type: 'text' },
                  ]);
                  setCustomFieldLabel('');
                }}
                style={styles.secondaryBtn}
              >
                <Plus size={14} color={colors.accentViolet} />
              </Pressable>
            </View>
            <Pressable onPress={createClubEvent} style={styles.primaryBtn}>
              <Text style={styles.primaryBtnText}>Publish Event & Auto-Group Chat</Text>
            </Pressable>
          </View>
        </View>
      </Modal>

      {/* CSV Export Modal */}
      <Modal visible={Boolean(csvModal)} transparent animationType="fade" onRequestClose={() => setCsvModal(null)}>
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <View style={styles.rowBetween}>
              <Text style={styles.modalTitle}>Attendee CSV ({csvModal?.count})</Text>
              <Pressable onPress={() => setCsvModal(null)}>
                <X size={20} color={colors.textSecondary} />
              </Pressable>
            </View>
            <ScrollView style={{ maxHeight: 200, backgroundColor: colors.bgCanvas, padding: 10, borderRadius: 10 }}>
              <Text style={{ fontFamily: fonts.monoMedium, fontSize: 11, color: colors.textPrimary }}>
                {csvModal?.csv}
              </Text>
            </ScrollView>
          </View>
        </View>
      </Modal>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bgCanvas },
  content: { padding: 20, paddingTop: 22, paddingBottom: 32, gap: 14 },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  overline: { fontFamily: fonts.bold, fontSize: 10, letterSpacing: 0.9, color: colors.accentViolet },
  screenTitle: { fontFamily: fonts.bold, fontSize: 21, color: colors.textPrimary },
  adminCreateBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: colors.accentViolet,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: radii.pill,
  },
  adminCreateText: { fontFamily: fonts.bold, fontSize: 12, color: '#FFFFFF' },
  segmentWrap: {
    flexDirection: 'row',
    backgroundColor: colors.bgSurface,
    padding: 4,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.borderSubtle,
  },
  segmentBtn: { flex: 1, paddingVertical: 9, borderRadius: radii.sm, alignItems: 'center' },
  segmentBtnActive: { backgroundColor: colors.bgNavy },
  segmentText: { fontFamily: fonts.semiBold, fontSize: 12, color: colors.textSecondary },
  segmentTextActive: { color: '#FFFFFF', fontFamily: fonts.bold },
  card: {
    backgroundColor: colors.bgSurface,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.borderSubtle,
    padding: 15,
    gap: 10,
  },
  cardTitle: { fontFamily: fonts.bold, fontSize: 15, color: colors.textPrimary },
  cardSub: { fontFamily: fonts.medium, fontSize: 12, color: colors.textSecondary, marginTop: -4 },
  slotGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  slotChip: {
    width: '31%',
    padding: 9,
    borderRadius: radii.sm,
    borderWidth: 1,
    borderColor: colors.borderSubtle,
    backgroundColor: colors.bgCanvas,
  },
  slotChipActive: { backgroundColor: colors.accentViolet, borderColor: colors.accentViolet },
  slotChipCode: { fontFamily: fonts.monoBold, fontSize: 12, color: colors.textPrimary },
  slotChipCourse: { fontFamily: fonts.medium, fontSize: 10, color: colors.textSecondary, marginTop: 2 },
  textArea: {
    backgroundColor: colors.bgCanvas,
    borderWidth: 1,
    borderColor: colors.borderSubtle,
    borderRadius: radii.sm,
    padding: 10,
    minHeight: 68,
    fontFamily: fonts.monoMedium,
    fontSize: 11,
    color: colors.textPrimary,
    textAlignVertical: 'top',
  },
  primaryBtn: {
    flex: 1,
    backgroundColor: colors.accentViolet,
    borderRadius: radii.sm,
    paddingVertical: 11,
    paddingHorizontal: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryBtnText: { fontFamily: fonts.bold, fontSize: 12, color: '#FFFFFF' },
  secondaryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    borderWidth: 1,
    borderColor: colors.borderSubtle,
    backgroundColor: colors.bgCanvas,
    borderRadius: radii.sm,
    paddingVertical: 10,
    paddingHorizontal: 12,
  },
  secondaryBtnText: { fontFamily: fonts.semiBold, fontSize: 12, color: colors.textPrimary },
  mintNotice: { fontFamily: fonts.semiBold, fontSize: 12, color: colors.accentMint },
  friendPill: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
    backgroundColor: colors.bgCanvas,
    borderWidth: 1,
    borderColor: colors.borderSubtle,
  },
  friendPillActive: { backgroundColor: colors.accentVioletSoft, borderColor: colors.accentViolet },
  friendPillText: { fontFamily: fonts.semiBold, fontSize: 12, color: colors.textSecondary },
  miniLabel: { fontFamily: fonts.bold, fontSize: 10, letterSpacing: 0.7, color: colors.textSecondary },
  freeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: colors.accentMintSoft,
    padding: 10,
    borderRadius: radii.sm,
  },
  freeText: { fontFamily: fonts.semiBold, fontSize: 12, color: colors.textPrimary },
  overlapRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: colors.bgCanvas,
    padding: 10,
    borderRadius: radii.sm,
  },
  slotBadge: {
    backgroundColor: colors.bgNavy,
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: 8,
  },
  slotBadgeText: { fontFamily: fonts.monoBold, fontSize: 11, color: '#FFFFFF' },
  overlapTitle: { fontFamily: fonts.bold, fontSize: 13, color: colors.textPrimary },
  overlapMembers: { fontFamily: fonts.medium, fontSize: 11, color: colors.textSecondary },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
  clubPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: colors.accentVioletSoft,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
  },
  clubPillText: { fontFamily: fonts.bold, fontSize: 11, color: colors.accentViolet },
  capText: { fontFamily: fonts.medium, fontSize: 11, color: colors.textSecondary },
  eventTitle: { fontFamily: fonts.bold, fontSize: 16, color: colors.textPrimary },
  metaLine: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  metaText: { fontFamily: fonts.medium, fontSize: 12, color: colors.textSecondary },
  qrBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: colors.accentMintSoft,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: radii.sm,
  },
  qrBtnText: { fontFamily: fonts.bold, fontSize: 12, color: colors.accentMint },
  filterChip: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 999,
    backgroundColor: colors.bgSurface,
    borderWidth: 1,
    borderColor: colors.borderSubtle,
  },
  filterChipActive: { backgroundColor: colors.bgNavy, borderColor: colors.bgNavy },
  filterChipText: { fontFamily: fonts.semiBold, fontSize: 12, color: colors.textSecondary },
  deadlineMono: { fontFamily: fonts.monoBold, fontSize: 11, color: colors.accentPeach },
  lftForm: { gap: 8, backgroundColor: colors.bgCanvas, padding: 10, borderRadius: radii.sm },
  miniInput: {
    backgroundColor: colors.bgSurface,
    borderWidth: 1,
    borderColor: colors.borderSubtle,
    borderRadius: radii.sm,
    paddingHorizontal: 12,
    paddingVertical: 9,
    fontFamily: fonts.regular,
    fontSize: 13,
    color: colors.textPrimary,
  },
  lftSection: {
    marginTop: 4,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: colors.borderSubtle,
    gap: 8,
  },
  lftItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: colors.bgCanvas,
    padding: 10,
    borderRadius: radii.sm,
  },
  lftName: { fontFamily: fonts.bold, fontSize: 12, color: colors.textPrimary },
  lftPitch: { fontFamily: fonts.regular, fontSize: 12, color: colors.textSecondary, marginTop: 2 },
  skillChip: {
    backgroundColor: colors.accentVioletSoft,
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 6,
  },
  skillChipText: { fontFamily: fonts.bold, fontSize: 10, color: colors.accentViolet },
  dmBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: colors.accentBlue,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.6)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  modalCard: {
    width: '100%',
    maxWidth: 400,
    backgroundColor: colors.bgSurface,
    borderRadius: radii.lg,
    padding: 18,
    gap: 12,
  },
  modalTitle: { fontFamily: fonts.bold, fontSize: 17, color: colors.textPrimary },
  autoFillBox: { backgroundColor: colors.accentMintSoft, padding: 10, borderRadius: radii.sm },
  autoFillLabel: { fontFamily: fonts.bold, fontSize: 9, color: colors.accentMint },
  autoFillVal: { fontFamily: fonts.semiBold, fontSize: 12, color: colors.textPrimary, marginTop: 2 },
});
