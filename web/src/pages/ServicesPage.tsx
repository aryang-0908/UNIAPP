import { useEffect, useState } from "react";
import {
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
} from "lucide-react";
import { apiRequest, getWsUrl, type UserProfile } from "../api/client";
import { AnimatedEntrance, FlipCard3D, QRMatrixSvg, TextStagger } from "../components/MotionPrimitives";
import { ReportModal } from "../components/ReportModal";

export function ServicesPage({
  user,
  initialSub = "lost",
  initialChatId = null,
}: {
  user: UserProfile;
  initialSub?: string;
  initialChatId?: number | null;
}) {
  const [sub, setSub] = useState<"lost" | "chat" | "gym" | "polls">(
    initialSub === "chat" || initialSub === "gym" || initialSub === "polls" ? initialSub : "lost"
  );
  useEffect(() => {
    if (initialSub === "lost" || initialSub === "chat" || initialSub === "gym" || initialSub === "polls") {
      setSub(initialSub);
    }
  }, [initialSub]);

  const [lfPosts, setLfPosts] = useState<any[]>([]);
  const [lfFilter, setLfFilter] = useState<"all" | "lost" | "found">("all");
  const [newLfOpen, setNewLfOpen] = useState(false);
  const [lfType, setLfType] = useState<"lost" | "found">("found");
  const [lfTitle, setLfTitle] = useState("");
  const [lfCat, setLfCat] = useState("Electronics");
  const [lfLoc, setLfLoc] = useState("");
  const [lfPrompt, setLfPrompt] = useState("");
  const [claimPost, setClaimPost] = useState<any>(null);
  const [claimAnswer, setClaimAnswer] = useState("");
  const [chats, setChats] = useState<any[]>([]);
  const [activeChat, setActiveChat] = useState<any>(null);
  const [messages, setMessages] = useState<any[]>([]);
  const [chatInput, setChatInput] = useState("");
  const [replyQuote, setReplyQuote] = useState("");
  const [gym, setGym] = useState<any>(null);
  const [gymSlot, setGymSlot] = useState("Morning (6:00–7:30 AM)");
  const [gymPlan, setGymPlan] = useState("Semester Pass (₹3,600)");
  const [gymReceipt, setGymReceipt] = useState("UPI-VIT-508219");
  const [medicalAck, setMedicalAck] = useState(true);
  const [polls, setPolls] = useState<any[]>([]);
  const [announcements, setAnnouncements] = useState<any[]>([]);
  const [newAnn, setNewAnn] = useState("");
  const [newPollQ, setNewPollQ] = useState("");
  const [newPollOpts, setNewPollOpts] = useState("Option A, Option B, Option C");
  const [reportTarget, setReportTarget] = useState<{
    targetType: "lost_found" | "message";
    targetId: number;
    label: string;
  } | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const loadMessages = async (chatId: number) => {
    const res = await apiRequest<{ messages: any[] }>(`/chats/${chatId}/messages`);
    setMessages(res.messages);
  };

  const loadAll = async () => {
    try {
      const [lfRes, cRes, gRes, pRes] = await Promise.all([
        apiRequest<{ posts: any[] }>("/lost-found"),
        apiRequest<{ chats: any[] }>("/chats"),
        apiRequest<any>("/gym"),
        apiRequest<any>("/polls"),
      ]);
      setLfPosts(lfRes.posts);
      setChats(cRes.chats);
      setGym(gRes);
      setPolls(pRes.polls);
      setAnnouncements(pRes.announcements);
      const target = initialChatId
        ? cRes.chats.find((c) => c.id === initialChatId)
        : cRes.chats[0];
      if (target && !activeChat) {
        setActiveChat(target);
        loadMessages(target.id);
      }
    } catch {
      /* ignore */
    }
  };

  useEffect(() => {
    loadAll();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user.id, initialChatId]);

  useEffect(() => {
    let ws: WebSocket | null = null;
    try {
      ws = new WebSocket(getWsUrl());
      ws.onmessage = (ev) => {
        try {
          const parsed = JSON.parse(ev.data);
          if (parsed.event === "chat:message") {
            if (activeChat && parsed.payload.chatId === activeChat.id) loadMessages(activeChat.id);
            apiRequest<{ chats: any[] }>("/chats").then((r) => setChats(r.chats));
          } else if (parsed.event === "chat:reaction") {
            if (activeChat) loadMessages(activeChat.id);
          } else if (parsed.event === "poll:update" || parsed.event === "announcement:new") {
            apiRequest<any>("/polls").then((p) => {
              setPolls(p.polls);
              setAnnouncements(p.announcements);
            });
          }
        } catch {
          /* ignore */
        }
      };
    } catch {
      /* ignore */
    }
    return () => ws?.close();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeChat?.id]);

  const createLfPost = async () => {
    if (!lfTitle.trim() || !lfLoc.trim()) return;
    await apiRequest("/lost-found", {
      method: "POST",
      body: {
        type: lfType,
        title: lfTitle.trim(),
        category: lfCat,
        location: lfLoc.trim(),
        verificationPrompt: lfType === "found" ? lfPrompt.trim() : "",
      },
    });
    setNewLfOpen(false);
    setLfTitle("");
    setLfLoc("");
    setLfPrompt("");
    await loadAll();
  };
  const submitClaim = async () => {
    if (!claimPost || !claimAnswer.trim()) return;
    await apiRequest(`/lost-found/${claimPost.id}/claim`, {
      method: "POST",
      body: { answer: claimAnswer.trim() },
    });
    setClaimPost(null);
    setClaimAnswer("");
    setToast("Verification answer sent securely to finder!");
    await loadAll();
  };
  const approveClaim = async (claimId: number) => {
    const res = await apiRequest<{ chatId: number }>(`/lost-found/claims/${claimId}/approve`, {
      method: "POST",
    });
    setToast("Match approved! 1:1 Handover chat opened.");
    await loadAll();
    setSub("chat");
    const cList = await apiRequest<{ chats: any[] }>("/chats");
    const target = cList.chats.find((c) => c.id === res.chatId);
    if (target) {
      setActiveChat(target);
      await loadMessages(target.id);
    }
  };
  const sendMessage = async () => {
    if (!activeChat || !chatInput.trim()) return;
    await apiRequest(`/chats/${activeChat.id}/messages`, {
      method: "POST",
      body: { content: chatInput.trim(), replyToText: replyQuote },
    });
    setChatInput("");
    setReplyQuote("");
    await loadMessages(activeChat.id);
  };
  const reactMessage = async (msgId: number, emoji: string) => {
    await apiRequest(`/messages/${msgId}/react`, { method: "POST", body: { emoji } });
    if (activeChat) await loadMessages(activeChat.id);
  };
  const toggleMute = async (chatId: number) => {
    await apiRequest(`/chats/${chatId}/mute`, { method: "POST" });
    await loadAll();
  };
  const submitGymApp = async () => {
    if (!medicalAck) return setToast("Please confirm the medical declaration first.");
    await apiRequest("/gym/apply", {
      method: "POST",
      body: { slot: gymSlot, plan: gymPlan, medicalAck: true, receiptRef: gymReceipt },
    });
    setToast("Gym application submitted for Facility Admin review!");
    await loadAll();
  };
  const reviewGym = async (id: number, decision: "approved" | "rejected") => {
    await apiRequest(`/gym/${id}/review`, { method: "POST", body: { decision } });
    await loadAll();
  };
  const votePoll = async (pollId: number, optionIndex: number) => {
    await apiRequest(`/polls/${pollId}/vote`, { method: "POST", body: { optionIndex } });
    await loadAll();
  };
  const publishLiveAnnouncement = async () => {
    if (!newAnn.trim()) return;
    await apiRequest("/announcements", {
      method: "POST",
      body: { clubName: `${user.name} (Live Mode)`, message: newAnn.trim(), severity: "urgent" },
    });
    setNewAnn("");
    await loadAll();
  };
  const publishPoll = async () => {
    if (!newPollQ.trim()) return;
    const opts = newPollOpts
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);
    if (opts.length < 2) return;
    await apiRequest("/polls", { method: "POST", body: { question: newPollQ.trim(), options: opts } });
    setNewPollQ("");
    await loadAll();
  };

  const shownLf = lfFilter === "all" ? lfPosts : lfPosts.filter((p) => p.type === lfFilter);
  const isClubAdmin = user.role === "club_admin" || user.role === "moderator";
  const isGymAdmin = user.role === "gym_admin" || user.role === "moderator";

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-border pb-5">
        <div>
          <p className="label-caps mb-2">MOD-04 • CAMPUS SERVICES & REAL-TIME</p>
          <h1 className="font-display text-[34px] md:text-[40px] leading-[1.05] tracking-[-0.02em] text-ink">
            <TextStagger text="Explore & Utilities" staggerSec={0.07} durationSec={0.5} />
          </h1>
        </div>
        {sub === "lost" && (
          <button
            onClick={() => setNewLfOpen(true)}
            className="cmd-btn cmd-btn-accent"
          >
            <Plus className="w-4 h-4" /> Post item
          </button>
        )}
      </div>

      {toast && (
        <button
          onClick={() => setToast(null)}
          className="w-full text-left bg-ink text-accent border border-border px-4 py-3 rounded-lg font-telemetry text-xs font-semibold hover:bg-surface-2 transition"
        >
          {toast}
        </button>
      )}

      <div className="inline-flex bento-card p-1 gap-1 flex-wrap">
        {(
          [
            ["lost", "Lost & Found"],
            ["chat", "Messages"],
            ["gym", "Gym Pass"],
            ["polls", "Live Polls"],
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

      {sub === "lost" && (
        <div className="space-y-4">
          <div className="flex flex-wrap gap-2">
            {(["all", "found", "lost"] as const).map((f) => (
              <button
                key={f}
                onClick={() => setLfFilter(f)}
                className={`slot-badge border transition cursor-pointer ${
                  lfFilter === f
                    ? "bg-ink text-canvas border-ink"
                    : "bg-surface text-ink-2 border-border hover:border-border-strong"
                }`}
              >
                {f.toUpperCase()}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {shownLf.map((post, idx) => {
              const isFound = post.type === "found";
              return (
                <AnimatedEntrance key={post.id} delay={idx * 0.04}>
                  <div className="bento-card bento-card-interactive p-5 space-y-4 h-full flex flex-col justify-between">
                    <div className="space-y-3">
                      <div className="flex items-center justify-between gap-2">
                        <span
                          className={`slot-badge ${
                            isFound
                              ? "bg-warning-soft text-warning"
                              : "bg-danger-soft text-danger"
                          }`}
                        >
                          {post.type.toUpperCase()} • {post.category}
                        </span>
                        <div className="flex items-center gap-2">
                          <span
                            className={`font-telemetry text-[10px] font-bold ${
                              post.status === "resolved" ? "text-success" : "text-ink-3"
                            }`}
                          >
                            {post.status.toUpperCase()}
                          </span>
                          <button
                            onClick={() =>
                              setReportTarget({
                                targetType: "lost_found",
                                targetId: post.id,
                                label: post.title,
                              })
                            }
                            className="p-1 text-ink-3 hover:text-danger transition"
                            aria-label="Report item"
                          >
                            <ShieldAlert className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                      <h3 className="font-display text-[20px] leading-tight text-ink">
                        {post.title}
                      </h3>
                      <p className="inline-flex items-center gap-1.5 font-telemetry text-[11px] text-ink-2">
                        <MapPin className="w-3.5 h-3.5" /> {post.location} • {post.eventTime}
                      </p>
                      {post.description && <p className="text-xs text-ink">{post.description}</p>}
                      {post.hasVerification && post.status === "open" && !post.isOwner && (
                        <div className="flex items-center gap-2 bg-warning-soft border border-warning/20 px-3 py-2 rounded-lg font-telemetry text-[11px] font-semibold text-warning">
                          <Lock className="w-3.5 h-3.5 shrink-0" /> Protected by hidden verification question
                        </div>
                      )}
                    </div>

                    <div className="space-y-2 pt-2">
                      {post.status === "open" && !post.isOwner && !post.myClaim && (
                        <button
                          onClick={() => {
                            setClaimAnswer("");
                            setClaimPost(post);
                          }}
                          className="w-full py-2.5 rounded-md bg-accent text-accent-fg text-xs font-bold inline-flex items-center justify-center gap-1.5 hover:opacity-90 transition"
                        >
                          <Search className="w-3.5 h-3.5" />{" "}
                          {isFound ? "Verify ownership & claim" : "I found this item"}
                        </button>
                      )}
                      {post.myClaim && (
                        <p className="font-telemetry text-xs font-bold text-success">
                          CLAIM STATUS: {post.myClaim.status.toUpperCase()}
                        </p>
                      )}
                      {post.isOwner && post.claims.length > 0 && (
                        <div className="bg-surface-2 border border-border p-3 rounded-lg space-y-2">
                          <p className="label-caps">Incoming claims ({post.claims.length})</p>
                          {post.claims.map((c: any) => (
                            <div
                              key={c.id}
                              className="bg-surface p-2.5 rounded-lg border border-border space-y-1.5"
                            >
                              <p className="text-xs font-bold text-ink">
                                {c.claimantName}{" "}
                                <span className="font-telemetry text-[11px] font-normal text-ink-3">
                                  ({c.claimantRegNo})
                                </span>
                              </p>
                              <p className="font-telemetry text-xs text-ink-2">
                                Answer: “{c.answer}”
                              </p>
                              {c.status === "pending" && (
                                <button
                                  onClick={() => approveClaim(c.id)}
                                  className="w-full py-1.5 rounded-md bg-success text-white text-xs font-bold hover:opacity-95 transition"
                                >
                                  Approve match & open 1:1 chat
                                </button>
                              )}
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                </AnimatedEntrance>
              );
            })}
            {!shownLf.length && (
              <div className="md:col-span-2 bento-card p-10 text-center">
                <p className="font-telemetry text-xs text-ink-3">No items in this category.</p>
              </div>
            )}
          </div>
        </div>
      )}

      {sub === "chat" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          <div className="lg:col-span-4 space-y-2">
            {chats.map((c) => {
              const selected = activeChat?.id === c.id;
              return (
                <div
                  key={c.id}
                  onClick={() => {
                    setActiveChat(c);
                    loadMessages(c.id);
                  }}
                  className={`cursor-pointer p-3.5 rounded-xl border transition flex items-center gap-3 ${
                    selected
                      ? "bg-accent-soft border-accent"
                      : "bg-surface border-border hover:border-border-strong"
                  }`}
                >
                  <div
                    className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 ${
                      c.type === "group" ? "bg-accent-soft text-accent" : "bg-surface-2 text-ink-2"
                    }`}
                  >
                    <MessageCircle className="w-4 h-4" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-2">
                      <p className="font-bold text-xs text-ink truncate">{c.title}</p>
                      <span className="font-telemetry text-[10px] font-bold text-accent shrink-0">
                        {c.type === "group" ? `${c.memberCount}M` : "DM"}
                      </span>
                    </div>
                    <p className="text-[11px] text-ink-3 truncate">{c.lastMessage}</p>
                  </div>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      toggleMute(c.id);
                    }}
                    className="p-1 text-ink-3 hover:text-danger transition"
                    aria-label="Toggle mute"
                  >
                    <BellOff className={`w-4 h-4 ${c.muted ? "text-danger" : ""}`} />
                  </button>
                </div>
              );
            })}
            {!chats.length && (
              <p className="font-telemetry text-[11px] text-ink-3 p-3">No chats yet.</p>
            )}
          </div>

          <div className="lg:col-span-8 bento-card p-5 flex flex-col justify-between min-h-[460px]">
            {activeChat ? (
              <>
                <div className="flex items-center justify-between pb-3 border-b border-border">
                  <h3 className="font-display text-[20px] leading-tight text-ink">
                    {activeChat.title}
                  </h3>
                  <span className="slot-badge bg-accent-soft text-accent font-telemetry">
                    {activeChat.type.toUpperCase()}
                  </span>
                </div>

                <div className="flex-1 py-4 space-y-2.5 overflow-y-auto max-h-[340px]">
                  {messages.map((m) => (
                    <div
                      key={m.id}
                      className={`max-w-[82%] p-3 rounded-xl space-y-1 ${
                        m.isMine
                          ? "ml-auto bg-ink text-canvas"
                          : "bg-surface-2 border border-border text-ink"
                      }`}
                    >
                      <div className="flex items-center justify-between gap-3">
                        <span
                          className={`font-telemetry text-[10px] font-bold ${
                            m.isMine ? "text-accent" : "text-accent"
                          }`}
                        >
                          {m.senderName}
                        </span>
                        <div className="flex gap-2">
                          <button
                            onClick={() => setReplyQuote(m.content)}
                            className="text-ink-3 hover:text-ink transition"
                            aria-label="Reply"
                          >
                            <Reply className="w-3.5 h-3.5" />
                          </button>
                          {!m.isMine && (
                            <button
                              onClick={() =>
                                setReportTarget({
                                  targetType: "message",
                                  targetId: m.id,
                                  label: m.content.slice(0, 30),
                                })
                              }
                              className="text-ink-3 hover:text-danger transition"
                              aria-label="Report message"
                            >
                              <ShieldAlert className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </div>
                      {m.replyToText && (
                        <p className="font-telemetry text-[11px] italic opacity-75">
                          ↳ {m.replyToText}
                        </p>
                      )}
                      <p className="text-xs leading-relaxed">{m.content}</p>
                      <div className="flex flex-wrap gap-1 pt-1">
                        {Object.entries(m.reactions || {}).map(([em, cnt]) => (
                          <button
                            key={em}
                            onClick={() => reactMessage(m.id, em)}
                            className="slot-badge bg-surface/80 text-ink border border-border font-telemetry text-[10px]"
                          >
                            {em} {String(cnt)}
                          </button>
                        ))}
                        <button
                          onClick={() => reactMessage(m.id, "❤️")}
                          className="slot-badge bg-surface/80 text-ink border border-border text-[10px]"
                          aria-label="React with heart"
                        >
                          + ❤️
                        </button>
                      </div>
                    </div>
                  ))}
                  {!messages.length && (
                    <p className="font-telemetry text-[11px] text-ink-3 text-center py-6">
                      No messages yet. Start the conversation.
                    </p>
                  )}
                </div>

                <div className="space-y-2 pt-3 border-t border-border">
                  {replyQuote && (
                    <div className="flex items-center justify-between bg-surface-2 border border-border px-3 py-1.5 rounded-lg font-telemetry text-xs text-ink-2">
                      <span className="truncate">Replying to: {replyQuote}</span>
                      <button onClick={() => setReplyQuote("")} aria-label="Cancel reply">
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  )}
                  <div className="flex gap-2">
                    <input
                      value={chatInput}
                      onChange={(e) => setChatInput(e.target.value)}
                      onKeyDown={(e) => e.key === "Enter" && sendMessage()}
                      placeholder="Message campus group..."
                      className="cmd-input flex-1"
                    />
                    <button
                      onClick={sendMessage}
                      disabled={!chatInput.trim()}
                      className="cmd-btn cmd-btn-accent"
                      aria-label="Send message"
                    >
                      <Send className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </>
            ) : (
              <p className="font-telemetry text-xs text-ink-3">Select a chat room</p>
            )}
          </div>
        </div>
      )}

      {sub === "gym" && gym && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-6 space-y-5">
            {gym.myApplication?.status === "approved" && gym.myApplication.qr_token && (
              <FlipCard3D
                heightClass="h-52"
                front={
                  <div className="h-full bento-hero p-5 flex flex-col justify-between">
                    <div className="flex items-center justify-between">
                      <span className="label-caps !text-accent">DIGITAL CAMPUS GYM PASS</span>
                      <span className="slot-badge bg-surface-2/20 text-canvas border border-border font-telemetry">
                        ACTIVE • CLICK TO FLIP
                      </span>
                    </div>
                    <div>
                      <p className="font-display text-[22px] leading-tight text-canvas">
                        {user.name}{" "}
                        <span className="font-telemetry text-sm text-ink-3">{user.regNo}</span>
                      </p>
                      <p className="font-telemetry text-xs text-ink-3 mt-1">
                        {gym.myApplication.slot} • {gym.myApplication.plan}
                      </p>
                    </div>
                    <span className="self-start font-telemetry text-xs font-bold bg-accent text-accent-fg px-3 py-1 rounded-md">
                      {gym.myApplication.qr_token}
                    </span>
                  </div>
                }
                back={
                  <div className="h-full bg-accent rounded-[var(--radius-card)] border border-accent p-5 text-accent-fg flex items-center gap-5">
                    <QRMatrixSvg token={gym.myApplication.qr_token} size={112} />
                    <div className="space-y-1">
                      <p className="label-caps !text-accent-fg/80">TURNSTILE QR VERIFIED</p>
                      <p className="font-display text-[22px] leading-tight">Main Campus Gym</p>
                      <p className="font-telemetry text-xs opacity-80">
                        Valid .edu member • Click to flip back
                      </p>
                    </div>
                  </div>
                }
              />
            )}

            <div className="bento-card p-5 space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="font-semibold text-sm text-ink inline-flex items-center gap-2">
                  <Dumbbell className="w-4 h-4 text-accent" /> Campus gym slot capacities
                </h3>
                <span className="label-caps">LIVE TELEMETRY</span>
              </div>
              {gym.slots.map((s: any) => {
                const pct = Math.round((s.occupied / s.capacity) * 100);
                return (
                  <div key={s.id} className="space-y-1">
                    <div className="flex justify-between text-xs">
                      <span className="text-ink-2 font-medium">{s.label}</span>
                      <span className="font-telemetry font-bold text-ink">
                        {s.occupied}/{s.capacity}
                      </span>
                    </div>
                    <div className="h-1.5 bg-surface-2 rounded-full overflow-hidden border border-border">
                      <div
                        className="h-1.5 bg-accent rounded-full transition-all"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="lg:col-span-6 space-y-5">
            <div className="bento-card p-5 space-y-3">
              <span className="label-caps">MEMBERSHIP APPLICATION</span>
              <h3 className="font-display text-[22px] leading-tight text-ink">
                Apply for membership
              </h3>
              <div className="flex flex-wrap gap-1.5">
                {gym.slots.map((s: any) => (
                  <button
                    key={s.id}
                    onClick={() => setGymSlot(s.label)}
                    className={`slot-badge border transition ${
                      gymSlot === s.label
                        ? "bg-ink text-canvas border-ink"
                        : "bg-surface-2 text-ink-2 border-border"
                    }`}
                  >
                    {s.label.split(" ")[0]}
                  </button>
                ))}
              </div>
              <div className="grid grid-cols-2 gap-2">
                {gym.plans.map((p: any) => (
                  <button
                    key={p.id}
                    onClick={() => setGymPlan(p.label)}
                    className={`py-2 px-3 rounded-md text-xs font-bold border transition ${
                      gymPlan === p.label
                        ? "bg-ink text-canvas border-ink"
                        : "bg-surface-2 text-ink-2 border-border"
                    }`}
                  >
                    {p.label}
                  </button>
                ))}
              </div>
              <input
                value={gymReceipt}
                onChange={(e) => setGymReceipt(e.target.value)}
                placeholder="UPI Receipt Ref"
                className="cmd-input w-full"
              />
              <button
                onClick={() => setMedicalAck(!medicalAck)}
                className="flex items-center gap-2 text-xs text-ink-2 hover:text-ink transition"
              >
                <CheckCircle2
                  className={`w-4 h-4 ${medicalAck ? "text-success" : "text-ink-3"}`}
                />
                I confirm medical fitness for campus gym usage.
              </button>
              <button onClick={submitGymApp} className="cmd-btn cmd-btn-accent w-full !py-3">
                {gym.myApplication
                  ? `Re-apply (current: ${gym.myApplication.status.toUpperCase()})`
                  : "Submit gym form"}
              </button>
            </div>

            {isGymAdmin && gym.adminApplications.length > 0 && (
              <div className="bento-card p-5 space-y-3">
                <h3 className="font-semibold text-sm text-ink">Facility Admin approval queue</h3>
                {gym.adminApplications.map((app: any) => (
                  <div
                    key={app.id}
                    className="bg-surface-2 border border-border p-3 rounded-lg space-y-1.5"
                  >
                    <p className="text-xs font-bold text-ink">
                      {app.name}{" "}
                      <span className="font-telemetry text-[11px] font-normal text-ink-3">
                        ({app.reg_no}) • {app.status.toUpperCase()}
                      </span>
                    </p>
                    <p className="font-telemetry text-[11px] text-ink-2">
                      {app.slot} • {app.plan} • {app.receipt_ref}
                    </p>
                    {app.status === "pending" && (
                      <div className="flex gap-2 pt-1">
                        <button
                          onClick={() => reviewGym(app.id, "approved")}
                          className="flex-1 py-1.5 rounded-md bg-success text-white text-xs font-bold hover:opacity-95 transition"
                        >
                          Approve & issue QR
                        </button>
                        <button
                          onClick={() => reviewGym(app.id, "rejected")}
                          className="flex-1 py-1.5 rounded-md bg-danger text-white text-xs font-bold hover:opacity-95 transition"
                        >
                          Reject
                        </button>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {sub === "polls" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-5 bento-card p-5 space-y-3 h-fit">
            <h3 className="font-semibold text-sm text-ink inline-flex items-center gap-2">
              <Radio className="w-4 h-4 text-danger animate-pulse" /> Live event mode updates
            </h3>
            {announcements.map((a) => (
              <div
                key={a.id}
                className="bg-danger-soft border border-danger/20 p-3 rounded-lg space-y-1"
              >
                <p className="label-caps !text-danger">{a.club_name}</p>
                <p className="text-xs font-medium text-ink">{a.message}</p>
              </div>
            ))}
            {!announcements.length && (
              <p className="font-telemetry text-[11px] text-ink-3">No live bulletins.</p>
            )}
            {isClubAdmin && (
              <div className="flex gap-2 pt-1">
                <input
                  value={newAnn}
                  onChange={(e) => setNewAnn(e.target.value)}
                  placeholder="Push live update..."
                  className="cmd-input flex-1"
                />
                <button
                  onClick={publishLiveAnnouncement}
                  className="cmd-btn cmd-btn-accent"
                  aria-label="Send announcement"
                >
                  <Send className="w-4 h-4" />
                </button>
              </div>
            )}
          </div>

          <div className="lg:col-span-7 space-y-4">
            {polls.map((poll) => (
              <div key={poll.id} className="bento-card p-5 space-y-3">
                <div className="flex justify-between items-center text-xs">
                  <span className="slot-badge bg-accent-soft text-accent">
                    <Vote className="w-3 h-3" /> {poll.clubName}
                  </span>
                  <span className="font-telemetry text-[11px] font-bold text-ink-3">
                    {poll.totalVotes} VOTES
                  </span>
                </div>
                <h4 className="font-display text-[20px] leading-tight text-ink">
                  {poll.question}
                </h4>
                <div className="space-y-2">
                  {poll.options.map((opt: string, idx: number) => {
                    const cnt = poll.counts[idx] || 0;
                    const pct =
                      poll.totalVotes > 0 ? Math.round((cnt / poll.totalVotes) * 100) : 0;
                    const voted = poll.myVoteIndex === idx;
                    return (
                      <button
                        key={idx}
                        onClick={() => votePoll(poll.id, idx)}
                        className={`relative w-full text-left p-3 rounded-lg border overflow-hidden transition ${
                          voted ? "border-accent" : "border-border hover:border-border-strong"
                        } bg-surface-2`}
                      >
                        <div
                          className="absolute inset-y-0 left-0 bg-accent-soft transition-all"
                          style={{ width: `${pct}%` }}
                        />
                        <div className="relative flex justify-between text-xs">
                          <span
                            className={voted ? "font-bold text-accent" : "font-medium text-ink"}
                          >
                            {voted ? "✓ " : ""}
                            {opt}
                          </span>
                          <span className="font-telemetry font-bold text-ink">{pct}%</span>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
            {!polls.length && (
              <div className="bento-card p-10 text-center">
                <p className="font-telemetry text-xs text-ink-3">No live polls right now.</p>
              </div>
            )}

            {isClubAdmin && (
              <div className="bento-card p-5 space-y-2.5">
                <h4 className="font-semibold text-sm text-ink">Launch live club poll</h4>
                <input
                  value={newPollQ}
                  onChange={(e) => setNewPollQ(e.target.value)}
                  placeholder="Poll question..."
                  className="cmd-input w-full"
                />
                <input
                  value={newPollOpts}
                  onChange={(e) => setNewPollOpts(e.target.value)}
                  placeholder="Comma-separated options"
                  className="cmd-input w-full"
                />
                <button onClick={publishPoll} className="cmd-btn cmd-btn-accent w-full">
                  Publish live poll
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {newLfOpen && (
        <div
          className="fixed inset-0 z-50 bg-ink/60 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setNewLfOpen(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md bento-modal p-6 space-y-4"
          >
            <div className="flex justify-between items-center">
              <h3 className="font-display text-[22px] leading-tight text-ink">
                Post lost or found item
              </h3>
              <button
                onClick={() => setNewLfOpen(false)}
                className="cmd-btn cmd-btn-ghost !p-1.5"
                aria-label="Close"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="flex gap-2">
              {(["found", "lost"] as const).map((t) => (
                <button
                  key={t}
                  onClick={() => setLfType(t)}
                  className={`slot-badge border ${
                    lfType === t
                      ? "bg-ink text-canvas border-ink"
                      : "bg-surface-2 text-ink-2 border-border"
                  }`}
                >
                  {t.toUpperCase()}
                </button>
              ))}
            </div>
            <input
              value={lfTitle}
              onChange={(e) => setLfTitle(e.target.value)}
              placeholder="Item name"
              className="cmd-input w-full"
            />
            <input
              value={lfCat}
              onChange={(e) => setLfCat(e.target.value)}
              placeholder="Category (ID Card, Electronics, Keys, Bottle)"
              className="cmd-input w-full"
            />
            <input
              value={lfLoc}
              onChange={(e) => setLfLoc(e.target.value)}
              placeholder="Location (e.g. SJT 308)"
              className="cmd-input w-full"
            />
            {lfType === "found" && (
              <input
                value={lfPrompt}
                onChange={(e) => setLfPrompt(e.target.value)}
                placeholder="Hidden verification question"
                className="cmd-input w-full"
              />
            )}
            <button
              onClick={createLfPost}
              disabled={!lfTitle.trim() || !lfLoc.trim()}
              className="cmd-btn cmd-btn-accent w-full !py-3"
            >
              Publish item
            </button>
          </div>
        </div>
      )}

      {claimPost && (
        <div
          className="fixed inset-0 z-50 bg-ink/60 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setClaimPost(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md bento-modal p-6 space-y-4"
          >
            <div className="flex justify-between items-center">
              <h3 className="font-display text-[22px] leading-tight text-ink">
                Anti-fraud verification
              </h3>
              <button
                onClick={() => setClaimPost(null)}
                className="cmd-btn cmd-btn-ghost !p-1.5"
                aria-label="Close"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="font-semibold text-sm text-ink">{claimPost.title}</p>
            <div className="flex items-center gap-2 bg-warning-soft border border-warning/20 px-3 py-2.5 rounded-lg font-telemetry text-xs font-semibold text-warning">
              <Lock className="w-4 h-4 shrink-0" />
              {claimPost.verificationPrompt ||
                "Describe an identifying detail only the owner knows"}
            </div>
            <input
              value={claimAnswer}
              onChange={(e) => setClaimAnswer(e.target.value)}
              placeholder="Your private verification answer..."
              className="cmd-input w-full"
            />
            <button
              onClick={submitClaim}
              disabled={!claimAnswer.trim()}
              className="cmd-btn cmd-btn-accent w-full !py-3"
            >
              Submit verification answer
            </button>
          </div>
        </div>
      )}

      <ReportModal
        open={Boolean(reportTarget)}
        target={reportTarget}
        onClose={() => setReportTarget(null)}
        onReported={(res) => {
          setToast(res.autoShielded ? "Auto-Shielded! Item hidden for moderation." : "Report submitted.");
          loadAll();
        }}
      />
    </div>
  );
}
