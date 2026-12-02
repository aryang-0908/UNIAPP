import { useEffect, useState } from "react";
import {
  ArrowLeft,
  BellOff,
  CheckCircle2,
  Dumbbell,
  Flag,
  Heart,
  Lock,
  MapPin,
  MessageCircle,
  Plus,
  Radio,
  Reply,
  Search,
  Send,
  Vote,
  X,
} from "lucide-react";
import { apiRequest, getWsUrl, type UserProfile } from "../api/client";
import {
  AnimatedEntrance,
  AsciiBar,
  FlipCard3D,
  InlineDrawer,
  QRMatrixSvg,
} from "../components/MotionPrimitives";
import { InlineReportPanel } from "../components/ReportModal";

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
    if (
      initialSub === "lost" ||
      initialSub === "chat" ||
      initialSub === "gym" ||
      initialSub === "polls"
    ) {
      setSub(initialSub);
    }
  }, [initialSub]);

  // Lost & Found
  const [lfPosts, setLfPosts] = useState<any[]>([]);
  const [lfFilter, setLfFilter] = useState<"all" | "lost" | "found">("all");
  const [lfQuery, setLfQuery] = useState("");
  const [newLfOpen, setNewLfOpen] = useState(false);
  const [lfType, setLfType] = useState<"lost" | "found">("found");
  const [lfTitle, setLfTitle] = useState("");
  const [lfCat, setLfCat] = useState("Electronics");
  const [lfLoc, setLfLoc] = useState("");
  const [lfPrompt, setLfPrompt] = useState("");
  const [claimPostId, setClaimPostId] = useState<number | null>(null);
  const [claimAnswer, setClaimAnswer] = useState("");
  const [lfReportId, setLfReportId] = useState<number | null>(null);

  // Chat
  const [chats, setChats] = useState<any[]>([]);
  const [chatSearch, setChatSearch] = useState("");
  const [activeChat, setActiveChat] = useState<any>(null);
  const [chatViewOpen, setChatViewOpen] = useState(Boolean(initialChatId));
  const [messages, setMessages] = useState<any[]>([]);
  const [chatInput, setChatInput] = useState("");
  const [replyQuote, setReplyQuote] = useState("");
  const [msgReportTarget, setMsgReportTarget] = useState<{
    id: number;
    label: string;
  } | null>(null);

  // Gym
  const [gym, setGym] = useState<any>(null);
  const [gymSlot, setGymSlot] = useState("Morning (6:00–7:30 AM)");
  const [gymPlan, setGymPlan] = useState("Semester Pass (₹3,600)");
  const [gymReceipt, setGymReceipt] = useState("UPI-VIT-508219");
  const [medicalAck, setMedicalAck] = useState(true);

  // Polls & Notices
  const [polls, setPolls] = useState<any[]>([]);
  const [announcements, setAnnouncements] = useState<any[]>([]);
  const [newAnn, setNewAnn] = useState("");
  const [newPollQ, setNewPollQ] = useState("");
  const [newPollOpts, setNewPollOpts] = useState("Option A, Option B, Option C");

  const [statusNote, setStatusNote] = useState<string | null>(null);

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
      if (initialChatId) setChatViewOpen(true);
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
    setStatusNote("Listing published");
    await loadAll();
  };

  const submitClaim = async (postId: number) => {
    if (!claimAnswer.trim()) return;
    await apiRequest(`/lost-found/${postId}/claim`, {
      method: "POST",
      body: { answer: claimAnswer.trim() },
    });
    setClaimPostId(null);
    setClaimAnswer("");
    setStatusNote("Verification answer sent to the finder");
    await loadAll();
  };

  const approveClaim = async (claimId: number) => {
    const res = await apiRequest<{ chatId: number }>(`/lost-found/claims/${claimId}/approve`, {
      method: "POST",
    });
    setStatusNote("Claim approved and direct chat opened");
    await loadAll();
    setSub("chat");
    const cList = await apiRequest<{ chats: any[] }>("/chats");
    const target = cList.chats.find((c) => c.id === res.chatId);
    if (target) {
      setActiveChat(target);
      setChatViewOpen(true);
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

  const reactMessage = async (msgId: number) => {
    await apiRequest(`/messages/${msgId}/react`, { method: "POST", body: { emoji: "♥" } });
    if (activeChat) await loadMessages(activeChat.id);
  };

  const toggleMute = async (chatId: number) => {
    await apiRequest(`/chats/${chatId}/mute`, { method: "POST" });
    await loadAll();
  };

  const submitGymApp = async () => {
    if (!medicalAck) return setStatusNote("Confirm the medical fitness checkbox first");
    await apiRequest("/gym/apply", {
      method: "POST",
      body: { slot: gymSlot, plan: gymPlan, medicalAck: true, receiptRef: gymReceipt },
    });
    setStatusNote("Gym application submitted for review");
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
      body: { clubName: user.name, message: newAnn.trim(), severity: "urgent" },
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

  const lfQ = lfQuery.trim().toLowerCase();
  const shownLf = lfPosts.filter((p) => {
    if (lfFilter !== "all" && p.type !== lfFilter) return false;
    if (!lfQ) return true;
    return (
      p.title.toLowerCase().includes(lfQ) ||
      p.location.toLowerCase().includes(lfQ) ||
      p.category.toLowerCase().includes(lfQ)
    );
  });

  const chatQ = chatSearch.trim().toLowerCase();
  const shownChats = chats.filter(
    (c) =>
      !chatQ ||
      c.title.toLowerCase().includes(chatQ) ||
      (c.lastMessage || "").toLowerCase().includes(chatQ)
  );

  const isClubAdmin = user.role === "club_admin" || user.role === "moderator";
  const isGymAdmin = user.role === "gym_admin" || user.role === "moderator";

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="font-telemetry text-[11px] text-ink-3 mb-1">
            ┌─ lost &amp; found · chat · gym · polls ─┐
          </p>
          <h1 className="font-display text-[32px] leading-[1.1] text-ink">Campus services</h1>
        </div>
        {sub === "lost" && (
          <button onClick={() => setNewLfOpen((v) => !v)} className="cmd-btn cmd-btn-accent">
            <Plus className="w-4 h-4" strokeWidth={1.5} />
            <span>{newLfOpen ? "Close" : "Post item"}</span>
          </button>
        )}
      </div>

      {statusNote && (
        <div className="bento-card px-4 py-3 flex items-center justify-between gap-3 border-success/40 bg-success-soft/50">
          <span className="text-xs font-medium text-ink">{statusNote}</span>
          <button
            onClick={() => setStatusNote(null)}
            className="p-1 text-ink-3 hover:text-ink"
            aria-label="Dismiss notice"
          >
            <X className="w-4 h-4" strokeWidth={1.5} />
          </button>
        </div>
      )}

      <div className="grid grid-cols-4 bento-card p-1 gap-1">
        {(
          [
            ["lost", "Lost & found"],
            ["chat", "Chats"],
            ["gym", "Gym"],
            ["polls", "Polls"],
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

      {/* 1. LOST & FOUND */}
      {sub === "lost" && (
        <div className="space-y-4">
          <InlineDrawer open={newLfOpen}>
            <div className="bento-card p-4 space-y-3">
              <div className="flex justify-between items-center">
                <h2 className="text-sm font-medium text-ink">Post lost or found item</h2>
                <button
                  onClick={() => setNewLfOpen(false)}
                  className="p-1 text-ink-3 hover:text-ink"
                  aria-label="Close post form"
                >
                  <X className="w-4 h-4" strokeWidth={1.5} />
                </button>
              </div>
              <div className="flex gap-2">
                {(["found", "lost"] as const).map((t) => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => setLfType(t)}
                    className={`tag-chip border ${
                      lfType === t
                        ? "bg-ink text-canvas border-ink"
                        : "bg-surface-2 text-ink-2 border-border"
                    }`}
                  >
                    {t === "found" ? "Found item" : "Lost item"}
                  </button>
                ))}
              </div>
              <input
                value={lfTitle}
                onChange={(e) => setLfTitle(e.target.value)}
                placeholder="Item name"
                className="cmd-input w-full"
              />
              <div className="grid grid-cols-2 gap-2">
                <input
                  value={lfCat}
                  onChange={(e) => setLfCat(e.target.value)}
                  placeholder="Category"
                  className="cmd-input w-full"
                />
                <input
                  value={lfLoc}
                  onChange={(e) => setLfLoc(e.target.value)}
                  placeholder="Location"
                  className="cmd-input w-full"
                />
              </div>
              {lfType === "found" && (
                <input
                  value={lfPrompt}
                  onChange={(e) => setLfPrompt(e.target.value)}
                  placeholder="Verification question for owner"
                  className="cmd-input w-full"
                />
              )}
              <button
                onClick={createLfPost}
                disabled={!lfTitle.trim() || !lfLoc.trim()}
                className="cmd-btn cmd-btn-accent w-full"
              >
                Publish listing
              </button>
            </div>
          </InlineDrawer>

          <div className="relative">
            <Search
              className="w-4 h-4 text-ink-3 absolute left-3 top-1/2 -translate-y-1/2"
              strokeWidth={1.5}
            />
            <input
              value={lfQuery}
              onChange={(e) => setLfQuery(e.target.value)}
              placeholder="Search"
              className="cmd-input w-full !pl-9"
            />
          </div>

          <div className="flex gap-2">
            {(["all", "found", "lost"] as const).map((f) => (
              <button
                key={f}
                onClick={() => setLfFilter(f)}
                className={`tag-chip border transition-colors cursor-pointer ${
                  lfFilter === f
                    ? "bg-ink text-canvas border-ink"
                    : "bg-surface text-ink-2 border-border"
                }`}
              >
                {f === "all" ? "All" : f === "found" ? "Found" : "Lost"}
              </button>
            ))}
          </div>

          <div className="space-y-4">
            {shownLf.map((post, idx) => {
              const isFound = post.type === "found";
              const isClaimOpen = claimPostId === post.id;
              const isReporting = lfReportId === post.id;
              return (
                <AnimatedEntrance key={post.id} delay={idx * 0.03} distance={6}>
                  <div className="bento-card p-4 space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className={`tag-chip ${
                          isFound ? "bg-warning-soft text-warning" : "bg-danger-soft text-danger"
                        }`}
                      >
                        {isFound ? "Found" : "Lost"} · {post.category}
                      </span>
                      <div className="flex items-center gap-3">
                        <span
                          className={`font-telemetry text-xs ${
                            post.status === "resolved" ? "text-success" : "text-ink-3"
                          }`}
                        >
                          {post.status === "resolved" ? "Resolved" : "Open"}
                        </span>
                        <button
                          onClick={() => setLfReportId(isReporting ? null : post.id)}
                          className={`p-1 transition-colors ${
                            isReporting ? "text-danger" : "text-ink-3 hover:text-danger"
                          }`}
                          aria-label="Report item"
                        >
                          <Flag className="w-4 h-4" strokeWidth={1.5} />
                        </button>
                      </div>
                    </div>

                    <h3 className="font-display text-[22px] leading-tight text-ink">{post.title}</h3>
                    <p className="inline-flex items-center gap-1.5 font-telemetry text-xs text-ink-2">
                      <MapPin className="w-4 h-4 text-ink-3" strokeWidth={1.5} />
                      <span>
                        {post.location} · {post.eventTime}
                      </span>
                    </p>
                    {post.description && <p className="text-xs text-ink">{post.description}</p>}

                    {post.hasVerification && post.status === "open" && !post.isOwner && (
                      <div className="flex items-center gap-2 bg-warning-soft border border-warning/25 px-3 py-2 rounded-lg text-xs text-warning">
                        <Lock className="w-4 h-4 shrink-0" strokeWidth={1.5} />
                        <span>Ownership verification required</span>
                      </div>
                    )}

                    {post.status === "open" && !post.isOwner && !post.myClaim && (
                      <button
                        onClick={() => {
                          setClaimAnswer("");
                          setClaimPostId(isClaimOpen ? null : post.id);
                        }}
                        className="cmd-btn cmd-btn-accent w-full"
                      >
                        <Search className="w-4 h-4" strokeWidth={1.5} />
                        <span>
                          {isClaimOpen
                            ? "Cancel"
                            : isFound
                              ? "Verify ownership & claim"
                              : "Report found"}
                        </span>
                      </button>
                    )}

                    <InlineDrawer open={isClaimOpen}>
                      <div className="inline-panel p-4 space-y-3">
                        <div className="flex items-center gap-2 text-xs text-warning">
                          <Lock className="w-4 h-4 shrink-0" strokeWidth={1.5} />
                          <span>
                            {post.verificationPrompt ||
                              "Describe an identifying detail only the owner knows"}
                          </span>
                        </div>
                        <input
                          value={claimAnswer}
                          onChange={(e) => setClaimAnswer(e.target.value)}
                          placeholder="Verification answer"
                          className="cmd-input w-full"
                        />
                        <button
                          onClick={() => submitClaim(post.id)}
                          disabled={!claimAnswer.trim()}
                          className="cmd-btn cmd-btn-accent w-full"
                        >
                          Submit answer
                        </button>
                      </div>
                    </InlineDrawer>

                    {post.myClaim && (
                      <p className="font-telemetry text-xs text-success">
                        Claim status: {post.myClaim.status}
                      </p>
                    )}

                    {post.isOwner && post.claims.length > 0 && (
                      <div className="bg-surface-2 border border-border p-3 rounded-xl space-y-2">
                        <p className="label-meta">Incoming claims ({post.claims.length})</p>
                        {post.claims.map((c: any) => (
                          <div
                            key={c.id}
                            className="bg-surface p-3 rounded-lg border border-border space-y-2"
                          >
                            <p className="text-xs font-medium text-ink">
                              {c.claimantName}{" "}
                              <span className="font-telemetry text-xs text-ink-3">
                                ({c.claimantRegNo})
                              </span>
                            </p>
                            <p className="text-xs text-ink-2">Answer: {c.answer}</p>
                            {c.status === "pending" && (
                              <button
                                onClick={() => approveClaim(c.id)}
                                className="cmd-btn cmd-btn-accent w-full !min-h-9 !text-xs"
                              >
                                Approve &amp; open chat
                              </button>
                            )}
                          </div>
                        ))}
                      </div>
                    )}

                    <InlineDrawer open={isReporting}>
                      <InlineReportPanel
                        target={{
                          targetType: "lost_found",
                          targetId: post.id,
                          label: post.title,
                        }}
                        onClose={() => setLfReportId(null)}
                        onReported={(res) => {
                          setStatusNote(
                            res.autoShielded
                              ? "Post hidden after three reports"
                              : "Safety report submitted"
                          );
                          loadAll();
                        }}
                      />
                    </InlineDrawer>
                  </div>
                </AnimatedEntrance>
              );
            })}
            {!shownLf.length && (
              <div className="bento-card p-8 text-center">
                <p className="text-sm text-ink-2">No items match this search</p>
              </div>
            )}
          </div>
        </div>
      )}

      {/* 2. MESSAGES */}
      {sub === "chat" && (
        <div className="space-y-3">
          {!chatViewOpen ? (
            <>
              <div className="relative">
                <Search
                  className="w-4 h-4 text-ink-3 absolute left-3 top-1/2 -translate-y-1/2"
                  strokeWidth={1.5}
                />
                <input
                  value={chatSearch}
                  onChange={(e) => setChatSearch(e.target.value)}
                  placeholder="Search"
                  className="cmd-input w-full !pl-9"
                />
              </div>

              <div className="space-y-2">
                {shownChats.map((c) => (
                  <div
                    key={c.id}
                    onClick={() => {
                      setActiveChat(c);
                      setMsgReportTarget(null);
                      setChatViewOpen(true);
                      loadMessages(c.id);
                    }}
                    className="cursor-pointer p-3.5 rounded-2xl bg-surface border border-border hover:border-border-strong transition-colors flex items-center gap-3"
                  >
                    <div
                      className={`w-10 h-10 rounded-lg flex items-center justify-center shrink-0 ${
                        c.type === "group" ? "bg-accent text-accent-fg" : "bg-surface-2 text-ink-2"
                      }`}
                    >
                      <MessageCircle className="w-4 h-4" strokeWidth={1.5} />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-sm font-medium text-ink truncate">{c.title}</p>
                        <span className="font-telemetry text-xs text-ink-3 shrink-0">
                          {c.type === "group" ? `${c.memberCount}m` : "Direct"}
                        </span>
                      </div>
                      <p className="text-xs text-ink-2 truncate mt-0.5">{c.lastMessage}</p>
                    </div>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        toggleMute(c.id);
                      }}
                      className="p-2 text-ink-3 hover:text-danger transition-colors"
                      aria-label="Toggle mute"
                    >
                      <BellOff className={`w-4 h-4 ${c.muted ? "text-danger" : ""}`} strokeWidth={1.5} />
                    </button>
                  </div>
                ))}
                {!shownChats.length && (
                  <p className="text-xs text-ink-2 p-4 text-center">No matching conversations</p>
                )}
              </div>
            </>
          ) : (
            <div className="bento-card p-4 flex flex-col justify-between min-h-[480px]">
              {activeChat ? (
                <>
                  <div className="flex items-center justify-between gap-2 pb-3 border-b border-border">
                    <div className="flex items-center gap-2 min-w-0">
                      <button
                        onClick={() => setChatViewOpen(false)}
                        className="cmd-btn cmd-btn-ghost !min-h-9 !px-2.5"
                        aria-label="Back to chats"
                      >
                        <ArrowLeft className="w-4 h-4" strokeWidth={1.5} />
                      </button>
                      <h3 className="font-display text-[20px] leading-tight text-ink truncate">
                        {activeChat.title}
                      </h3>
                    </div>
                    <span className="tag-chip bg-accent-soft text-accent font-telemetry shrink-0">
                      {activeChat.type === "group" ? "Group" : "Direct"}
                    </span>
                  </div>

                  <InlineDrawer open={Boolean(msgReportTarget)} className="pt-3">
                    {msgReportTarget && (
                      <InlineReportPanel
                        target={{
                          targetType: "message",
                          targetId: msgReportTarget.id,
                          label: msgReportTarget.label,
                        }}
                        onClose={() => setMsgReportTarget(null)}
                        onReported={(res) => {
                          setStatusNote(
                            res.autoShielded
                              ? "Message hidden after three reports"
                              : "Message reported"
                          );
                        }}
                      />
                    )}
                  </InlineDrawer>

                  <div className="flex-1 py-4 space-y-3 overflow-y-auto max-h-[340px]">
                    {messages.map((m) => (
                      <div
                        key={m.id}
                        className={`max-w-[85%] p-3 rounded-xl space-y-1.5 ${
                          m.isMine
                            ? "ml-auto bg-hero border border-hero-border text-hero-ink"
                            : "bg-surface-2 border border-border text-ink"
                        }`}
                      >
                        <div className="flex items-center justify-between gap-3">
                          <span
                            className={`text-xs font-medium ${
                              m.isMine ? "text-hero-accent" : "text-accent"
                            }`}
                          >
                            {m.senderName}
                          </span>
                          <div className="flex gap-2">
                            <button
                              onClick={() => setReplyQuote(m.content)}
                              className={`transition-colors ${
                                m.isMine
                                  ? "text-hero-muted hover:text-hero-ink"
                                  : "text-ink-3 hover:text-ink"
                              }`}
                              aria-label="Reply"
                            >
                              <Reply className="w-3.5 h-3.5" strokeWidth={1.5} />
                            </button>
                            {!m.isMine && (
                              <button
                                onClick={() =>
                                  setMsgReportTarget({
                                    id: m.id,
                                    label: m.content.slice(0, 32),
                                  })
                                }
                                className="text-ink-3 hover:text-danger transition-colors"
                                aria-label="Report message"
                              >
                                <Flag className="w-3.5 h-3.5" strokeWidth={1.5} />
                              </button>
                            )}
                          </div>
                        </div>
                        {m.replyToText && (
                          <p className={`text-xs ${m.isMine ? "text-hero-muted" : "text-ink-2"}`}>
                            ↳ {m.replyToText}
                          </p>
                        )}
                        <p className="text-xs leading-relaxed">{m.content}</p>
                        <div className="flex flex-wrap gap-1 pt-1">
                          {Object.entries(m.reactions || {}).map(([em, cnt]) => (
                            <button
                              key={em}
                              onClick={() => reactMessage(m.id)}
                              className="tag-chip bg-surface text-ink border border-border font-telemetry text-xs"
                            >
                              <Heart className="w-3 h-3 text-danger" strokeWidth={1.5} />
                              <span>{String(cnt)}</span>
                            </button>
                          ))}
                          <button
                            onClick={() => reactMessage(m.id)}
                            className="tag-chip bg-surface text-ink-2 border border-border hover:text-danger text-xs"
                            aria-label="Like message"
                          >
                            <Heart className="w-3 h-3" strokeWidth={1.5} />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>

                  <div className="space-y-2 pt-3 border-t border-border">
                    {replyQuote && (
                      <div className="flex items-center justify-between bg-surface-2 border border-border px-3 py-1.5 rounded-lg text-xs text-ink-2">
                        <span className="truncate">Replying to: {replyQuote}</span>
                        <button onClick={() => setReplyQuote("")} aria-label="Cancel reply">
                          <X className="w-4 h-4 text-ink" strokeWidth={1.5} />
                        </button>
                      </div>
                    )}
                    <div className="flex gap-2">
                      <input
                        value={chatInput}
                        onChange={(e) => setChatInput(e.target.value)}
                        onKeyDown={(e) => e.key === "Enter" && sendMessage()}
                        placeholder="Message"
                        className="cmd-input flex-1"
                      />
                      <button
                        onClick={sendMessage}
                        disabled={!chatInput.trim()}
                        className="cmd-btn cmd-btn-accent"
                        aria-label="Send message"
                      >
                        <Send className="w-4 h-4" strokeWidth={1.5} />
                      </button>
                    </div>
                  </div>
                </>
              ) : (
                <p className="text-xs text-ink-2">Select a chat thread</p>
              )}
            </div>
          )}
        </div>
      )}

      {/* 3. GYM PASS */}
      {sub === "gym" && gym && (
        <div className="space-y-4">
          {gym.myApplication?.status === "approved" && gym.myApplication.qr_token && (
            <FlipCard3D
              heightClass="h-48"
              front={
                <div className="h-full bento-hero p-5 flex flex-col justify-between">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-telemetry text-[11px] text-hero-accent">
                      +-- GYM PASS --+
                    </span>
                    <span className="font-telemetry text-xs text-hero-accent">Approved</span>
                  </div>
                  <div>
                    <p className="font-display text-[24px] leading-tight text-hero-ink">
                      {user.name}{" "}
                      <span className="font-telemetry text-sm text-hero-muted">{user.regNo}</span>
                    </p>
                    <p className="font-telemetry text-xs text-hero-muted mt-1">
                      {gym.myApplication.slot} · {gym.myApplication.plan}
                    </p>
                  </div>
                  <span className="self-start font-telemetry text-xs bg-accent text-accent-fg px-3 py-1.5 rounded-md">
                    {gym.myApplication.qr_token} · Tap for QR
                  </span>
                </div>
              }
              back={
                <div className="h-full bg-hero rounded-[var(--radius-card)] border border-hero-border p-5 text-hero-ink flex items-center gap-4">
                  <QRMatrixSvg token={gym.myApplication.qr_token} size={96} />
                  <div className="space-y-1">
                    <p className="text-xs text-hero-accent">Gate entry QR</p>
                    <p className="font-display text-[22px] leading-tight text-hero-ink">
                      Main campus gym
                    </p>
                    <p className="text-xs text-hero-muted">Tap card to flip back</p>
                  </div>
                </div>
              }
            />
          )}

          <div className="bento-card p-4 space-y-3">
            <h3 className="text-sm font-medium text-ink inline-flex items-center gap-2">
              <Dumbbell className="w-4 h-4 text-ink-2" strokeWidth={1.5} /> Slot capacity
            </h3>
            {gym.slots.map((s: any) => {
              const ratio = s.capacity > 0 ? s.occupied / s.capacity : 0;
              return (
                <div key={s.id} className="flex items-center justify-between gap-3 text-xs">
                  <span className="text-ink-2 truncate">{s.label}</span>
                  <div className="flex items-center gap-2 shrink-0">
                    <AsciiBar ratio={ratio} width={8} className="text-xs text-accent" />
                    <span className="font-telemetry text-ink">
                      {s.occupied}/{s.capacity}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="bento-card p-4 space-y-3">
            <h3 className="font-display text-[22px] leading-tight text-ink">
              Apply for membership
            </h3>
            <div className="flex flex-wrap gap-2">
              {gym.slots.map((s: any) => (
                <button
                  key={s.id}
                  onClick={() => setGymSlot(s.label)}
                  className={`tag-chip border transition-colors ${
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
                  className={`py-2.5 px-3 rounded-lg text-xs font-medium border transition-colors ${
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
              placeholder="UPI receipt reference"
              className="cmd-input w-full"
            />
            <button
              onClick={() => setMedicalAck(!medicalAck)}
              className="flex items-center gap-2 text-xs text-ink-2 hover:text-ink transition-colors"
            >
              <CheckCircle2
                className={`w-4 h-4 ${medicalAck ? "text-success" : "text-ink-3"}`}
                strokeWidth={1.5}
              />
              <span>I confirm medical fitness for campus gym use</span>
            </button>
            <button onClick={submitGymApp} className="cmd-btn cmd-btn-accent w-full">
              {gym.myApplication
                ? `Re-apply (${gym.myApplication.status})`
                : "Submit application"}
            </button>
          </div>

          {isGymAdmin && gym.adminApplications.length > 0 && (
            <div className="bento-card p-4 space-y-3">
              <h3 className="text-sm font-medium text-ink">Pending gym applications</h3>
              {gym.adminApplications.map((app: any) => (
                <div
                  key={app.id}
                  className="bg-surface-2 border border-border p-3 rounded-xl space-y-2"
                >
                  <p className="text-xs font-medium text-ink">
                    {app.name} ({app.reg_no}) · {app.status}
                  </p>
                  <p className="font-telemetry text-xs text-ink-2">
                    {app.slot} · {app.plan} · {app.receipt_ref}
                  </p>
                  {app.status === "pending" && (
                    <div className="flex gap-2 pt-1">
                      <button
                        onClick={() => reviewGym(app.id, "approved")}
                        className="cmd-btn cmd-btn-accent flex-1 !min-h-9 !text-xs"
                      >
                        Approve
                      </button>
                      <button
                        onClick={() => reviewGym(app.id, "rejected")}
                        className="cmd-btn cmd-btn-danger flex-1 !min-h-9 !text-xs"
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
      )}

      {/* 4. POLLS & NOTICES */}
      {sub === "polls" && (
        <div className="space-y-4">
          <div className="bento-card p-4 space-y-3">
            <h3 className="text-sm font-medium text-ink inline-flex items-center gap-2">
              <Radio className="w-4 h-4 text-ink-2" strokeWidth={1.5} /> Campus announcements
            </h3>
            {announcements.map((a) => (
              <div key={a.id} className="bg-surface-2 border border-border p-3 rounded-xl space-y-1">
                <p className="text-xs font-medium text-danger">{a.club_name}</p>
                <p className="text-xs text-ink">{a.message}</p>
              </div>
            ))}
            {isClubAdmin && (
              <div className="flex gap-2 pt-1">
                <input
                  value={newAnn}
                  onChange={(e) => setNewAnn(e.target.value)}
                  placeholder="Announcement"
                  className="cmd-input flex-1"
                />
                <button
                  onClick={publishLiveAnnouncement}
                  className="cmd-btn cmd-btn-accent"
                  aria-label="Send announcement"
                >
                  <Send className="w-4 h-4" strokeWidth={1.5} />
                </button>
              </div>
            )}
          </div>

          {polls.map((poll) => (
            <div key={poll.id} className="bento-card p-4 space-y-3">
              <div className="flex justify-between items-center text-xs">
                <span className="tag-chip bg-accent-soft text-accent">
                  <Vote className="w-3.5 h-3.5" strokeWidth={1.5} />
                  <span>{poll.clubName}</span>
                </span>
                <span className="font-telemetry text-xs text-ink-2">{poll.totalVotes} votes</span>
              </div>
              <h4 className="font-display text-[22px] leading-tight text-ink">{poll.question}</h4>
              <div className="space-y-2">
                {poll.options.map((opt: string, idx: number) => {
                  const cnt = poll.counts[idx] || 0;
                  const pct = poll.totalVotes > 0 ? Math.round((cnt / poll.totalVotes) * 100) : 0;
                  const voted = poll.myVoteIndex === idx;
                  return (
                    <button
                      key={idx}
                      onClick={() => votePoll(poll.id, idx)}
                      className={`relative w-full text-left p-3 rounded-lg border overflow-hidden transition-colors ${
                        voted ? "border-accent" : "border-border"
                      } bg-surface-2`}
                    >
                      <div
                        className="absolute inset-y-0 left-0 bg-accent-soft"
                        style={{ width: `${pct}%` }}
                      />
                      <div className="relative flex justify-between text-xs gap-2">
                        <span className={voted ? "font-medium text-accent" : "text-ink"}>{opt}</span>
                        <span className="font-telemetry text-ink shrink-0">{pct}%</span>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          ))}

          {isClubAdmin && (
            <div className="bento-card p-4 space-y-3">
              <h4 className="text-sm font-medium text-ink">Create a poll</h4>
              <input
                value={newPollQ}
                onChange={(e) => setNewPollQ(e.target.value)}
                placeholder="Question"
                className="cmd-input w-full"
              />
              <input
                value={newPollOpts}
                onChange={(e) => setNewPollOpts(e.target.value)}
                placeholder="Options separated by commas"
                className="cmd-input w-full"
              />
              <button onClick={publishPoll} className="cmd-btn cmd-btn-accent w-full">
                Publish poll
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
