import { useEffect, useState } from "react";
import {
  Calendar,
  Check,
  CheckCircle2,
  Clock,
  Code2,
  Copy,
  Download,
  List,
  MapPin,
  MessageCircle,
  Plus,
  QrCode,
  Search,
  Trophy,
  Users,
  X,
} from "lucide-react";
import { apiRequest, type UserProfile } from "../api/client";
import { AnimatedEntrance, InlineDrawer, QRMatrixSvg } from "../components/MotionPrimitives";

interface EventItem {
  id: number;
  clubName: string;
  title: string;
  type: "event" | "hackathon";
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
  formSchema: Array<{
    id: string;
    label: string;
    type: string;
    options?: string[];
    placeholder?: string;
  }>;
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

const WEEK_DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri"] as const;
const TIME_BANDS = [
  { start: "08:00", label: "08:00" },
  { start: "09:00", label: "09:00" },
  { start: "10:00", label: "10:00" },
  { start: "11:00", label: "11:00" },
  { start: "12:00", label: "12:00" },
  { start: "14:00", label: "14:00" },
];

function countdownLabel(iso: string | null) {
  if (!iso) return "Open";
  const diff = new Date(iso).getTime() - Date.now();
  if (diff <= 0) return "Live now";
  const hrs = Math.floor(diff / 3600000);
  const mins = Math.floor((diff % 3600000) / 60000);
  return `${hrs}h ${mins}m left`;
}

export function CommunityPage({
  user,
  initialSub = "ffcs",
  onOpenChat,
}: {
  user: UserProfile;
  initialSub?: string;
  onOpenChat: (chatId: number) => void;
}) {
  const [sub, setSub] = useState<"ffcs" | "events" | "hackathons">(
    initialSub === "events" || initialSub === "hackathons" ? initialSub : "ffcs"
  );

  useEffect(() => {
    if (initialSub === "events" || initialSub === "hackathons" || initialSub === "ffcs") {
      setSub(initialSub);
    }
  }, [initialSub]);

  const [ffcs, setFfcs] = useState<any>(null);
  const [ffcsView, setFfcsView] = useState<"day" | "all">("day");
  const [selectedDay, setSelectedDay] = useState<(typeof WEEK_DAYS)[number]>("Tue");
  const [selectedFriends, setSelectedFriends] = useState<number[]>([2, 3]);
  const [rawFfcsText, setRawFfcsText] = useState("");
  const [ffcsBanner, setFfcsBanner] = useState<string | null>(null);

  const [events, setEvents] = useState<EventItem[]>([]);
  const [eventQuery, setEventQuery] = useState("");
  const [hackFilter, setHackFilter] = useState<
    "All" | "Ongoing" | "Cash Prize" | "Beginner-Friendly" | "AI" | "Hardware"
  >("All");

  const [regEventId, setRegEventId] = useState<number | null>(null);
  const [qrEventId, setQrEventId] = useState<number | null>(null);
  const [csvDrawer, setCsvDrawer] = useState<{ eventId: number; csv: string; count: number } | null>(
    null
  );
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [formAnswers, setFormAnswers] = useState<Record<string, string>>({});

  const [lftEventId, setLftEventId] = useState<number | null>(null);
  const [lftSkills, setLftSkills] = useState("React, TypeScript, UI/UX");
  const [lftPitch, setLftPitch] = useState("");

  const [createEventOpen, setCreateEventOpen] = useState(false);
  const [newEvTitle, setNewEvTitle] = useState("");
  const [newEvVenue, setNewEvVenue] = useState("SJT 308");
  const [newEvType, setNewEvType] = useState<"event" | "hackathon">("event");
  const [newEvFields, setNewEvFields] = useState<Array<{ id: string; label: string; type: "text" }>>(
    [{ id: "github", label: "GitHub or portfolio link", type: "text" }]
  );
  const [customFieldLabel, setCustomFieldLabel] = useState("");

  const loadFfcs = async (friendIds = selectedFriends) => {
    const q = friendIds.length ? `?friendIds=${friendIds.join(",")}` : "";
    const res = await apiRequest(`/timetables/match${q}`);
    setFfcs(res);
  };

  const loadEvents = async () => {
    const res = await apiRequest<{ events: EventItem[] }>("/events");
    setEvents(res.events);
  };

  useEffect(() => {
    loadFfcs().catch(() => {});
    loadEvents().catch(() => {});
  }, [user.id]);

  const copyText = (key: string, text: string) => {
    navigator.clipboard?.writeText(text).catch(() => {});
    setCopiedId(key);
    setTimeout(() => setCopiedId(null), 1800);
  };

  const downloadCsv = (title: string, csv: string) => {
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${title.toLowerCase().replace(/[^a-z0-9]+/g, "-")}-attendees.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const toggleSlot = async (slotCode: string) => {
    if (!ffcs) return;
    const exists = ffcs.mySlots.some((s: any) => s.slot === slotCode);
    const nextSlots = exists
      ? ffcs.mySlots.filter((s: any) => s.slot !== slotCode)
      : [...ffcs.mySlots, { slot: slotCode, course: "", venue: "" }];
    await apiRequest("/timetables/slots", { method: "POST", body: { slots: nextSlots } });
    setFfcsBanner(`Updated slot ${slotCode}`);
    await loadFfcs();
  };

  const parseFfcsText = async () => {
    setFfcsBanner(null);
    try {
      const res = await apiRequest<{ parsed: Array<{ slot: string }> }>("/timetables/parse", {
        method: "POST",
        body: { rawText: rawFfcsText, save: true },
      });
      setRawFfcsText("");
      setFfcsBanner(
        `Imported ${res.parsed.length} slots (${res.parsed.map((p) => p.slot).join(", ")})`
      );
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

  const submitRegistration = async (ev: EventItem) => {
    await apiRequest(`/events/${ev.id}/register`, {
      method: "POST",
      body: { responses: formAnswers },
    });
    setRegEventId(null);
    setFormAnswers({});
    await loadEvents();
    setQrEventId(ev.id);
  };

  const submitLft = async (eventId: number) => {
    if (!lftPitch.trim()) return;
    await apiRequest(`/hackathons/${eventId}/lft`, {
      method: "POST",
      body: {
        skills: lftSkills
          .split(",")
          .map((s) => s.trim())
          .filter(Boolean),
        pitch: lftPitch.trim(),
      },
    });
    setLftEventId(null);
    setLftPitch("");
    await loadEvents();
  };

  const startDm = async (targetUserId: number) => {
    const res = await apiRequest<{ chatId: number }>("/chats/dm", {
      method: "POST",
      body: { targetUserId },
    });
    onOpenChat(res.chatId);
  };

  const createClubEvent = async () => {
    if (!newEvTitle.trim()) return;
    await apiRequest("/events", {
      method: "POST",
      body: {
        title: newEvTitle.trim(),
        venue: newEvVenue.trim(),
        type: newEvType,
        tags: [newEvType === "hackathon" ? "Hackathon" : "Club Event", "Verified"],
        formSchema: newEvFields,
      },
    });
    setCreateEventOpen(false);
    setNewEvTitle("");
    await loadEvents();
  };

  const toggleCsv = async (ev: EventItem) => {
    if (csvDrawer?.eventId === ev.id) {
      setCsvDrawer(null);
      return;
    }
    const res = await apiRequest<{ csv: string; count: number }>(`/events/${ev.id}/export`);
    setCsvDrawer({ eventId: ev.id, csv: res.csv, count: res.count });
  };

  const qLower = eventQuery.trim().toLowerCase();
  const matchesQuery = (ev: EventItem) =>
    !qLower ||
    ev.title.toLowerCase().includes(qLower) ||
    ev.clubName.toLowerCase().includes(qLower) ||
    ev.venue.toLowerCase().includes(qLower);

  const clubEvents = events.filter((e) => e.type === "event" && matchesQuery(e));
  const hackathons = events.filter((e) => {
    if (e.type !== "hackathon" || !matchesQuery(e)) return false;
    if (hackFilter === "All") return true;
    if (hackFilter === "Beginner-Friendly") return e.beginnerFriendly;
    if (hackFilter === "Cash Prize") return e.prizePool.includes("₹");
    if (hackFilter === "Ongoing") return e.tags.includes("Ongoing");
    return e.domain === hackFilter;
  });
  const isClubAdmin = user.role === "club_admin" || user.role === "moderator";

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="font-telemetry text-[11px] text-ink-3 mb-1">
            ┌─ ffcs · clubs · hackathons ─┐
          </p>
          <h1 className="font-display text-[32px] leading-[1.1] text-ink">Schedule &amp; events</h1>
        </div>
        {isClubAdmin && sub !== "ffcs" && (
          <button
            onClick={() => setCreateEventOpen((v) => !v)}
            className="cmd-btn cmd-btn-accent"
          >
            <Plus className="w-4 h-4" strokeWidth={1.5} />
            <span>{createEventOpen ? "Close" : "New event"}</span>
          </button>
        )}
      </div>

      {/* Sub-tabs */}
      <div className="grid grid-cols-3 bento-card p-1 gap-1">
        {(
          [
            ["ffcs", "Timetable"],
            ["events", "Club events"],
            ["hackathons", "Hackathons"],
          ] as const
        ).map(([k, lbl]) => (
          <button
            key={k}
            onClick={() => setSub(k)}
            className={`py-2 rounded-lg text-xs font-medium transition-colors ${
              sub === k ? "bg-ink text-canvas" : "text-ink-2 hover:text-ink hover:bg-surface-2"
            }`}
          >
            {lbl}
          </button>
        ))}
      </div>

      {sub !== "ffcs" && (
        <div className="relative">
          <Search
            className="w-4 h-4 text-ink-3 absolute left-3 top-1/2 -translate-y-1/2"
            strokeWidth={1.5}
          />
          <input
            value={eventQuery}
            onChange={(e) => setEventQuery(e.target.value)}
            placeholder="Search"
            className="cmd-input w-full !pl-9"
          />
        </div>
      )}

      {/* Inline Event Creator */}
      <InlineDrawer open={isClubAdmin && sub !== "ffcs" && createEventOpen}>
        <div className="bento-card p-4 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-medium text-ink">Create event or hackathon</h2>
            <button
              onClick={() => setCreateEventOpen(false)}
              className="p-1 text-ink-3 hover:text-ink"
              aria-label="Close builder"
            >
              <X className="w-4 h-4" strokeWidth={1.5} />
            </button>
          </div>
          <div className="flex gap-2">
            {(["event", "hackathon"] as const).map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => setNewEvType(t)}
                className={`tag-chip border ${
                  newEvType === t
                    ? "bg-ink text-canvas border-ink"
                    : "bg-surface-2 text-ink-2 border-border"
                }`}
              >
                {t === "event" ? "Club event" : "Hackathon"}
              </button>
            ))}
          </div>
          <input
            value={newEvTitle}
            onChange={(e) => setNewEvTitle(e.target.value)}
            placeholder="Event title"
            className="cmd-input w-full"
          />
          <input
            value={newEvVenue}
            onChange={(e) => setNewEvVenue(e.target.value)}
            placeholder="Venue"
            className="cmd-input w-full"
          />
          <div className="space-y-2">
            <p className="label-meta">Form questions ({newEvFields.length})</p>
            <div className="flex flex-wrap gap-1.5">
              {newEvFields.map((f) => (
                <span key={f.id} className="tag-chip bg-surface-2 text-ink border border-border">
                  {f.label}
                </span>
              ))}
            </div>
            <div className="flex gap-2">
              <input
                value={customFieldLabel}
                onChange={(e) => setCustomFieldLabel(e.target.value)}
                placeholder="Add field label"
                className="cmd-input flex-1"
              />
              <button
                type="button"
                onClick={() => {
                  if (!customFieldLabel.trim()) return;
                  setNewEvFields((p) => [
                    ...p,
                    { id: `f_${Date.now()}`, label: customFieldLabel.trim(), type: "text" },
                  ]);
                  setCustomFieldLabel("");
                }}
                className="cmd-btn cmd-btn-ghost"
              >
                <Plus className="w-4 h-4 text-ink-2" strokeWidth={1.5} />
              </button>
            </div>
          </div>
          <button onClick={createClubEvent} className="cmd-btn cmd-btn-accent w-full">
            Publish event
          </button>
        </div>
      </InlineDrawer>

      {/* 1. FFCS SCHEDULE */}
      {sub === "ffcs" && ffcs && (
        <div className="space-y-4">
          <div className="bento-card p-4 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h2 className="text-base font-medium text-ink">
                  {ffcsView === "day" ? "Daily schedule" : "All 12 slots"}
                </h2>
                <p className="text-xs text-ink-2 mt-0.5">Tap any slot to toggle selection</p>
              </div>
              <button
                onClick={() => setFfcsView(ffcsView === "day" ? "all" : "day")}
                className="cmd-btn cmd-btn-ghost !min-h-9 !px-3"
              >
                {ffcsView === "day" ? (
                  <>
                    <List className="w-4 h-4 text-ink-2" strokeWidth={1.5} />
                    <span>All slots</span>
                  </>
                ) : (
                  <>
                    <Calendar className="w-4 h-4 text-ink-2" strokeWidth={1.5} />
                    <span>By day</span>
                  </>
                )}
              </button>
            </div>

            {ffcsView === "day" ? (
              <>
                <div className="grid grid-cols-5 gap-1">
                  {WEEK_DAYS.map((day) => (
                    <button
                      key={day}
                      onClick={() => setSelectedDay(day)}
                      className={`py-2 rounded-lg text-xs font-medium transition-colors ${
                        selectedDay === day
                          ? "bg-ink text-canvas"
                          : "bg-surface-2 text-ink-2 hover:text-ink"
                      }`}
                    >
                      {day}
                    </button>
                  ))}
                </div>

                <div className="space-y-2">
                  {TIME_BANDS.map((band) => {
                    const myMatch = (ffcs.mySlots || []).find((s: any) =>
                      (s.sessions || []).some(
                        (sess: any) => sess.day === selectedDay && sess.start === band.start
                      )
                    );
                    const catalogMatch = (ffcs.catalog || []).find((c: any) =>
                      (c.sessions || []).some(
                        (sess: any) => sess.day === selectedDay && sess.start === band.start
                      )
                    );
                    const freeWin = (ffcs.freeWindows || []).find(
                      (w: any) => w.day === selectedDay && w.start === band.start
                    );

                    if (myMatch) {
                      const overlap = (ffcs.overlaps || []).find(
                        (o: any) => o.slot === myMatch.slot
                      );
                      return (
                        <button
                          key={band.start}
                          onClick={() => toggleSlot(myMatch.slot)}
                          className="w-full p-3 rounded-xl bg-hero border border-hero-border text-left flex items-center gap-3"
                        >
                          <span className="font-telemetry text-xs text-hero-accent w-12 shrink-0">
                            {band.label}
                          </span>
                          <div className="flex-1 min-w-0">
                            <p className="text-sm font-medium text-hero-ink truncate">
                              {myMatch.course}
                            </p>
                            <p className="font-telemetry text-xs text-hero-muted">
                              {myMatch.slot} · {myMatch.venue}
                            </p>
                          </div>
                          {overlap && (
                            <span className="font-telemetry text-xs text-hero-accent shrink-0">
                              +{overlap.members.length} friends
                            </span>
                          )}
                        </button>
                      );
                    }

                    return (
                      <div
                        key={band.start}
                        className={`p-3 rounded-xl border flex items-center justify-between gap-3 ${
                          freeWin
                            ? "bg-success-soft/60 border-success/25"
                            : "bg-surface-2 border-border"
                        }`}
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <span className="font-telemetry text-xs text-ink-2 w-12 shrink-0">
                            {band.label}
                          </span>
                          <p className="text-xs text-ink truncate">
                            {freeWin
                              ? `Shared break (${freeWin.members.join(", ")})`
                              : catalogMatch
                                ? `${catalogMatch.slot} · ${catalogMatch.defaultCourse}`
                                : "Open hour"}
                          </p>
                        </div>
                        {catalogMatch && (
                          <button
                            onClick={() => toggleSlot(catalogMatch.slot)}
                            className="tag-chip bg-surface text-ink border border-border hover:border-border-strong shrink-0"
                          >
                            Add {catalogMatch.slot}
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>
              </>
            ) : (
              <div className="grid grid-cols-2 gap-2">
                {ffcs.catalog.map((item: any) => {
                  const active = ffcs.mySlots.some((s: any) => s.slot === item.slot);
                  return (
                    <button
                      key={item.slot}
                      onClick={() => toggleSlot(item.slot)}
                      className={`text-left p-3 rounded-xl border transition-colors ${
                        active
                          ? "bg-hero border-hero-border text-hero-ink"
                          : "bg-surface-2 border-border text-ink"
                      }`}
                    >
                      <div className="flex items-center justify-between gap-1">
                        <p
                          className={`font-telemetry text-xs font-medium ${
                            active ? "text-hero-accent" : "text-ink"
                          }`}
                        >
                          {item.slot}
                        </p>
                        {active && (
                          <Check className="w-4 h-4 text-hero-accent" strokeWidth={1.5} />
                        )}
                      </div>
                      <p
                        className={`text-xs truncate mt-1 ${
                          active ? "text-hero-muted" : "text-ink-2"
                        }`}
                      >
                        {item.defaultCourse}
                      </p>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Friends Match */}
          <div className="bento-card p-4 space-y-4">
            <div>
              <h2 className="text-base font-medium text-ink">Compare with friends</h2>
              <p className="text-xs text-ink-2 mt-0.5">Select friends to spot common breaks</p>
            </div>
            <div className="flex flex-wrap gap-2">
              {ffcs.friends.map((f: any) => {
                const on = selectedFriends.includes(f.id);
                return (
                  <button
                    key={f.id}
                    onClick={() => toggleFriend(f.id)}
                    className={`tag-chip border transition-colors cursor-pointer ${
                      on
                        ? "bg-accent-soft border-accent text-accent"
                        : "bg-surface-2 border-border text-ink-2"
                    }`}
                  >
                    {f.name}
                  </button>
                );
              })}
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <p className="label-meta">Shared free breaks</p>
                <span className="font-telemetry text-xs text-success">
                  {ffcs.freeWindows.length} open
                </span>
              </div>
              {ffcs.freeWindows.slice(0, 5).map((w: any, i: number) => (
                <div
                  key={i}
                  className="flex items-center gap-2 bg-success-soft/60 border border-success/25 px-3 py-2 rounded-lg"
                >
                  <Clock className="w-4 h-4 text-success shrink-0" strokeWidth={1.5} />
                  <span className="font-telemetry text-xs text-ink truncate">
                    {w.label} · {w.members.join(", ")}
                  </span>
                </div>
              ))}
            </div>

            <div className="space-y-2 pt-2 border-t border-border">
              <p className="label-meta">Shared classes</p>
              {ffcs.overlaps.map((o: any) => (
                <div
                  key={o.slot}
                  className="flex items-center gap-3 bg-surface-2 border border-border px-3 py-2 rounded-lg"
                >
                  <span className="font-telemetry text-xs bg-hero text-hero-accent px-2 py-0.5 rounded shrink-0">
                    {o.slot}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-medium text-ink truncate">
                      {o.course} · <span className="text-ink-2 font-normal">{o.venue}</span>
                    </p>
                    <p className="text-xs text-ink-3 truncate">
                      With {o.members.map((m: any) => m.name.split(" ")[0]).join(", ")}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Import Timetable */}
          <div className="bento-card p-4 space-y-3">
            <h2 className="text-base font-medium text-ink">Import timetable text</h2>
            <textarea
              value={rawFfcsText}
              onChange={(e) => setRawFfcsText(e.target.value)}
              rows={3}
              placeholder="A1 - Machine Learning - SJT 308"
              className="cmd-input w-full"
            />
            <div className="flex flex-wrap gap-2">
              <button
                onClick={() =>
                  setRawFfcsText(
                    "A1 - Machine Learning - SJT 308\nB1 - Distributed Systems - SJT 402\nL31+L32 - Deep Learning Lab - PRP 320"
                  )
                }
                className="cmd-btn cmd-btn-ghost"
              >
                Fill example
              </button>
              <button onClick={parseFfcsText} className="cmd-btn cmd-btn-accent flex-1">
                Parse and sync
              </button>
            </div>
            {ffcsBanner && (
              <p className="font-telemetry text-xs text-success bg-success-soft px-3 py-2 rounded-lg">
                {ffcsBanner}
              </p>
            )}
          </div>
        </div>
      )}

      {/* 2. CLUB EVENTS */}
      {sub === "events" && (
        <div className="space-y-4">
          {clubEvents.map((ev, idx) => {
            const isRegOpen = regEventId === ev.id;
            const isQrOpen = qrEventId === ev.id;
            const isCsvOpen = csvDrawer?.eventId === ev.id;
            return (
              <AnimatedEntrance key={ev.id} delay={idx * 0.03} distance={6}>
                <div className="bento-card p-4 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="tag-chip bg-accent-soft text-accent">
                      <CheckCircle2 className="w-3.5 h-3.5" strokeWidth={1.5} />
                      <span>{ev.clubName}</span>
                    </span>
                    <span className="font-telemetry text-xs text-ink-2">
                      {ev.registeredCount}/{ev.capacity}
                    </span>
                  </div>
                  <h3 className="font-display text-[24px] leading-tight text-ink">{ev.title}</h3>
                  <div className="flex flex-wrap items-center gap-4 font-telemetry text-xs text-ink-2">
                    <span className="inline-flex items-center gap-1.5">
                      <MapPin className="w-4 h-4 text-ink-3" strokeWidth={1.5} /> {ev.venue}
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <Calendar className="w-4 h-4 text-ink-3" strokeWidth={1.5} />{" "}
                      {countdownLabel(ev.startAt)}
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 pt-3 border-t border-border">
                    {ev.myRegistration ? (
                      <button
                        onClick={() => setQrEventId(isQrOpen ? null : ev.id)}
                        className="cmd-btn bg-success-soft text-success"
                      >
                        <QrCode className="w-4 h-4" strokeWidth={1.5} />
                        <span>{isQrOpen ? "Hide pass" : "Show QR ticket"}</span>
                      </button>
                    ) : (
                      <button
                        onClick={() => {
                          setFormAnswers({});
                          setRegEventId(isRegOpen ? null : ev.id);
                        }}
                        className="cmd-btn cmd-btn-accent flex-1"
                      >
                        {isRegOpen ? "Cancel" : "Register"}
                      </button>
                    )}
                    {isClubAdmin && (
                      <button onClick={() => toggleCsv(ev)} className="cmd-btn cmd-btn-ghost">
                        <Download className="w-4 h-4 text-ink-2" strokeWidth={1.5} />
                        <span>{isCsvOpen ? "Hide CSV" : "Export CSV"}</span>
                      </button>
                    )}
                  </div>

                  <InlineDrawer open={isRegOpen && !ev.myRegistration}>
                    <div className="inline-panel p-4 space-y-3">
                      <div className="bg-success-soft border border-success/25 p-2.5 rounded-lg">
                        <p className="font-telemetry text-xs text-ink">
                          {user.name} · {user.regNo} · {user.branch}
                        </p>
                      </div>
                      {ev.formSchema.map((field) => (
                        <div key={field.id} className="space-y-1.5">
                          <label className="block label-meta">{field.label}</label>
                          {field.options ? (
                            <div className="flex flex-wrap gap-1.5">
                              {field.options.map((opt) => (
                                <button
                                  key={opt}
                                  type="button"
                                  onClick={() => setFormAnswers((p) => ({ ...p, [field.id]: opt }))}
                                  className={`tag-chip border transition-colors ${
                                    formAnswers[field.id] === opt
                                      ? "bg-ink text-canvas border-ink"
                                      : "bg-surface text-ink-2 border-border"
                                  }`}
                                >
                                  {opt}
                                </button>
                              ))}
                            </div>
                          ) : (
                            <input
                              value={formAnswers[field.id] || ""}
                              onChange={(e) =>
                                setFormAnswers((p) => ({ ...p, [field.id]: e.target.value }))
                              }
                              placeholder={field.placeholder || "Value"}
                              className="cmd-input w-full"
                            />
                          )}
                        </div>
                      ))}
                      <button
                        onClick={() => submitRegistration(ev)}
                        className="cmd-btn cmd-btn-accent w-full"
                      >
                        Get ticket
                      </button>
                    </div>
                  </InlineDrawer>

                  <InlineDrawer open={isQrOpen && Boolean(ev.myRegistration)}>
                    {ev.myRegistration && (
                      <div className="bento-hero p-4 flex items-center gap-4">
                        <QRMatrixSvg token={ev.myRegistration.qrToken} size={88} />
                        <div className="flex-1 min-w-0 space-y-1.5">
                          <p className="font-telemetry text-[11px] text-hero-accent">
                            +-- ENTRY PASS --+
                          </p>
                          <p className="font-medium text-sm text-hero-ink truncate">{ev.title}</p>
                          <p className="font-telemetry text-xs text-hero-accent">
                            {ev.myRegistration.qrToken}
                          </p>
                          <button
                            type="button"
                            onClick={() => copyText(`qr-${ev.id}`, ev.myRegistration!.qrToken)}
                            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-hero-chip text-xs text-hero-ink"
                          >
                            {copiedId === `qr-${ev.id}` ? (
                              <>
                                <Check className="w-3.5 h-3.5" strokeWidth={1.5} /> Copied
                              </>
                            ) : (
                              <>
                                <Copy className="w-3.5 h-3.5" strokeWidth={1.5} /> Copy code
                              </>
                            )}
                          </button>
                        </div>
                      </div>
                    )}
                  </InlineDrawer>

                  <InlineDrawer open={isCsvOpen && Boolean(csvDrawer)}>
                    {csvDrawer && (
                      <div className="inline-panel p-4 space-y-3">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-medium text-ink">
                            Attendees ({csvDrawer.count})
                          </span>
                          <div className="flex gap-2">
                            <button
                              type="button"
                              onClick={() => copyText(`csv-${ev.id}`, csvDrawer.csv)}
                              className="cmd-btn cmd-btn-ghost !min-h-8 !py-1 !px-3 !text-xs"
                            >
                              <Copy className="w-3.5 h-3.5" strokeWidth={1.5} />
                              <span>{copiedId === `csv-${ev.id}` ? "Copied" : "Copy"}</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => downloadCsv(ev.title, csvDrawer.csv)}
                              className="cmd-btn cmd-btn-accent !min-h-8 !py-1 !px-3 !text-xs"
                            >
                              <Download className="w-3.5 h-3.5" strokeWidth={1.5} />
                              <span>Download</span>
                            </button>
                          </div>
                        </div>
                        <pre className="bg-surface border border-border p-3 rounded-lg font-telemetry text-xs overflow-auto max-h-40 text-ink">
                          {csvDrawer.csv}
                        </pre>
                      </div>
                    )}
                  </InlineDrawer>
                </div>
              </AnimatedEntrance>
            );
          })}
          {!clubEvents.length && (
            <div className="bento-card p-8 text-center">
              <p className="text-sm text-ink-2">No matching club events found</p>
            </div>
          )}
        </div>
      )}

      {/* 3. HACKATHONS */}
      {sub === "hackathons" && (
        <div className="space-y-4">
          <div className="flex gap-2 overflow-x-auto pb-1">
            {(["All", "Ongoing", "Cash Prize", "Beginner-Friendly", "AI", "Hardware"] as const).map(
              (f) => (
                <button
                  key={f}
                  onClick={() => setHackFilter(f)}
                  className={`tag-chip border transition-colors cursor-pointer shrink-0 ${
                    hackFilter === f
                      ? "bg-ink text-canvas border-ink"
                      : "bg-surface text-ink-2 border-border hover:text-ink"
                  }`}
                >
                  {f}
                </button>
              )
            )}
          </div>

          <div className="space-y-4">
            {hackathons.map((ev, idx) => {
              const isRegOpen = regEventId === ev.id;
              const isQrOpen = qrEventId === ev.id;
              return (
                <AnimatedEntrance key={ev.id} delay={idx * 0.03} distance={6}>
                  <div className="bento-card p-4 space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <span className="tag-chip bg-success-soft text-success">
                        <Trophy className="w-3.5 h-3.5" strokeWidth={1.5} />
                        <span>{ev.prizePool || "Campus hackathon"}</span>
                      </span>
                      <span className="font-telemetry text-xs text-warning">
                        {countdownLabel(ev.regDeadline)}
                      </span>
                    </div>
                    <div>
                      <h3 className="font-display text-[24px] leading-tight text-ink">{ev.title}</h3>
                      <p className="text-xs text-ink-2 mt-1">
                        {ev.clubName} · {ev.venue} · Teams close {countdownLabel(ev.teamDeadline)}
                      </p>
                    </div>

                    <div className="flex flex-wrap gap-2">
                      {ev.myRegistration ? (
                        <button
                          onClick={() => setQrEventId(isQrOpen ? null : ev.id)}
                          className="cmd-btn bg-success-soft text-success"
                        >
                          <QrCode className="w-4 h-4" strokeWidth={1.5} />
                          <span>{isQrOpen ? "Hide pass" : "Show QR pass"}</span>
                        </button>
                      ) : (
                        <button
                          onClick={() => {
                            setFormAnswers({});
                            setRegEventId(isRegOpen ? null : ev.id);
                          }}
                          className="cmd-btn cmd-btn-accent flex-1"
                        >
                          {isRegOpen ? "Cancel" : "Register team"}
                        </button>
                      )}
                      <button
                        onClick={() => setLftEventId(lftEventId === ev.id ? null : ev.id)}
                        className="cmd-btn cmd-btn-ghost"
                      >
                        <Code2 className="w-4 h-4 text-ink-2" strokeWidth={1.5} />
                        <span>{lftEventId === ev.id ? "Close" : "Find team"}</span>
                      </button>
                    </div>

                    <InlineDrawer open={isRegOpen && !ev.myRegistration}>
                      <div className="inline-panel p-4 space-y-3">
                        <p className="font-telemetry text-xs text-ink">
                          Registering as {user.name} ({user.regNo})
                        </p>
                        {ev.formSchema.map((field) => (
                          <input
                            key={field.id}
                            value={formAnswers[field.id] || ""}
                            onChange={(e) =>
                              setFormAnswers((p) => ({ ...p, [field.id]: e.target.value }))
                            }
                            placeholder={field.label}
                            className="cmd-input w-full"
                          />
                        ))}
                        <button
                          onClick={() => submitRegistration(ev)}
                          className="cmd-btn cmd-btn-accent w-full"
                        >
                          Submit team pass
                        </button>
                      </div>
                    </InlineDrawer>

                    <InlineDrawer open={isQrOpen && Boolean(ev.myRegistration)}>
                      {ev.myRegistration && (
                        <div className="bento-hero p-4 flex items-center gap-4">
                          <QRMatrixSvg token={ev.myRegistration.qrToken} size={88} />
                          <div className="space-y-1 min-w-0">
                            <p className="font-telemetry text-[11px] text-hero-accent">
                              +-- TEAM PASS --+
                            </p>
                            <p className="font-medium text-sm text-hero-ink truncate">{ev.title}</p>
                            <p className="font-telemetry text-xs text-hero-accent">
                              {ev.myRegistration.qrToken}
                            </p>
                          </div>
                        </div>
                      )}
                    </InlineDrawer>

                    <InlineDrawer open={lftEventId === ev.id}>
                      <div className="inline-panel p-4 space-y-3">
                        <input
                          value={lftSkills}
                          onChange={(e) => setLftSkills(e.target.value)}
                          placeholder="Skills separated by commas"
                          className="cmd-input w-full"
                        />
                        <input
                          value={lftPitch}
                          onChange={(e) => setLftPitch(e.target.value)}
                          placeholder="What teammates you need"
                          className="cmd-input w-full"
                        />
                        <button
                          onClick={() => submitLft(ev.id)}
                          className="cmd-btn cmd-btn-accent w-full"
                        >
                          Post teammate request
                        </button>
                      </div>
                    </InlineDrawer>

                    {ev.lftPosts.length > 0 && (
                      <div className="pt-3 border-t border-border space-y-2">
                        <p className="inline-flex items-center gap-1.5 label-meta">
                          <Users className="w-4 h-4 text-ink-3" strokeWidth={1.5} />
                          <span>Looking for teammates ({ev.lftPosts.length})</span>
                        </p>
                        {ev.lftPosts.map((lft) => (
                          <div
                            key={lft.id}
                            className="flex items-center gap-3 bg-surface-2 border border-border p-3 rounded-xl"
                          >
                            <div className="flex-1 min-w-0">
                              <p className="text-xs font-medium text-ink">
                                {lft.userName}{" "}
                                <span className="text-ink-3 font-normal">({lft.userBranch})</span>
                              </p>
                              <p className="text-xs text-ink-2 mt-0.5">{lft.pitch}</p>
                              <div className="flex flex-wrap gap-1 mt-2">
                                {lft.skills.map((s) => (
                                  <span key={s} className="tag-chip bg-accent-soft text-accent">
                                    {s}
                                  </span>
                                ))}
                              </div>
                            </div>
                            {lft.userId !== user.id && (
                              <button
                                onClick={() => startDm(lft.userId)}
                                className="w-10 h-10 rounded-lg bg-accent text-accent-fg flex items-center justify-center shrink-0"
                                title="Message teammate"
                                aria-label="Message teammate"
                              >
                                <MessageCircle className="w-4 h-4" strokeWidth={1.5} />
                              </button>
                            )}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </AnimatedEntrance>
              );
            })}
            {!hackathons.length && (
              <div className="bento-card p-8 text-center">
                <p className="text-sm text-ink-2">No hackathons match this filter</p>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
