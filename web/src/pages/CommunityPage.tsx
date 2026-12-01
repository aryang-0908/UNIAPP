import { useEffect, useState } from "react";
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
} from "lucide-react";
import { apiRequest, type UserProfile } from "../api/client";
import { AnimatedEntrance, QRMatrixSvg, TextStagger } from "../components/MotionPrimitives";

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

function countdownLabel(iso: string | null) {
  if (!iso) return "OPEN";
  const diff = new Date(iso).getTime() - Date.now();
  if (diff <= 0) return "LIVE NOW";
  const hrs = Math.floor(diff / 3600000);
  const mins = Math.floor((diff % 3600000) / 60000);
  return `${hrs}H ${mins}M LEFT`;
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
    if (initialSub === "events" || initialSub === "hackathons" || initialSub === "ffcs")
      setSub(initialSub);
  }, [initialSub]);

  const [ffcs, setFfcs] = useState<any>(null);
  const [selectedFriends, setSelectedFriends] = useState<number[]>([2, 3]);
  const [rawFfcsText, setRawFfcsText] = useState("");
  const [ffcsBanner, setFfcsBanner] = useState<string | null>(null);
  const [events, setEvents] = useState<EventItem[]>([]);
  const [hackFilter, setHackFilter] = useState<
    "All" | "Ongoing" | "Cash Prize" | "Beginner-Friendly" | "AI" | "Hardware"
  >("All");
  const [regModalEvent, setRegModalEvent] = useState<EventItem | null>(null);
  const [formAnswers, setFormAnswers] = useState<Record<string, string>>({});
  const [qrTicket, setQrTicket] = useState<{ title: string; venue: string; token: string } | null>(
    null
  );
  const [lftEventId, setLftEventId] = useState<number | null>(null);
  const [lftSkills, setLftSkills] = useState("React, TypeScript, UI/UX");
  const [lftPitch, setLftPitch] = useState("");
  const [createEventOpen, setCreateEventOpen] = useState(false);
  const [newEvTitle, setNewEvTitle] = useState("");
  const [newEvVenue, setNewEvVenue] = useState("SJT 308");
  const [newEvType, setNewEvType] = useState<"event" | "hackathon">("event");
  const [newEvFields, setNewEvFields] = useState<Array<{ id: string; label: string; type: "text" }>>(
    [{ id: "github", label: "GitHub / Portfolio Link", type: "text" }]
  );
  const [customFieldLabel, setCustomFieldLabel] = useState("");
  const [csvModal, setCsvModal] = useState<{ title: string; csv: string; count: number } | null>(
    null
  );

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

  const toggleSlot = async (slotCode: string) => {
    if (!ffcs) return;
    const exists = ffcs.mySlots.some((s: any) => s.slot === slotCode);
    const nextSlots = exists
      ? ffcs.mySlots.filter((s: any) => s.slot !== slotCode)
      : [...ffcs.mySlots, { slot: slotCode, course: "", venue: "" }];
    await apiRequest("/timetables/slots", { method: "POST", body: { slots: nextSlots } });
    setFfcsBanner(`Updated slot ${slotCode} — free-slot overlaps recalculated.`);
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
        `Imported ${res.parsed.length} FFCS slots (${res.parsed.map((p) => p.slot).join(", ")})`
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
  const submitRegistration = async () => {
    if (!regModalEvent) return;
    const res = await apiRequest<{ registration: { qrToken: string } }>(
      `/events/${regModalEvent.id}/register`,
      { method: "POST", body: { responses: formAnswers } }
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
  const exportCsv = async (ev: EventItem) => {
    const res = await apiRequest<{ csv: string; count: number }>(`/events/${ev.id}/export`);
    setCsvModal({ title: ev.title, csv: res.csv, count: res.count });
  };

  const clubEvents = events.filter((e) => e.type === "event");
  const hackathons = events.filter((e) => {
    if (e.type !== "hackathon") return false;
    if (hackFilter === "All") return true;
    if (hackFilter === "Beginner-Friendly") return e.beginnerFriendly;
    if (hackFilter === "Cash Prize") return e.prizePool.includes("₹");
    if (hackFilter === "Ongoing") return e.tags.includes("Ongoing");
    return e.domain === hackFilter;
  });
  const isClubAdmin = user.role === "club_admin" || user.role === "moderator";

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-border pb-5">
        <div>
          <p className="label-caps mb-2">MOD-02 • ACADEMICS, CLUBS & HACKATHONS</p>
          <h1 className="font-display text-[34px] md:text-[40px] leading-[1.05] tracking-[-0.02em] text-ink">
            <TextStagger text="Campus Community" staggerSec={0.07} durationSec={0.5} />
          </h1>
        </div>
        {isClubAdmin && sub !== "ffcs" && (
          <button onClick={() => setCreateEventOpen(true)} className="cmd-btn cmd-btn-accent">
            <Plus className="w-4 h-4" /> New Event
          </button>
        )}
      </div>

      <div className="inline-flex bento-card p-1 gap-1">
        {(
          [
            ["ffcs", "FFCS Match"],
            ["events", "Club Events"],
            ["hackathons", "Hackathons"],
          ] as const
        ).map(([k, lbl]) => (
          <button
            key={k}
            onClick={() => setSub(k)}
            className={`px-4 py-2 rounded-md text-xs font-semibold transition ${
              sub === k
                ? "bg-ink text-canvas"
                : "text-ink-2 hover:text-ink hover:bg-surface-2"
            }`}
          >
            {lbl}
          </button>
        ))}
      </div>

      {sub === "ffcs" && ffcs && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-7 space-y-5">
            <div className="bento-card p-5 space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <span className="label-caps">01 / SEMESTER TIMETABLE</span>
                  <h2 className="font-semibold text-base text-ink mt-1">Pick your FFCS slots</h2>
                </div>
                <span className="slot-badge bg-success-soft text-success font-telemetry">
                  {ffcs.mySlots.length} ACTIVE
                </span>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                {ffcs.catalog.map((item: any) => {
                  const active = ffcs.mySlots.some((s: any) => s.slot === item.slot);
                  return (
                    <button
                      key={item.slot}
                      onClick={() => toggleSlot(item.slot)}
                      className={`text-left p-3 rounded-lg border transition ${
                        active
                          ? "bg-ink border-ink text-canvas"
                          : "bg-surface-2 border-border text-ink hover:border-accent"
                      }`}
                    >
                      <div className="flex items-center justify-between gap-1">
                        <p className="font-telemetry text-xs font-bold">{item.slot}</p>
                        {active && <span className="w-1.5 h-1.5 rounded-full bg-accent" />}
                      </div>
                      <p
                        className={`text-[11px] truncate mt-1 ${
                          active ? "text-ink-3" : "text-ink-2"
                        }`}
                      >
                        {item.defaultCourse}
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="bento-card p-5 space-y-3">
              <div>
                <span className="label-caps">02 / BULK PARSER</span>
                <h2 className="font-semibold text-base text-ink mt-1">Import FFCS text / HTML</h2>
              </div>
              <textarea
                value={rawFfcsText}
                onChange={(e) => setRawFfcsText(e.target.value)}
                rows={3}
                placeholder="Paste FFCS export e.g. 'A1 - Machine Learning - SJT 308, L31+L32 - Deep Learning Lab'"
                className="cmd-input w-full"
              />
              <div className="flex flex-wrap gap-2.5">
                <button
                  onClick={() =>
                    setRawFfcsText(
                      "A1 - Machine Learning - SJT 308\nB1 - Distributed Systems - SJT 402\nL31+L32 - Deep Learning Lab - PRP 320"
                    )
                  }
                  className="cmd-btn cmd-btn-ghost"
                >
                  Paste sample
                </button>
                <button onClick={parseFfcsText} className="cmd-btn cmd-btn-accent">
                  Parse & sync slots
                </button>
              </div>
              {ffcsBanner && (
                <p className="font-telemetry text-xs font-semibold text-success bg-success-soft px-3 py-2 rounded-lg">
                  {ffcsBanner}
                </p>
              )}
            </div>
          </div>

          <div className="lg:col-span-5 bento-card p-5 space-y-4 h-fit">
            <div>
              <span className="label-caps">03 / COHORT MATRIX</span>
              <h2 className="font-semibold text-base text-ink mt-1">Compare with mutual friends</h2>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {ffcs.friends.map((f: any) => {
                const on = selectedFriends.includes(f.id);
                return (
                  <button
                    key={f.id}
                    onClick={() => toggleFriend(f.id)}
                    className={`slot-badge border transition cursor-pointer ${
                      on
                        ? "bg-accent-soft border-accent text-accent"
                        : "bg-surface-2 border-border text-ink-2 hover:border-border-strong"
                    }`}
                  >
                    {on ? "✓ " : "+ "}
                    {f.name}
                  </button>
                );
              })}
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <p className="label-caps">Common free slots</p>
                <span className="font-telemetry text-[11px] font-bold text-success">
                  {ffcs.freeWindows.length} WINDOWS
                </span>
              </div>
              {ffcs.freeWindows.slice(0, 5).map((w: any, i: number) => (
                <div
                  key={i}
                  className="flex items-center gap-2 bg-success-soft/60 border border-success/20 px-3 py-1.5 rounded-lg min-h-[34px]"
                >
                  <Clock className="w-3.5 h-3.5 text-success shrink-0" />
                  <span className="font-telemetry text-[11px] font-semibold text-ink truncate">
                    {w.label} • {w.members.join(", ")} free
                  </span>
                </div>
              ))}
            </div>

            <div className="space-y-1.5 pt-3 border-t border-border">
              <p className="label-caps">Classmate slot overlaps</p>
              {ffcs.overlaps.map((o: any) => (
                <div
                  key={o.slot}
                  className="flex items-center gap-2.5 bg-surface-2 border border-border px-2.5 py-1.5 rounded-lg min-h-[34px]"
                >
                  <span className="font-telemetry text-[11px] font-bold bg-ink text-canvas px-2 py-0.5 rounded shrink-0">
                    {o.slot}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-bold text-ink truncate">
                      {o.course} •{" "}
                      <span className="font-telemetry text-[11px] font-normal text-ink-3">
                        {o.venue}
                      </span>
                    </p>
                    <p className="font-telemetry text-[10px] text-ink-3 truncate">
                      {o.members.map((m: any) => m.name.split(" ")[0]).join(", ")}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {sub === "events" && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {clubEvents.map((ev, idx) => (
            <AnimatedEntrance key={ev.id} delay={idx * 0.04}>
              <div className="bento-card bento-card-interactive p-5 space-y-4 h-full flex flex-col justify-between">
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="slot-badge bg-accent-soft text-accent">
                      <CheckCircle2 className="w-3 h-3" /> {ev.clubName}
                    </span>
                    <span className="font-telemetry text-[11px] font-semibold text-ink-3">
                      {ev.registeredCount}/{ev.capacity} REG
                    </span>
                  </div>
                  <h3 className="font-display text-[22px] leading-tight text-ink">{ev.title}</h3>
                  <div className="flex flex-wrap items-center gap-3 font-telemetry text-[11px] text-ink-2">
                    <span className="inline-flex items-center gap-1">
                      <MapPin className="w-3.5 h-3.5" /> {ev.venue}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Calendar className="w-3.5 h-3.5" /> {countdownLabel(ev.startAt)}
                    </span>
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-2 pt-3 border-t border-border">
                  {ev.myRegistration ? (
                    <button
                      onClick={() =>
                        setQrTicket({
                          title: ev.title,
                          venue: ev.venue,
                          token: ev.myRegistration!.qrToken,
                        })
                      }
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md bg-success-soft text-success text-xs font-bold hover:opacity-90 transition"
                    >
                      <QrCode className="w-4 h-4" /> View QR ticket
                    </button>
                  ) : (
                    <button
                      onClick={() => {
                        setFormAnswers({});
                        setRegModalEvent(ev);
                      }}
                      className="cmd-btn cmd-btn-accent"
                    >
                      1-Tap register
                    </button>
                  )}
                  {isClubAdmin && (
                    <button onClick={() => exportCsv(ev)} className="cmd-btn cmd-btn-ghost">
                      <Download className="w-3.5 h-3.5" /> Export CSV
                    </button>
                  )}
                </div>
              </div>
            </AnimatedEntrance>
          ))}
          {!clubEvents.length && (
            <div className="md:col-span-2 bento-card p-10 text-center">
              <p className="font-telemetry text-xs text-ink-3">No club events yet.</p>
            </div>
          )}
        </div>
      )}

      {sub === "hackathons" && (
        <div className="space-y-4">
          <div className="flex flex-wrap gap-2">
            {(
              ["All", "Ongoing", "Cash Prize", "Beginner-Friendly", "AI", "Hardware"] as const
            ).map((f) => (
              <button
                key={f}
                onClick={() => setHackFilter(f)}
                className={`slot-badge border transition cursor-pointer ${
                  hackFilter === f
                    ? "bg-ink text-canvas border-ink"
                    : "bg-surface text-ink-2 border-border hover:border-border-strong"
                }`}
              >
                {f.toUpperCase()}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {hackathons.map((ev, idx) => (
              <AnimatedEntrance key={ev.id} delay={idx * 0.04}>
                <div className="bento-card bento-card-interactive p-5 space-y-4">
                  <div className="flex items-center justify-between gap-2">
                    <span className="slot-badge bg-success-soft text-success">
                      <Trophy className="w-3 h-3" /> {ev.prizePool || "Campus Hackathon"}
                    </span>
                    <span className="font-telemetry text-[11px] font-bold text-warning">
                      REG: {countdownLabel(ev.regDeadline)}
                    </span>
                  </div>
                  <h3 className="font-display text-[22px] leading-tight text-ink">{ev.title}</h3>
                  <p className="font-telemetry text-[11px] text-ink-2">
                    {ev.clubName} • {ev.venue} • TEAM: {countdownLabel(ev.teamDeadline)}
                  </p>

                  <div className="flex flex-wrap gap-2 pt-1">
                    {ev.myRegistration ? (
                      <button
                        onClick={() =>
                          setQrTicket({
                            title: ev.title,
                            venue: ev.venue,
                            token: ev.myRegistration!.qrToken,
                          })
                        }
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md bg-success-soft text-success text-xs font-bold"
                      >
                        <QrCode className="w-4 h-4" /> QR pass ready
                      </button>
                    ) : (
                      <button
                        onClick={() => {
                          setFormAnswers({});
                          setRegModalEvent(ev);
                        }}
                        className="cmd-btn cmd-btn-accent"
                      >
                        Register team
                      </button>
                    )}
                    <button
                      onClick={() => setLftEventId(lftEventId === ev.id ? null : ev.id)}
                      className="cmd-btn cmd-btn-ghost !text-accent"
                    >
                      <Code2 className="w-3.5 h-3.5" /> Post LFT
                    </button>
                  </div>

                  {lftEventId === ev.id && (
                    <div className="bg-surface-2 border border-border p-3 rounded-lg space-y-2">
                      <input
                        value={lftSkills}
                        onChange={(e) => setLftSkills(e.target.value)}
                        placeholder="Skills (comma-separated)"
                        className="cmd-input w-full"
                      />
                      <input
                        value={lftPitch}
                        onChange={(e) => setLftPitch(e.target.value)}
                        placeholder="Short team pitch..."
                        className="cmd-input w-full"
                      />
                      <button onClick={() => submitLft(ev.id)} className="cmd-btn cmd-btn-accent w-full">
                        Publish looking-for-team tag
                      </button>
                    </div>
                  )}

                  {ev.lftPosts.length > 0 && (
                    <div className="pt-3 border-t border-border space-y-2">
                      <p className="inline-flex items-center gap-1.5 label-caps">
                        <Users className="w-3.5 h-3.5" /> Looking for team ({ev.lftPosts.length})
                      </p>
                      {ev.lftPosts.map((lft) => (
                        <div
                          key={lft.id}
                          className="flex items-center gap-3 bg-surface-2 border border-border p-3 rounded-lg"
                        >
                          <div className="flex-1 min-w-0">
                            <p className="text-xs font-bold text-ink">
                              {lft.userName}{" "}
                              <span className="font-telemetry text-[11px] font-normal text-ink-3">
                                ({lft.userBranch})
                              </span>
                            </p>
                            <p className="text-xs text-ink-2 mt-0.5">{lft.pitch}</p>
                            <div className="flex flex-wrap gap-1 mt-1.5">
                              {lft.skills.map((s) => (
                                <span key={s} className="slot-badge bg-accent-soft text-accent">
                                  {s}
                                </span>
                              ))}
                            </div>
                          </div>
                          {lft.userId !== user.id && (
                            <button
                              onClick={() => startDm(lft.userId)}
                              className="w-9 h-9 rounded-lg bg-accent text-accent-fg flex items-center justify-center shrink-0 hover:opacity-90 transition"
                              title="Message teammate"
                              aria-label="Message teammate"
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
            {!hackathons.length && (
              <div className="lg:col-span-2 bento-card p-10 text-center">
                <p className="font-telemetry text-xs text-ink-3">No hackathons match this filter.</p>
              </div>
            )}
          </div>
        </div>
      )}

      {regModalEvent && (
        <div
          className="fixed inset-0 z-50 bg-ink/60 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setRegModalEvent(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md bento-modal p-6 space-y-5"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-display text-[22px] leading-tight text-ink">
                {regModalEvent.title}
              </h3>
              <button
                onClick={() => setRegModalEvent(null)}
                className="cmd-btn cmd-btn-ghost !p-1.5"
                aria-label="Close"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="bg-success-soft border border-success/20 p-3 rounded-lg">
              <p className="label-caps !text-success">AUTO-FILLED STUDENT PROFILE</p>
              <p className="font-telemetry text-xs font-semibold text-ink mt-0.5">
                {user.name} • {user.regNo} • {user.branch}
              </p>
            </div>

            {regModalEvent.formSchema.map((field) => (
              <div key={field.id} className="space-y-1.5">
                <label className="block label-caps">{field.label}</label>
                {field.options ? (
                  <div className="flex flex-wrap gap-1.5">
                    {field.options.map((opt) => (
                      <button
                        key={opt}
                        type="button"
                        onClick={() => setFormAnswers((p) => ({ ...p, [field.id]: opt }))}
                        className={`slot-badge border transition ${
                          formAnswers[field.id] === opt
                            ? "bg-ink text-canvas border-ink"
                            : "bg-surface-2 text-ink-2 border-border"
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
                    placeholder={field.placeholder || "Enter value..."}
                    className="cmd-input w-full"
                  />
                )}
              </div>
            ))}

            <button onClick={submitRegistration} className="cmd-btn cmd-btn-accent w-full !py-3">
              Submit & generate QR ticket
            </button>
          </div>
        </div>
      )}

      {qrTicket && (
        <div
          className="fixed inset-0 z-50 bg-ink/60 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setQrTicket(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-sm bento-hero p-7 text-center space-y-4"
          >
            <div className="flex items-center justify-between">
              <span className="label-caps !text-accent">VERIFIED ENTRY PASS</span>
              <button
                onClick={() => setQrTicket(null)}
                className="cmd-btn cmd-btn-ghost !p-1.5 !bg-white/5 !border-border !text-canvas"
                aria-label="Close"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <Sparkles className="w-6 h-6 text-accent mx-auto" />
            <h3 className="font-display text-[22px] leading-tight text-canvas">{qrTicket.title}</h3>
            <p className="font-telemetry text-[11px] text-ink-3">
              {qrTicket.venue} • {user.name} ({user.regNo})
            </p>
            <div className="py-2 flex justify-center">
              <QRMatrixSvg token={qrTicket.token} size={148} />
            </div>
            <p className="font-telemetry text-xs font-bold text-accent tracking-wider">
              {qrTicket.token}
            </p>
          </div>
        </div>
      )}

      {createEventOpen && (
        <div
          className="fixed inset-0 z-50 bg-ink/60 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setCreateEventOpen(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md bento-modal p-6 space-y-4"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-display text-[22px] leading-tight text-ink">
                Create event + dynamic form
              </h3>
              <button
                onClick={() => setCreateEventOpen(false)}
                className="cmd-btn cmd-btn-ghost !p-1.5"
                aria-label="Close"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex gap-2">
              {(["event", "hackathon"] as const).map((t) => (
                <button
                  key={t}
                  onClick={() => setNewEvType(t)}
                  className={`slot-badge border ${
                    newEvType === t
                      ? "bg-ink text-canvas border-ink"
                      : "bg-surface-2 text-ink-2 border-border"
                  }`}
                >
                  {t.toUpperCase()}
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
              placeholder="Venue (e.g. SJT 308)"
              className="cmd-input w-full"
            />

            <div>
              <p className="label-caps mb-1.5">Dynamic form fields ({newEvFields.length})</p>
              <div className="space-y-1 mb-2">
                {newEvFields.map((f) => (
                  <p key={f.id} className="font-telemetry text-xs text-ink-2">
                    • {f.label}
                  </p>
                ))}
              </div>
              <div className="flex gap-2">
                <input
                  value={customFieldLabel}
                  onChange={(e) => setCustomFieldLabel(e.target.value)}
                  placeholder="Add custom form field..."
                  className="cmd-input flex-1"
                />
                <button
                  onClick={() => {
                    if (!customFieldLabel.trim()) return;
                    setNewEvFields((p) => [
                      ...p,
                      {
                        id: `f_${Date.now()}`,
                        label: customFieldLabel.trim(),
                        type: "text",
                      },
                    ]);
                    setCustomFieldLabel("");
                  }}
                  className="cmd-btn cmd-btn-ghost"
                  aria-label="Add field"
                >
                  <Plus className="w-4 h-4 text-accent" />
                </button>
              </div>
            </div>

            <button onClick={createClubEvent} className="cmd-btn cmd-btn-accent w-full !py-3">
              Publish event & auto-group chat
            </button>
          </div>
        </div>
      )}

      {csvModal && (
        <div
          className="fixed inset-0 z-50 bg-ink/60 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setCsvModal(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-lg bento-modal p-6 space-y-4"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-semibold text-[15px] text-ink">
                Attendee CSV{" "}
                <span className="font-telemetry text-xs text-ink-3">({csvModal.count})</span>
              </h3>
              <button
                onClick={() => setCsvModal(null)}
                className="cmd-btn cmd-btn-ghost !p-1.5"
                aria-label="Close"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <pre className="bg-surface-2 border border-border p-3 rounded-lg font-telemetry text-xs overflow-auto max-h-64 text-ink">
              {csvModal.csv}
            </pre>
          </div>
        </div>
      )}
    </div>
  );
}
