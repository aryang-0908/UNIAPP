import { useEffect, useState } from 'react';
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
} from 'lucide-react';
import { apiRequest, getWsUrl, UserProfile } from '../api/client';
import { AnimatedEntrance, FlipCard3D, QRMatrixSvg, TextStagger } from '../components/MotionPrimitives';
import { ReportModal } from '../components/ReportModal';

export function ServicesPage({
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

  const [lfPosts, setLfPosts] = useState<any[]>([]);
  const [lfFilter, setLfFilter] = useState<'all' | 'lost' | 'found'>('all');
  const [newLfOpen, setNewLfOpen] = useState(false);
  const [lfType, setLfType] = useState<'lost' | 'found'>('found');
  const [lfTitle, setLfTitle] = useState('');
  const [lfCat, setLfCat] = useState('Electronics');
  const [lfLoc, setLfLoc] = useState('');
  const [lfPrompt, setLfPrompt] = useState('');
  const [claimPost, setClaimPost] = useState<any>(null);
  const [claimAnswer, setClaimAnswer] = useState('');

  const [chats, setChats] = useState<any[]>([]);
  const [activeChat, setActiveChat] = useState<any>(null);
  const [messages, setMessages] = useState<any[]>([]);
  const [chatInput, setChatInput] = useState('');
  const [replyQuote, setReplyQuote] = useState('');

  const [gym, setGym] = useState<any>(null);
  const [gymSlot, setGymSlot] = useState('Morning (6:00–7:30 AM)');
  const [gymPlan, setGymPlan] = useState('Semester Pass (₹3,600)');
  const [gymReceipt, setGymReceipt] = useState('UPI-VIT-508219');
  const [medicalAck, setMedicalAck] = useState(true);

  const [polls, setPolls] = useState<any[]>([]);
  const [announcements, setAnnouncements] = useState<any[]>([]);
  const [newAnn, setNewAnn] = useState('');
  const [newPollQ, setNewPollQ] = useState('');
  const [newPollOpts, setNewPollOpts] = useState('Option A, Option B, Option C');

  const [reportTarget, setReportTarget] = useState<{ targetType: 'lost_found' | 'message'; targetId: number; label: string } | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const loadMessages = async (chatId: number) => {
    const res = await apiRequest<{ messages: any[] }>(`/chats/${chatId}/messages`);
    setMessages(res.messages);
  };

  const loadAll = async () => {
    try {
      const [lfRes, cRes, gRes, pRes] = await Promise.all([
        apiRequest<{ posts: any[] }>('/lost-found'),
        apiRequest<{ chats: any[] }>('/chats'),
        apiRequest<any>('/gym'),
        apiRequest<any>('/polls'),
      ]);
      setLfPosts(lfRes.posts);
      setChats(cRes.chats);
      setGym(gRes);
      setPolls(pRes.polls);
      setAnnouncements(pRes.announcements);
      const target = initialChatId ? cRes.chats.find((c) => c.id === initialChatId) : cRes.chats[0];
      if (target && !activeChat) {
        setActiveChat(target);
        loadMessages(target.id);
      }
    } catch {
      // ignore
    }
  };

  useEffect(() => {
    loadAll();
  }, [user.id, initialChatId]);

  useEffect(() => {
    let ws: WebSocket | null = null;
    try {
      ws = new WebSocket(getWsUrl());
      ws.onmessage = (ev) => {
        try {
          const parsed = JSON.parse(ev.data);
          if (parsed.event === 'chat:message') {
            if (activeChat && parsed.payload.chatId === activeChat.id) loadMessages(activeChat.id);
            apiRequest<{ chats: any[] }>('/chats').then((r) => setChats(r.chats));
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
      // ignore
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
    const res = await apiRequest<{ chatId: number }>(`/lost-found/claims/${claimId}/approve`, { method: 'POST' });
    setToast('Match approved! 1:1 Handover chat opened.');
    await loadAll();
    setSub('chat');
    const cList = await apiRequest<{ chats: any[] }>('/chats');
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
    if (!medicalAck) return setToast('Please confirm the medical declaration first.');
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
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-[11px] font-bold tracking-widest text-[#F97316] uppercase">
            CAMPUS SERVICES & REAL-TIME
          </p>
          <h1 className="text-2xl font-extrabold text-[#0F172A]">
            <TextStagger text="Explore & Utilities" staggerSec={0.12} durationSec={0.26} />
          </h1>
        </div>
        {sub === 'lost' && (
          <button
            onClick={() => setNewLfOpen(true)}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#F97316] text-white text-xs font-bold shadow-xs"
          >
            <Plus className="w-4 h-4" /> Post Item
          </button>
        )}
      </div>

      {toast && (
        <button onClick={() => setToast(null)} className="w-full text-left bg-[#0F172A] text-[#10B981] px-4 py-2.5 rounded-xl text-xs font-semibold">
          {toast}
        </button>
      )}

      <div className="inline-flex bg-white p-1.5 rounded-2xl border border-[#E5E7F0] gap-1 flex-wrap">
        {(
          [
            ['lost', 'Lost & Found'],
            ['chat', 'Messages'],
            ['gym', 'Gym Pass'],
            ['polls', 'Live Polls'],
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

      {/* 1. LOST & FOUND */}
      {sub === 'lost' && (
        <div className="space-y-4">
          <div className="flex gap-2">
            {(['all', 'found', 'lost'] as const).map((f) => (
              <button
                key={f}
                onClick={() => setLfFilter(f)}
                className={`px-3.5 py-1.5 rounded-full text-xs font-bold border ${
                  lfFilter === f ? 'bg-[#0F172A] text-white border-[#0F172A]' : 'bg-white text-[#475569] border-[#E5E7F0]'
                }`}
              >
                {f.toUpperCase()}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {shownLf.map((post, idx) => {
              const isFound = post.type === 'found';
              return (
                <AnimatedEntrance key={post.id} delay={idx * 0.05}>
                  <div className="bg-white rounded-2xl border border-[#E5E7F0] p-5 shadow-xs space-y-3">
                    <div className="flex items-center justify-between">
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                          isFound ? 'bg-[#FFEDD5] text-[#F97316]' : 'bg-[#FFE4E6] text-[#F43F5E]'
                        }`}
                      >
                        {post.type.toUpperCase()} • {post.category}
                      </span>
                      <div className="flex items-center gap-2">
                        <span className={`font-mono-timer text-[10px] font-bold ${post.status === 'resolved' ? 'text-[#10B981]' : 'text-[#475569]'}`}>
                          {post.status.toUpperCase()}
                        </span>
                        <button onClick={() => setReportTarget({ targetType: 'lost_found', targetId: post.id, label: post.title })}>
                          <ShieldAlert className="w-4 h-4 text-[#94A3B8] hover:text-[#F43F5E]" />
                        </button>
                      </div>
                    </div>

                    <h3 className="font-bold text-base text-[#0F172A]">{post.title}</h3>
                    <p className="inline-flex items-center gap-1.5 text-xs text-[#475569]">
                      <MapPin className="w-3.5 h-3.5" /> {post.location} • {post.eventTime}
                    </p>
                    {post.description && <p className="text-xs text-[#0F172A]">{post.description}</p>}

                    {post.hasVerification && post.status === 'open' && !post.isOwner && (
                      <div className="flex items-center gap-2 bg-[#FFEDD5] px-3 py-2 rounded-xl text-xs font-semibold text-[#F97316]">
                        <Lock className="w-3.5 h-3.5 shrink-0" /> Protected by Hidden Verification Question
                      </div>
                    )}

                    {post.status === 'open' && !post.isOwner && !post.myClaim && (
                      <button
                        onClick={() => {
                          setClaimAnswer('');
                          setClaimPost(post);
                        }}
                        className="w-full py-2.5 rounded-xl bg-[#F97316] text-white text-xs font-bold inline-flex items-center justify-center gap-1.5"
                      >
                        <Search className="w-3.5 h-3.5" /> {isFound ? 'Verify Ownership & Claim' : 'I Found This Item'}
                      </button>
                    )}

                    {post.myClaim && (
                      <p className="text-xs font-bold text-[#10B981]">
                        Your Claim Status: {post.myClaim.status.toUpperCase()}
                      </p>
                    )}

                    {post.isOwner && post.claims.length > 0 && (
                      <div className="bg-[#F6F7FB] p-3 rounded-xl space-y-2">
                        <p className="text-[10px] font-bold text-[#475569] uppercase">
                          Incoming Claims ({post.claims.length})
                        </p>
                        {post.claims.map((c: any) => (
                          <div key={c.id} className="bg-white p-2.5 rounded-lg border border-[#E5E7F0] space-y-1">
                            <p className="text-xs font-bold text-[#0F172A]">
                              {c.claimantName} ({c.claimantRegNo})
                            </p>
                            <p className="text-xs text-[#475569]">Answer: "{c.answer}"</p>
                            {c.status === 'pending' && (
                              <button
                                onClick={() => approveClaim(c.id)}
                                className="w-full py-1.5 rounded-lg bg-[#10B981] text-white text-xs font-bold"
                              >
                                Approve Match & Open 1:1 Chat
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
          </div>
        </div>
      )}

      {/* 2. SPLIT-PANE REAL-TIME CHAT */}
      {sub === 'chat' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-4 space-y-2.5">
            {chats.map((c) => {
              const selected = activeChat?.id === c.id;
              return (
                <div
                  key={c.id}
                  onClick={() => {
                    setActiveChat(c);
                    loadMessages(c.id);
                  }}
                  className={`cursor-pointer p-4 rounded-2xl border transition flex items-center gap-3 ${
                    selected ? 'bg-[#EDE9FE] border-[#6C5CE7]' : 'bg-white border-[#E5E7F0] hover:border-[#CBD5E1]'
                  }`}
                >
                  <div
                    className={`w-10 h-10 rounded-full flex items-center justify-center shrink-0 ${
                      c.type === 'group' ? 'bg-[#EDE9FE] text-[#6C5CE7]' : 'bg-[#DBEAFE] text-[#3B82F6]'
                    }`}
                  >
                    <MessageCircle className="w-5 h-5" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-2">
                      <p className="font-bold text-sm text-[#0F172A] truncate">{c.title}</p>
                      <span className="font-mono-timer text-[10px] font-bold text-[#3B82F6] shrink-0">
                        {c.type === 'group' ? `${c.memberCount}m` : 'DM'}
                      </span>
                    </div>
                    <p className="text-xs text-[#475569] truncate">{c.lastMessage}</p>
                  </div>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      toggleMute(c.id);
                    }}
                    className="p-1.5"
                  >
                    <BellOff className={`w-4 h-4 ${c.muted ? 'text-[#F43F5E]' : 'text-[#94A3B8]'}`} />
                  </button>
                </div>
              );
            })}
          </div>

          <div className="lg:col-span-8 bg-white rounded-2xl border border-[#E5E7F0] p-5 shadow-xs flex flex-col justify-between min-h-[460px]">
            {activeChat ? (
              <>
                <div className="flex items-center justify-between pb-3 border-b border-[#E5E7F0]">
                  <h3 className="font-bold text-base text-[#0F172A]">{activeChat.title}</h3>
                  <span className="font-mono-timer text-xs font-bold text-[#3B82F6]">
                    {activeChat.type.toUpperCase()}
                  </span>
                </div>

                <div className="flex-1 py-4 space-y-3 overflow-y-auto max-h-[340px]">
                  {messages.map((m) => (
                    <div
                      key={m.id}
                      className={`max-w-[80%] p-3.5 rounded-2xl space-y-1 ${
                        m.isMine ? 'ml-auto bg-[#0F172A] text-white' : 'bg-[#F6F7FB] text-[#0F172A]'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-3">
                        <span className={`text-[11px] font-bold ${m.isMine ? 'text-[#D1FAE5]' : 'text-[#6C5CE7]'}`}>
                          {m.senderName}
                        </span>
                        <div className="flex gap-2">
                          <button onClick={() => setReplyQuote(m.content)}>
                            <Reply className="w-3.5 h-3.5 opacity-60 hover:opacity-100" />
                          </button>
                          {!m.isMine && (
                            <button
                              onClick={() =>
                                setReportTarget({ targetType: 'message', targetId: m.id, label: m.content.slice(0, 30) })
                              }
                            >
                              <ShieldAlert className="w-3.5 h-3.5 opacity-60 hover:text-[#F43F5E]" />
                            </button>
                          )}
                        </div>
                      </div>
                      {m.replyToText && <p className="text-[11px] italic opacity-75">↳ {m.replyToText}</p>}
                      <p className="text-sm">{m.content}</p>
                      <div className="flex flex-wrap gap-1.5 pt-1">
                        {Object.entries(m.reactions || {}).map(([em, cnt]) => (
                          <button
                            key={em}
                            onClick={() => reactMessage(m.id, em)}
                            className="px-2 py-0.5 rounded-full bg-white/90 text-[#0F172A] text-[11px] font-semibold"
                          >
                            {em} {String(cnt)}
                          </button>
                        ))}
                        <button
                          onClick={() => reactMessage(m.id, '❤️')}
                          className="px-2 py-0.5 rounded-full bg-white/90 text-[#0F172A] text-[11px]"
                        >
                          + ❤️
                        </button>
                      </div>
                    </div>
                  ))}
                </div>

                <div className="space-y-2 pt-3 border-t border-[#E5E7F0]">
                  {replyQuote && (
                    <div className="flex items-center justify-between bg-[#F6F7FB] px-3 py-1.5 rounded-lg text-xs text-[#475569]">
                      <span className="truncate">Replying to: {replyQuote}</span>
                      <button onClick={() => setReplyQuote('')}>
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  )}
                  <div className="flex gap-2">
                    <input
                      value={chatInput}
                      onChange={(e) => setChatInput(e.target.value)}
                      onKeyDown={(e) => e.key === 'Enter' && sendMessage()}
                      placeholder="Message campus group..."
                      className="flex-1 rounded-xl border border-[#E5E7F0] bg-[#F6F7FB] px-4 py-2.5 text-sm outline-none focus:border-[#6C5CE7]"
                    />
                    <button
                      onClick={sendMessage}
                      className="px-4 rounded-xl bg-[#6C5CE7] text-white flex items-center justify-center"
                    >
                      <Send className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </>
            ) : (
              <p className="text-sm text-[#475569]">Select a chat room</p>
            )}
          </div>
        </div>
      )}

      {/* 3. GYM PASS */}
      {sub === 'gym' && gym && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-6 space-y-5">
            {gym.myApplication?.status === 'approved' && gym.myApplication.qr_token && (
              <FlipCard3D
                heightClass="h-52"
                front={
                  <div className="h-full bg-[#0F172A] rounded-3xl p-6 text-white shadow-xl flex flex-col justify-between">
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] font-bold tracking-widest text-[#10B981]">
                        DIGITAL CAMPUS GYM PASS
                      </span>
                      <span className="font-mono-timer text-[10px] font-bold bg-[#1E293B] px-3 py-1 rounded-full">
                        ACTIVE • CLICK TO FLIP 3D
                      </span>
                    </div>
                    <div>
                      <p className="text-xl font-bold">
                        {user.name} • {user.regNo}
                      </p>
                      <p className="text-xs text-[#94A3B8] mt-1">
                        {gym.myApplication.slot} • {gym.myApplication.plan}
                      </p>
                    </div>
                    <span className="self-start font-mono-timer text-xs font-bold bg-[#6C5CE7] px-3 py-1.5 rounded-lg">
                      {gym.myApplication.qr_token}
                    </span>
                  </div>
                }
                back={
                  <div className="h-full bg-[#6C5CE7] rounded-3xl p-6 text-white shadow-xl flex items-center gap-5">
                    <QRMatrixSvg token={gym.myApplication.qr_token} size={112} />
                    <div className="space-y-1">
                      <p className="text-[10px] font-bold tracking-widest text-[#D1FAE5]">TURNSTILE QR VERIFIED</p>
                      <p className="text-lg font-bold">Main Campus Gym</p>
                      <p className="text-xs text-[#E2E8F0]">Valid .edu member • Click to flip back</p>
                    </div>
                  </div>
                }
              />
            )}

            <div className="bg-white rounded-2xl border border-[#E5E7F0] p-5 shadow-xs space-y-3">
              <h3 className="font-bold text-base text-[#0F172A] inline-flex items-center gap-2">
                <Dumbbell className="w-4 h-4 text-[#6C5CE7]" /> Campus Gym Slot Capacities
              </h3>
              {gym.slots.map((s: any) => {
                const pct = Math.round((s.occupied / s.capacity) * 100);
                return (
                  <div key={s.id} className="space-y-1">
                    <div className="flex justify-between text-xs">
                      <span className="text-[#475569] font-medium">{s.label}</span>
                      <span className="font-mono-timer font-bold text-[#0F172A]">
                        {s.occupied}/{s.capacity}
                      </span>
                    </div>
                    <div className="h-2 bg-[#F6F7FB] rounded-full overflow-hidden">
                      <div className="h-2 bg-[#6C5CE7] rounded-full" style={{ width: `${pct}%` }} />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="lg:col-span-6 space-y-5">
            <div className="bg-white rounded-2xl border border-[#E5E7F0] p-5 shadow-xs space-y-3">
              <h3 className="font-bold text-base text-[#0F172A]">Apply for Membership</h3>
              <div className="flex flex-wrap gap-2">
                {gym.slots.map((s: any) => (
                  <button
                    key={s.id}
                    onClick={() => setGymSlot(s.label)}
                    className={`px-3 py-1.5 rounded-full text-xs font-bold border ${
                      gymSlot === s.label ? 'bg-[#0F172A] text-white border-[#0F172A]' : 'bg-[#F6F7FB] text-[#475569] border-[#E5E7F0]'
                    }`}
                  >
                    {s.label.split(' ')[0]}
                  </button>
                ))}
              </div>
              <div className="grid grid-cols-2 gap-2">
                {gym.plans.map((p: any) => (
                  <button
                    key={p.id}
                    onClick={() => setGymPlan(p.label)}
                    className={`py-2 px-3 rounded-xl text-xs font-bold border ${
                      gymPlan === p.label ? 'bg-[#0F172A] text-white border-[#0F172A]' : 'bg-[#F6F7FB] text-[#475569] border-[#E5E7F0]'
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
                className="w-full rounded-xl border border-[#E5E7F0] bg-[#F6F7FB] px-3.5 py-2.5 text-sm"
              />
              <button onClick={() => setMedicalAck(!medicalAck)} className="flex items-center gap-2 text-xs text-[#475569]">
                <CheckCircle2 className={`w-4 h-4 ${medicalAck ? 'text-[#10B981]' : 'text-[#94A3B8]'}`} />
                I confirm medical fitness for campus gym usage.
              </button>
              <button onClick={submitGymApp} className="w-full py-3 rounded-xl bg-[#6C5CE7] text-white font-bold text-xs">
                {gym.myApplication ? `Re-Apply (Current: ${gym.myApplication.status.toUpperCase()})` : 'Submit Gym Form'}
              </button>
            </div>

            {isGymAdmin && gym.adminApplications.length > 0 && (
              <div className="bg-white rounded-2xl border border-[#E5E7F0] p-5 shadow-xs space-y-3">
                <h3 className="font-bold text-base text-[#0F172A]">Facility Admin Approval Queue</h3>
                {gym.adminApplications.map((app: any) => (
                  <div key={app.id} className="bg-[#F6F7FB] p-3 rounded-xl space-y-1.5">
                    <p className="text-xs font-bold text-[#0F172A]">
                      {app.name} ({app.reg_no}) • {app.status.toUpperCase()}
                    </p>
                    <p className="text-xs text-[#475569]">
                      {app.slot} • {app.plan} • {app.receipt_ref}
                    </p>
                    {app.status === 'pending' && (
                      <div className="flex gap-2 pt-1">
                        <button
                          onClick={() => reviewGym(app.id, 'approved')}
                          className="flex-1 py-1.5 rounded-lg bg-[#10B981] text-white text-xs font-bold"
                        >
                          Approve & Issue QR
                        </button>
                        <button
                          onClick={() => reviewGym(app.id, 'rejected')}
                          className="flex-1 py-1.5 rounded-lg bg-[#F43F5E] text-white text-xs font-bold"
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

      {/* 4. LIVE POLLS & LIVE EVENT MODE */}
      {sub === 'polls' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-5 bg-white rounded-2xl border border-[#E5E7F0] p-5 shadow-xs space-y-3 h-fit">
            <h3 className="font-bold text-base text-[#0F172A] inline-flex items-center gap-2">
              <Radio className="w-4 h-4 text-[#F43F5E]" /> Live Event Mode Updates
            </h3>
            {announcements.map((a) => (
              <div key={a.id} className="bg-[#FFE4E6] p-3 rounded-xl space-y-1">
                <p className="text-[11px] font-bold text-[#F43F5E]">{a.club_name}</p>
                <p className="text-xs font-medium text-[#0F172A]">{a.message}</p>
              </div>
            ))}
            {isClubAdmin && (
              <div className="flex gap-2 pt-1">
                <input
                  value={newAnn}
                  onChange={(e) => setNewAnn(e.target.value)}
                  placeholder="Push live update..."
                  className="flex-1 rounded-xl border border-[#E5E7F0] bg-[#F6F7FB] px-3 py-2 text-xs"
                />
                <button onClick={publishLiveAnnouncement} className="px-3 rounded-xl bg-[#6C5CE7] text-white">
                  <Send className="w-4 h-4" />
                </button>
              </div>
            )}
          </div>

          <div className="lg:col-span-7 space-y-4">
            {polls.map((poll) => (
              <div key={poll.id} className="bg-white rounded-2xl border border-[#E5E7F0] p-5 shadow-xs space-y-3">
                <div className="flex justify-between text-xs">
                  <span className="inline-flex items-center gap-1.5 font-bold text-[#6C5CE7]">
                    <Vote className="w-4 h-4" /> {poll.clubName}
                  </span>
                  <span className="text-[#475569]">{poll.totalVotes} votes</span>
                </div>
                <h4 className="font-bold text-base text-[#0F172A]">{poll.question}</h4>
                <div className="space-y-2">
                  {poll.options.map((opt: string, idx: number) => {
                    const cnt = poll.counts[idx] || 0;
                    const pct = poll.totalVotes > 0 ? Math.round((cnt / poll.totalVotes) * 100) : 0;
                    const voted = poll.myVoteIndex === idx;
                    return (
                      <button
                        key={idx}
                        onClick={() => votePoll(poll.id, idx)}
                        className={`relative w-full text-left p-3 rounded-xl border overflow-hidden ${
                          voted ? 'border-[#6C5CE7]' : 'border-[#E5E7F0]'
                        } bg-[#F6F7FB]`}
                      >
                        <div className="absolute inset-y-0 left-0 bg-[#EDE9FE] transition-all" style={{ width: `${pct}%` }} />
                        <div className="relative flex justify-between text-xs">
                          <span className={voted ? 'font-bold text-[#6C5CE7]' : 'font-medium text-[#0F172A]'}>
                            {voted ? '✓ ' : ''}
                            {opt}
                          </span>
                          <span className="font-mono-timer font-bold">{pct}%</span>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}

            {isClubAdmin && (
              <div className="bg-white rounded-2xl border border-[#E5E7F0] p-5 shadow-xs space-y-2.5">
                <h4 className="font-bold text-sm text-[#0F172A]">Launch Live Club Poll</h4>
                <input
                  value={newPollQ}
                  onChange={(e) => setNewPollQ(e.target.value)}
                  placeholder="Poll Question..."
                  className="w-full rounded-xl border border-[#E5E7F0] bg-[#F6F7FB] px-3.5 py-2 text-xs"
                />
                <input
                  value={newPollOpts}
                  onChange={(e) => setNewPollOpts(e.target.value)}
                  placeholder="Comma-separated options"
                  className="w-full rounded-xl border border-[#E5E7F0] bg-[#F6F7FB] px-3.5 py-2 text-xs"
                />
                <button onClick={publishPoll} className="w-full py-2.5 rounded-xl bg-[#6C5CE7] text-white text-xs font-bold">
                  Publish Live Poll
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* New Lost & Found Modal */}
      {newLfOpen && (
        <div className="fixed inset-0 z-50 bg-[#0F172A]/60 flex items-center justify-center p-4">
          <div className="w-full max-w-md bg-white rounded-3xl p-6 space-y-3 shadow-2xl">
            <div className="flex justify-between items-center">
              <h3 className="font-bold text-lg text-[#0F172A]">Post Lost or Found Item</h3>
              <button onClick={() => setNewLfOpen(false)}>
                <X className="w-5 h-5 text-[#475569]" />
              </button>
            </div>
            <div className="flex gap-2">
              {(['found', 'lost'] as const).map((t) => (
                <button
                  key={t}
                  onClick={() => setLfType(t)}
                  className={`px-3.5 py-1.5 rounded-full text-xs font-bold ${
                    lfType === t ? 'bg-[#0F172A] text-white' : 'bg-[#F6F7FB] text-[#475569]'
                  }`}
                >
                  {t.toUpperCase()}
                </button>
              ))}
            </div>
            <input value={lfTitle} onChange={(e) => setLfTitle(e.target.value)} placeholder="Item Name" className="w-full rounded-xl border border-[#E5E7F0] bg-[#F6F7FB] px-3.5 py-2.5 text-sm" />
            <input value={lfCat} onChange={(e) => setLfCat(e.target.value)} placeholder="Category (ID Card, Electronics, Keys, Bottle)" className="w-full rounded-xl border border-[#E5E7F0] bg-[#F6F7FB] px-3.5 py-2.5 text-sm" />
            <input value={lfLoc} onChange={(e) => setLfLoc(e.target.value)} placeholder="Location (e.g. SJT 308)" className="w-full rounded-xl border border-[#E5E7F0] bg-[#F6F7FB] px-3.5 py-2.5 text-sm" />
            {lfType === 'found' && (
              <input value={lfPrompt} onChange={(e) => setLfPrompt(e.target.value)} placeholder="Hidden Verification Question" className="w-full rounded-xl border border-[#E5E7F0] bg-[#F6F7FB] px-3.5 py-2.5 text-sm" />
            )}
            <button onClick={createLfPost} className="w-full py-3 rounded-xl bg-[#6C5CE7] text-white font-bold text-sm">
              Publish Item
            </button>
          </div>
        </div>
      )}

      {/* Claim Modal */}
      {claimPost && (
        <div className="fixed inset-0 z-50 bg-[#0F172A]/60 flex items-center justify-center p-4">
          <div className="w-full max-w-md bg-white rounded-3xl p-6 space-y-3 shadow-2xl">
            <div className="flex justify-between items-center">
              <h3 className="font-bold text-lg text-[#0F172A]">Anti-Fraud Verification</h3>
              <button onClick={() => setClaimPost(null)}>
                <X className="w-5 h-5 text-[#475569]" />
              </button>
            </div>
            <p className="font-bold text-sm text-[#0F172A]">{claimPost.title}</p>
            <div className="flex items-center gap-2 bg-[#FFEDD5] px-3 py-2.5 rounded-xl text-xs font-semibold text-[#F97316]">
              <Lock className="w-4 h-4 shrink-0" />
              {claimPost.verificationPrompt || 'Describe an identifying detail only the owner knows'}
            </div>
            <input
              value={claimAnswer}
              onChange={(e) => setClaimAnswer(e.target.value)}
              placeholder="Your private verification answer..."
              className="w-full rounded-xl border border-[#E5E7F0] bg-[#F6F7FB] px-3.5 py-2.5 text-sm"
            />
            <button onClick={submitClaim} className="w-full py-3 rounded-xl bg-[#F97316] text-white font-bold text-sm">
              Submit Verification Answer
            </button>
          </div>
        </div>
      )}

      <ReportModal
        open={Boolean(reportTarget)}
        target={reportTarget}
        onClose={() => setReportTarget(null)}
        onReported={(res) => {
          setToast(res.autoShielded ? 'Auto-Shielded! Item hidden for moderation.' : 'Report submitted.');
          loadAll();
        }}
      />
    </div>
  );
}
