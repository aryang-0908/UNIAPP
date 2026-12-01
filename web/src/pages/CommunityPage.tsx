import { useEffect, useState } from 'react';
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
} from 'lucide-react';
import { apiRequest, UserProfile } from '../api/client';
import { AnimatedEntrance, QRMatrixSvg, TextStagger } from '../components/MotionPrimitives';

interface EventItem {
  id: number;
  clubName: string;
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
  lftPosts: Array<{ id: number; userId: number; userName: string; userBranch: string; skills: string[]; pitch: string }>;
}

function countdownLabel(iso: string | null) {
  if (!iso) return 'Open';
  const diff = new Date(iso).getTime() - Date.now();
  if (diff <= 0) return 'Live Now';
  const hrs = Math.floor(diff / 3600000);
  const mins = Math.floor((diff % 3600000) / 60000);
  return `${hrs}h ${mins}m left`;
}

export function CommunityPage({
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
    if (initialSub === 'events' || initialSub === 'hackathons' || initialSub === 'ffcs') setSub(initialSub);
  }, [initialSub]);

  const [ffcs, setFfcs] = useState<any>(null);
  const [selectedFriends, setSelectedFriends] = useState<number[]>([2, 3]);
  const [rawFfcsText, setRawFfcsText] = useState('');
  const [ffcsBanner, setFfcsBanner] = useState<string | null>(null);

  const [events, setEvents] = useState<EventItem[]>([]);
  const [hackFilter, setHackFilter] = useState<'All' | 'Ongoing' | 'Cash Prize' | 'Beginner-Friendly' | 'AI' | 'Hardware'>('All');
  const [regModalEvent, setRegModalEvent] = useState<EventItem | null>(null);
  const [formAnswers, setFormAnswers] = useState<Record<string, string>>({});
  const [qrTicket, setQrTicket] = useState<{ title: string; venue: string; token: string } | null>(null);
  const [lftEventId, setLftEventId] = useState<number | null>(null);
  const [lftSkills, setLftSkills] = useState('React, TypeScript, UI/UX');
  const [lftPitch, setLftPitch] = useState('');

  const [createEventOpen, setCreateEventOpen] = useState(false);
  const [newEvTitle, setNewEvTitle] = useState('');
  const [newEvVenue, setNewEvVenue] = useState('SJT 308');
  const [newEvType, setNewEvType] = useState<'event' | 'hackathon'>('event');
  const [newEvFields, setNewEvFields] = useState<Array<{ id: string; label: string; type: 'text' }>>([
    { id: 'github', label: 'GitHub / Portfolio Link', type: 'text' },
  ]);
  const [customFieldLabel, setCustomFieldLabel] = useState('');
  const [csvModal, setCsvModal] = useState<{ title: string; csv: string; count: number } | null>(null);

  const loadFfcs = async (friendIds = selectedFriends) => {
    const q = friendIds.length ? `?friendIds=${friendIds.join(',')}` : '';
    const res = await apiRequest(`/timetables/match${q}`);
    setFfcs(res);
  };

  const loadEvents = async () => {
    const res = await apiRequest<{ events: EventItem[] }>('/events');
    setEvents(res.events);
  };

  useEffect(() => {
    loadFfcs().catch(() => {});
    loadEvents().catch(() => {});
  }, [user.id]);

  const toggleSlot = async (slotCode: string) => {
    if (!ffcs) return;
    const exists = ffcs.mySlots.some((s: any) => s.slot === slotCode);
    const nextSlots = exists
      ? ffcs.mySlots.filter((s: any) => s.slot !== slotCode)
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
    const next = selectedFriends.includes(fid) ? selectedFriends.filter((id) => id !== fid) : [...selectedFriends, fid];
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
      body: { skills: lftSkills.split(',').map((s) => s.trim()).filter(Boolean), pitch: lftPitch.trim() },
    });
    setLftEventId(null);
    setLftPitch('');
    await loadEvents();
  };

  const startDm = async (targetUserId: number) => {
    const res = await apiRequest<{ chatId: number }>('/chats/dm', { method: 'POST', body: { targetUserId } });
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
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-[11px] font-bold tracking-widest text-[#6C5CE7] uppercase">
            ACADEMICS, CLUBS & HACKATHONS
          </p>
          <h1 className="text-2xl font-extrabold text-[#0F172A]">
            <TextStagger text="Campus Community" staggerSec={0.12} durationSec={0.26} />
          </h1>
        </div>
        {isClubAdmin && sub !== 'ffcs' && (
          <button
            onClick={() => setCreateEventOpen(true)}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#6C5CE7] text-white text-xs font-bold shadow-xs hover:bg-[#5B4BD5]"
          >
            <Plus className="w-4 h-4" /> New Event
          </button>
        )}
      </div>

      {/* Segmented Control */}
      <div className="inline-flex bg-white p-1.5 rounded-2xl border border-[#E5E7F0] gap-1">
        {(
          [
            ['ffcs', 'FFCS Match'],
            ['events', 'Club Events'],
            ['hackathons', 'Hackathons'],
          ] as const
        ).map(([k, lbl]) => (
          <button
            key={k}
            onClick={() => setSub(k)}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition ${
              sub === k ? 'bg-[#0F172A] text-white' : 'text-[#475569] hover:text-[#0F172A]'
            }`}
          >
            {lbl}
          </button>
        ))}
      </div>

      {/* FFCS */}
      {sub === 'ffcs' && ffcs && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-7 space-y-6">
            <div className="bg-white rounded-2xl border border-[#E5E7F0] p-5 shadow-xs space-y-3">
              <div>
                <h2 className="font-bold text-base text-[#0F172A]">1. Pick Your FFCS Slots</h2>
                <p className="text-xs text-[#475569]">Click slots to toggle your semester timetable</p>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                {ffcs.catalog.map((item: any) => {
                  const active = ffcs.mySlots.some((s: any) => s.slot === item.slot);
                  return (
                    <button
                      key={item.slot}
                      onClick={() => toggleSlot(item.slot)}
                      className={`text-left p-3 rounded-xl border transition ${
                        active
                          ? 'bg-[#6C5CE7] border-[#6C5CE7] text-white'
                          : 'bg-[#F6F7FB] border-[#E5E7F0] text-[#0F172A] hover:border-[#6C5CE7]'
                      }`}
                    >
                      <p className="font-mono-timer text-xs font-bold">{item.slot}</p>
                      <p className={`text-[11px] truncate mt-0.5 ${active ? 'text-[#EDE9FE]' : 'text-[#475569]'}`}>
                        {item.defaultCourse}
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="bg-white rounded-2xl border border-[#E5E7F0] p-5 shadow-xs space-y-3">
              <h2 className="font-bold text-base text-[#0F172A]">2. Import FFCS Text / HTML</h2>
              <textarea
                value={rawFfcsText}
                onChange={(e) => setRawFfcsText(e.target.value)}
                rows={3}
                placeholder="Paste FFCS export e.g. 'A1 - Machine Learning - SJT 308, L31+L32 - Deep Learning Lab'"
                className="w-full rounded-xl border border-[#E5E7F0] bg-[#F6F7FB] p-3 font-mono-timer text-xs outline-none focus:border-[#6C5CE7]"
              />
              <div className="flex gap-2.5">
                <button
                  onClick={() =>
                    setRawFfcsText('A1 - Machine Learning - SJT 308\nB1 - Distributed Systems - SJT 402\nL31+L32 - Deep Learning Lab - PRP 320')
                  }
                  className="px-4 py-2 rounded-xl border border-[#E5E7F0] bg-[#F6F7FB] text-xs font-semibold text-[#0F172A]"
                >
                  Paste Sample
                </button>
                <button
                  onClick={parseFfcsText}
                  className="px-4 py-2 rounded-xl bg-[#6C5CE7] text-white text-xs font-bold"
                >
                  Parse & Sync Slots
                </button>
              </div>
              {ffcsBanner && <p className="text-xs font-semibold text-[#10B981]">{ffcsBanner}</p>}
            </div>
          </div>

          <div className="lg:col-span-5 bg-white rounded-2xl border border-[#E5E7F0] p-5 shadow-xs space-y-4">
            <h2 className="font-bold text-base text-[#0F172A]">3. Compare with Mutual Friends</h2>
            <div className="flex flex-wrap gap-2">
              {ffcs.friends.map((f: any) => {
                const on = selectedFriends.includes(f.id);
                return (
                  <button
                    key={f.id}
                    onClick={() => toggleFriend(f.id)}
                    className={`px-3 py-1.5 rounded-full border text-xs font-semibold transition ${
                      on
                        ? 'bg-[#EDE9FE] border-[#6C5CE7] text-[#6C5CE7]'
                        : 'bg-[#F6F7FB] border-[#E5E7F0] text-[#475569]'
                    }`}
                  >
                    {on ? '✓ ' : '+ '}
                    {f.name}
                  </button>
                );
              })}
            </div>

            <div className="space-y-2">
              <p className="text-[10px] font-bold tracking-wider text-[#475569] uppercase">
                Common Free Slots ({ffcs.freeWindows.length})
              </p>
              {ffcs.freeWindows.slice(0, 5).map((w: any, i: number) => (
                <div key={i} className="flex items-center gap-2 bg-[#D1FAE5] px-3 py-2.5 rounded-xl">
                  <Clock className="w-4 h-4 text-[#10B981] shrink-0" />
                  <span className="text-xs font-semibold text-[#0F172A]">
                    {w.label} • {w.members.join(', ')} free
                  </span>
                </div>
              ))}
            </div>

            <div className="space-y-2">
              <p className="text-[10px] font-bold tracking-wider text-[#475569] uppercase">Classmate Slot Overlaps</p>
              {ffcs.overlaps.map((o: any) => (
                <div key={o.slot} className="flex items-center gap-3 bg-[#F6F7FB] p-3 rounded-xl">
                  <span className="font-mono-timer text-xs font-bold bg-[#0F172A] text-white px-2.5 py-1 rounded-lg">
                    {o.slot}
                  </span>
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-[#0F172A]">
                      {o.course} • {o.venue}
                    </p>
                    <p className="text-[11px] text-[#475569]">
                      {o.members.map((m: any) => m.name.split(' ')[0]).join(', ')}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* CLUB EVENTS */}
      {sub === 'events' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {clubEvents.map((ev, idx) => (
            <AnimatedEntrance key={ev.id} delay={idx * 0.06}>
              <div className="bg-white rounded-2xl border border-[#E5E7F0] p-5 shadow-xs space-y-3">
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#EDE9FE] text-[#6C5CE7] text-[11px] font-bold">
                    <CheckCircle2 className="w-3.5 h-3.5" /> {ev.clubName}
                  </span>
                  <span className="text-xs font-medium text-[#475569]">
                    {ev.registeredCount}/{ev.capacity} registered
                  </span>
                </div>
                <h3 className="text-lg font-bold text-[#0F172A]">{ev.title}</h3>
                <div className="flex items-center gap-3 text-xs text-[#475569]">
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="w-3.5 h-3.5" /> {ev.venue}
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <Calendar className="w-3.5 h-3.5" /> {countdownLabel(ev.startAt)}
                  </span>
                </div>
                <div className="flex items-center gap-2 pt-1">
                  {ev.myRegistration ? (
                    <button
                      onClick={() => setQrTicket({ title: ev.title, venue: ev.venue, token: ev.myRegistration!.qrToken })}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#D1FAE5] text-[#10B981] text-xs font-bold"
                    >
                      <QrCode className="w-4 h-4" /> View QR Ticket
                    </button>
                  ) : (
                    <button
                      onClick={() => {
                        setFormAnswers({});
                        setRegModalEvent(ev);
                      }}
                      className="px-4 py-2 rounded-xl bg-[#6C5CE7] text-white text-xs font-bold hover:bg-[#5B4BD5]"
                    >
                      1-Tap Register
                    </button>
                  )}
                  {isClubAdmin && (
                    <button
                      onClick={() => exportCsv(ev)}
                      className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-[#E5E7F0] bg-[#F6F7FB] text-xs font-semibold"
                    >
                      <Download className="w-3.5 h-3.5" /> Export CSV
                    </button>
                  )}
                </div>
              </div>
            </AnimatedEntrance>
          ))}
        </div>
      )}

      {/* HACKATHONS */}
      {sub === 'hackathons' && (
        <div className="space-y-4">
          <div className="flex flex-wrap gap-2">
            {(['All', 'Ongoing', 'Cash Prize', 'Beginner-Friendly', 'AI', 'Hardware'] as const).map((f) => (
              <button
                key={f}
                onClick={() => setHackFilter(f)}
                className={`px-3.5 py-1.5 rounded-full text-xs font-semibold border transition ${
                  hackFilter === f
                    ? 'bg-[#0F172A] text-white border-[#0F172A]'
                    : 'bg-white text-[#475569] border-[#E5E7F0]'
                }`}
              >
                {f}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            {hackathons.map((ev, idx) => (
              <AnimatedEntrance key={ev.id} delay={idx * 0.06}>
                <div className="bg-white rounded-2xl border border-[#E5E7F0] p-5 shadow-xs space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#D1FAE5] text-[#10B981] text-[11px] font-bold">
                      <Trophy className="w-3.5 h-3.5" /> {ev.prizePool || 'Campus Hackathon'}
                    </span>
                    <span className="font-mono-timer text-xs font-bold text-[#F97316]">
                      Reg: {countdownLabel(ev.regDeadline)}
                    </span>
                  </div>
                  <h3 className="text-lg font-bold text-[#0F172A]">{ev.title}</h3>
                  <p className="text-xs text-[#475569]">
                    {ev.clubName} • {ev.venue} • Team Deadline: {countdownLabel(ev.teamDeadline)}
                  </p>
                  <div className="flex gap-2">
                    {ev.myRegistration ? (
                      <button
                        onClick={() => setQrTicket({ title: ev.title, venue: ev.venue, token: ev.myRegistration!.qrToken })}
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#D1FAE5] text-[#10B981] text-xs font-bold"
                      >
                        <QrCode className="w-4 h-4" /> QR Pass Ready
                      </button>
                    ) : (
                      <button
                        onClick={() => {
                          setFormAnswers({});
                          setRegModalEvent(ev);
                        }}
                        className="px-4 py-2 rounded-xl bg-[#6C5CE7] text-white text-xs font-bold"
                      >
                        Register Team
                      </button>
                    )}
                    <button
                      onClick={() => setLftEventId(lftEventId === ev.id ? null : ev.id)}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-[#E5E7F0] bg-[#F6F7FB] text-xs font-bold text-[#6C5CE7]"
                    >
                      <Code2 className="w-3.5 h-3.5" /> Post LFT
                    </button>
                  </div>

                  {lftEventId === ev.id && (
                    <div className="bg-[#F6F7FB] p-3 rounded-xl space-y-2">
                      <input
                        value={lftSkills}
                        onChange={(e) => setLftSkills(e.target.value)}
                        placeholder="Skills (comma-separated)"
                        className="w-full rounded-lg border border-[#E5E7F0] bg-white px-3 py-2 text-xs"
                      />
                      <input
                        value={lftPitch}
                        onChange={(e) => setLftPitch(e.target.value)}
                        placeholder="Short team pitch..."
                        className="w-full rounded-lg border border-[#E5E7F0] bg-white px-3 py-2 text-xs"
                      />
                      <button
                        onClick={() => submitLft(ev.id)}
                        className="w-full py-2 rounded-lg bg-[#6C5CE7] text-white text-xs font-bold"
                      >
                        Publish Looking-for-Team Tag
                      </button>
                    </div>
                  )}

                  {ev.lftPosts.length > 0 && (
                    <div className="pt-3 border-t border-[#E5E7F0] space-y-2">
                      <p className="inline-flex items-center gap-1.5 text-[10px] font-bold tracking-wider text-[#475569] uppercase">
                        <Users className="w-3.5 h-3.5" /> Looking for Team ({ev.lftPosts.length})
                      </p>
                      {ev.lftPosts.map((lft) => (
                        <div key={lft.id} className="flex items-center gap-3 bg-[#F6F7FB] p-3 rounded-xl">
                          <div className="flex-1 min-w-0">
                            <p className="text-xs font-bold text-[#0F172A]">
                              {lft.userName} ({lft.userBranch})
                            </p>
                            <p className="text-xs text-[#475569] mt-0.5">{lft.pitch}</p>
                            <div className="flex flex-wrap gap-1 mt-1.5">
                              {lft.skills.map((s) => (
                                <span key={s} className="px-2 py-0.5 rounded-md bg-[#EDE9FE] text-[#6C5CE7] text-[10px] font-bold">
                                  {s}
                                </span>
                              ))}
                            </div>
                          </div>
                          {lft.userId !== user.id && (
                            <button
                              onClick={() => startDm(lft.userId)}
                              className="w-9 h-9 rounded-full bg-[#3B82F6] text-white flex items-center justify-center shrink-0"
                            >
                              <MessageCircle className="w-4 h-4" />
                            </button>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </AnimatedEntrance>
            ))}
          </div>
        </div>
      )}

      {/* Dynamic Registration Modal */}
      {regModalEvent && (
        <div className="fixed inset-0 z-50 bg-[#0F172A]/60 flex items-center justify-center p-4">
          <div className="w-full max-w-md bg-white rounded-3xl p-6 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-lg text-[#0F172A]">{regModalEvent.title}</h3>
              <button onClick={() => setRegModalEvent(null)}>
                <X className="w-5 h-5 text-[#475569]" />
              </button>
            </div>
            <div className="bg-[#D1FAE5] p-3 rounded-xl">
              <p className="text-[10px] font-bold text-[#10B981]">AUTO-FILLED STUDENT PROFILE</p>
              <p className="text-xs font-semibold text-[#0F172A] mt-0.5">
                {user.name} • {user.regNo} • {user.branch}
              </p>
            </div>
            {regModalEvent.formSchema.map((field) => (
              <div key={field.id} className="space-y-1.5">
                <label className="block text-[10px] font-bold tracking-wider text-[#475569] uppercase">
                  {field.label}
                </label>
                {field.options ? (
                  <div className="flex flex-wrap gap-1.5">
                    {field.options.map((opt) => (
                      <button
                        key={opt}
                        type="button"
                        onClick={() => setFormAnswers((p) => ({ ...p, [field.id]: opt }))}
                        className={`px-3 py-1.5 rounded-full text-xs font-semibold border ${
                          formAnswers[field.id] === opt
                            ? 'bg-[#0F172A] text-white border-[#0F172A]'
                            : 'bg-[#F6F7FB] text-[#475569] border-[#E5E7F0]'
                        }`}
                      >
                        {opt}
                      </button>
                    ))}
                  </div>
                ) : (
                  <input
                    value={formAnswers[field.id] || ''}
                    onChange={(e) => setFormAnswers((p) => ({ ...p, [field.id]: e.target.value }))}
                    placeholder={field.placeholder || 'Enter value...'}
                    className="w-full rounded-xl border border-[#E5E7F0] bg-[#F6F7FB] px-3.5 py-2.5 text-sm"
                  />
                )}
              </div>
            ))}
            <button
              onClick={submitRegistration}
              className="w-full py-3 rounded-xl bg-[#6C5CE7] text-white font-bold text-sm"
            >
              Submit & Generate QR Ticket
            </button>
          </div>
        </div>
      )}

      {/* QR Ticket Modal */}
      {qrTicket && (
        <div className="fixed inset-0 z-50 bg-[#0F172A]/60 flex items-center justify-center p-4">
          <div className="w-full max-w-sm bg-[#0F172A] text-white rounded-3xl p-6 text-center space-y-3 shadow-2xl">
            <div className="flex justify-end">
              <button onClick={() => setQrTicket(null)}>
                <X className="w-5 h-5 text-white" />
              </button>
            </div>
            <Sparkles className="w-6 h-6 text-[#10B981] mx-auto" />
            <h3 className="font-bold text-lg">{qrTicket.title}</h3>
            <p className="text-xs text-[#94A3B8]">
              {qrTicket.venue} • {user.name} ({user.regNo})
            </p>
            <div className="py-2">
              <QRMatrixSvg token={qrTicket.token} size={148} />
            </div>
            <p className="font-mono-timer text-xs font-bold text-[#10B981]">{qrTicket.token}</p>
          </div>
        </div>
      )}

      {/* Club Admin Event Creator Modal */}
      {createEventOpen && (
        <div className="fixed inset-0 z-50 bg-[#0F172A]/60 flex items-center justify-center p-4">
          <div className="w-full max-w-md bg-white rounded-3xl p-6 space-y-3 shadow-2xl">
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-lg text-[#0F172A]">Create Event + Dynamic Form</h3>
              <button onClick={() => setCreateEventOpen(false)}>
                <X className="w-5 h-5 text-[#475569]" />
              </button>
            </div>
            <div className="flex gap-2">
              {(['event', 'hackathon'] as const).map((t) => (
                <button
                  key={t}
                  onClick={() => setNewEvType(t)}
                  className={`px-3.5 py-1.5 rounded-full text-xs font-bold ${
                    newEvType === t ? 'bg-[#0F172A] text-white' : 'bg-[#F6F7FB] text-[#475569]'
                  }`}
                >
                  {t.toUpperCase()}
                </button>
              ))}
            </div>
            <input
              value={newEvTitle}
              onChange={(e) => setNewEvTitle(e.target.value)}
              placeholder="Event Title"
              className="w-full rounded-xl border border-[#E5E7F0] bg-[#F6F7FB] px-3.5 py-2.5 text-sm"
            />
            <input
              value={newEvVenue}
              onChange={(e) => setNewEvVenue(e.target.value)}
              placeholder="Venue (e.g. SJT 308)"
              className="w-full rounded-xl border border-[#E5E7F0] bg-[#F6F7FB] px-3.5 py-2.5 text-sm"
            />
            <p className="text-[10px] font-bold text-[#475569] uppercase">
              Dynamic Form Fields ({newEvFields.length})
            </p>
            {newEvFields.map((f) => (
              <p key={f.id} className="text-xs text-[#475569]">
                • {f.label}
              </p>
            ))}
            <div className="flex gap-2">
              <input
                value={customFieldLabel}
                onChange={(e) => setCustomFieldLabel(e.target.value)}
                placeholder="Add custom form field..."
                className="flex-1 rounded-xl border border-[#E5E7F0] bg-[#F6F7FB] px-3 py-2 text-xs"
              />
              <button
                onClick={() => {
                  if (!customFieldLabel.trim()) return;
                  setNewEvFields((p) => [...p, { id: `f_${Date.now()}`, label: customFieldLabel.trim(), type: 'text' }]);
                  setCustomFieldLabel('');
                }}
                className="px-3 rounded-xl border border-[#E5E7F0] bg-[#F6F7FB]"
              >
                <Plus className="w-4 h-4 text-[#6C5CE7]" />
              </button>
            </div>
            <button onClick={createClubEvent} className="w-full py-3 rounded-xl bg-[#6C5CE7] text-white font-bold text-sm">
              Publish Event & Auto-Group Chat
            </button>
          </div>
        </div>
      )}

      {/* CSV Modal */}
      {csvModal && (
        <div className="fixed inset-0 z-50 bg-[#0F172A]/60 flex items-center justify-center p-4">
          <div className="w-full max-w-lg bg-white rounded-3xl p-6 space-y-3 shadow-2xl">
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-base text-[#0F172A]">Attendee CSV ({csvModal.count})</h3>
              <button onClick={() => setCsvModal(null)}>
                <X className="w-5 h-5 text-[#475569]" />
              </button>
            </div>
            <pre className="bg-[#F6F7FB] p-3 rounded-xl text-xs font-mono-timer overflow-auto max-h-56">
              {csvModal.csv}
            </pre>
          </div>
        </div>
      )}
    </div>
  );
}
