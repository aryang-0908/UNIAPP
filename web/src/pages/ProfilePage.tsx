import { useEffect, useState } from 'react';
import { Award, CheckCircle2, Heart, Pencil, Plus, Shield, ShieldAlert, Sparkles, ThumbsUp, X } from 'lucide-react';
import { apiRequest, UserProfile } from '../api/client';
import { AnimatedEntrance, FlipCard3D, QRMatrixSvg, TextStagger } from '../components/MotionPrimitives';

export function ProfilePage({
  user,
  onUserUpdated,
}: {
  user: UserProfile;
  onUserUpdated: (u: UserProfile) => void;
}) {
  const [sub, setSub] = useState<'wallet' | 'portfolio' | 'feedback' | 'mod'>('wallet');
  const [achievements, setAchievements] = useState<any[]>([]);
  const [posts, setPosts] = useState<any[]>([]);
  const [feedback, setFeedback] = useState<any[]>([]);
  const [modQueue, setModQueue] = useState<any>(null);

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
        setModQueue(await apiRequest<any>('/moderation/queue'));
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
    const res = await apiRequest<{ user: UserProfile }>('/profile/privacy', { method: 'PATCH', body: next });
    onUserUpdated(res.user);
  };

  const saveProfile = async () => {
    const res = await apiRequest<{ user: UserProfile }>('/profile', {
      method: 'PATCH',
      body: { name: editName, regNo: editRegNo, branch: editBranch, bio: editBio },
    });
    onUserUpdated(res.user);
    setEditOpen(false);
  };

  const addAchievement = async () => {
    if (!newAchTitle.trim()) return;
    await apiRequest('/achievements', { method: 'POST', body: { title: newAchTitle.trim(), type: newAchType, date: 'Apr 2026' } });
    setNewAchTitle('');
    await loadAll();
  };

  const addCampusPost = async () => {
    if (!newPostCap.trim()) return;
    await apiRequest('/campus-posts', { method: 'POST', body: { caption: newPostCap.trim(), tag: 'Campus Life' } });
    setNewPostCap('');
    await loadAll();
  };

  const toggleLike = async (postId: number) => {
    await apiRequest(`/campus-posts/${postId}/like`, { method: 'POST' });
    await loadAll();
  };

  const submitFeedback = async () => {
    if (!fbTitle.trim() || !fbDesc.trim()) return;
    await apiRequest('/feedback', { method: 'POST', body: { category: fbCat, title: fbTitle.trim(), description: fbDesc.trim() } });
    setFbTitle('');
    setFbDesc('');
    await loadAll();
  };

  const upvoteFeedback = async (id: number) => {
    await apiRequest(`/feedback/${id}/upvote`, { method: 'POST' });
    await loadAll();
  };

  const modAction = async (reportId: number, action: string) => {
    await apiRequest(`/moderation/reports/${reportId}/action`, { method: 'POST', body: { action } });
    await loadAll();
  };

  const verifyClub = async (clubId: number, status: 'verified' | 'rejected') => {
    await apiRequest(`/moderation/clubs/${clubId}/verify`, { method: 'POST', body: { status } });
    await loadAll();
  };

  const initials = user.name.split(' ').map((p) => p[0]).join('').slice(0, 2);

  return (
    <div className="space-y-6">
      {/* Header Card */}
      <div className="bg-white rounded-3xl border border-[#E5E7F0] p-6 shadow-xs space-y-3">
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-4">
            <div
              className="w-14 h-14 rounded-full flex items-center justify-center text-white font-bold text-xl shrink-0"
              style={{ backgroundColor: user.avatarColor }}
            >
              {initials}
            </div>
            <div>
              <h1 className="text-xl font-extrabold text-[#0F172A]">
                <TextStagger text={user.name} staggerSec={0.1} durationSec={0.25} />
              </h1>
              <p className="text-xs font-medium text-[#475569]">
                {user.regNo} • {user.branch} '{String(user.gradYear).slice(-2)}
              </p>
              <p className="font-mono-timer text-xs text-[#6C5CE7] mt-0.5">{user.eduEmail}</p>
            </div>
          </div>
          <button
            onClick={() => {
              setEditName(user.name);
              setEditRegNo(user.regNo);
              setEditBranch(user.branch);
              setEditBio(user.bio);
              setEditOpen(true);
            }}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-[#EDE9FE] text-[#6C5CE7] text-xs font-bold hover:opacity-90"
          >
            <Pencil className="w-3.5 h-3.5" /> Edit Profile
          </button>
        </div>

        <p className="text-sm text-[#0F172A]">{user.bio}</p>
        <div className="flex flex-wrap gap-1.5">
          <span className="px-2.5 py-0.5 rounded-full bg-[#D1FAE5] text-[#10B981] text-[10px] font-bold">
            {user.role.replace('_', ' ').toUpperCase()}
          </span>
          {user.clubs.map((c) => (
            <span key={c} className="px-2.5 py-0.5 rounded-full bg-[#EDE9FE] text-[#6C5CE7] text-[10px] font-bold">
              {c}
            </span>
          ))}
        </div>
      </div>

      {/* Sub-tabs */}
      <div className="inline-flex bg-white p-1.5 rounded-2xl border border-[#E5E7F0] gap-1 flex-wrap">
        {(
          [
            ['wallet', '3D Wallet'],
            ['portfolio', 'Portfolio'],
            ['feedback', 'Feedback'],
            ...(user.role === 'moderator' ? [['mod', 'Mod Queue'] as const] : []),
          ] as Array<['wallet' | 'portfolio' | 'feedback' | 'mod', string]>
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

      {/* 1. 3D WALLET & DEPTH DECK */}
      {sub === 'wallet' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-6 space-y-4">
            <p className="text-[10px] font-bold tracking-widest text-[#475569] uppercase">
              Interactive 3D Campus Wallet (Click to Flip)
            </p>
            <FlipCard3D
              heightClass="h-52"
              front={
                <div className="h-full bg-[#0F172A] rounded-3xl p-6 text-white shadow-xl flex flex-col justify-between">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-bold tracking-widest text-[#10B981]">
                      VERIFIED .EDU STUDENT PASS
                    </span>
                    <span className="font-mono-timer text-[10px] font-bold bg-[#1E293B] px-3 py-1 rounded-full">
                      ACTIVE • SEM II
                    </span>
                  </div>
                  <div>
                    <p className="text-xl font-bold">
                      {user.name} • {user.regNo}
                    </p>
                    <p className="text-xs text-[#94A3B8] mt-1">
                      {user.branch} • Class of {user.gradYear}
                    </p>
                  </div>
                  <span className="self-start font-mono-timer text-xs font-bold bg-[#6C5CE7] px-3 py-1.5 rounded-lg">
                    ID-{user.regNo} • CLICK TO FLIP 3D
                  </span>
                </div>
              }
              back={
                <div className="h-full bg-[#6C5CE7] rounded-3xl p-6 text-white shadow-xl flex items-center gap-5">
                  <QRMatrixSvg token={`ID-${user.regNo}-${user.id}`} size={112} />
                  <div className="space-y-1 min-w-0">
                    <p className="text-[10px] font-bold tracking-widest text-[#D1FAE5]">SCAN AT CAMPUS GATES</p>
                    <p className="text-base font-bold break-all">{user.eduEmail}</p>
                    <p className="text-xs text-[#E2E8F0]">Valid for Gym, Library & Club Event Check-Ins</p>
                  </div>
                </div>
              }
            />

            <div className="bg-white rounded-2xl border border-[#E5E7F0] p-5 shadow-xs space-y-3">
              <h3 className="font-bold text-sm text-[#0F172A] inline-flex items-center gap-2">
                <Shield className="w-4 h-4 text-[#6C5CE7]" /> Privacy Controls
              </h3>
              {(
                [
                  ['showTimetable', 'Share FFCS Timetable with Friends'],
                  ['allowDmRequests', 'Allow 1:1 DM Requests'],
                  ['showProfileFeed', 'Show Campus Life Feed on Profile'],
                ] as const
              ).map(([k, label]) => (
                <div key={k} className="flex items-center justify-between py-2 border-b border-[#E5E7F0] last:border-0">
                  <span className="text-xs font-medium text-[#0F172A]">{label}</span>
                  <button
                    onClick={() => togglePrivacy(k)}
                    className={`px-3 py-1 rounded-full text-xs font-bold ${
                      user.privacySettings[k] ? 'bg-[#D1FAE5] text-[#10B981]' : 'bg-[#F6F7FB] text-[#475569]'
                    }`}
                  >
                    {user.privacySettings[k] ? 'On' : 'Off'}
                  </button>
                </div>
              ))}
            </div>
          </div>

          <div className="lg:col-span-6 space-y-3">
            <p className="text-[10px] font-bold tracking-widest text-[#475569] uppercase">Live Module 3D Depth Deck</p>
            {[
              { tag: 'FFCS TIMETABLE MATCH', pill: 'bg-[#D1FAE5] text-[#10B981]', text: '3 Friends Free • Tue 2:00–4:00 PM', ry: -3 },
              { tag: 'LOST & FOUND SHIELD', pill: 'bg-[#FFEDD5] text-[#F97316]', text: 'Anti-Fraud Hidden Verification Active', ry: -2 },
              { tag: 'ACCOUNTABLE CONFESSIONS', pill: 'bg-[#FFE4E6] text-[#F43F5E]', text: 'Zero Public ID • Auto-Shield at 3 Reports', ry: -1 },
            ].map((item, idx) => (
              <AnimatedEntrance key={item.tag} delay={idx * 0.08}>
                <div
                  className="perspective-900"
                  style={{ transform: `perspective(850px) rotateX(6deg) rotateY(${item.ry}deg)` }}
                >
                  <div className="bg-white rounded-2xl border border-[#E5E7F0] p-4 shadow-sm space-y-1.5 hover:border-[#6C5CE7] transition">
                    <span className={`inline-block px-2.5 py-0.5 rounded-full text-[10px] font-bold ${item.pill}`}>
                      {item.tag}
                    </span>
                    <p className="font-bold text-sm text-[#0F172A]">{item.text}</p>
                  </div>
                </div>
              </AnimatedEntrance>
            ))}
          </div>
        </div>
      )}

      {/* 2. PORTFOLIO */}
      {sub === 'portfolio' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="bg-white rounded-2xl border border-[#E5E7F0] p-5 shadow-xs space-y-3">
            <h3 className="font-bold text-base text-[#0F172A] inline-flex items-center gap-2">
              <Award className="w-4 h-4 text-[#6C5CE7]" /> Achievements & Portfolio
            </h3>
            {achievements.map((a) => (
              <div key={a.id} className="flex items-center gap-3 bg-[#F6F7FB] p-3 rounded-xl">
                <span className="font-mono-timer text-[10px] font-bold px-2 py-1 rounded bg-[#EDE9FE] text-[#6C5CE7]">
                  {a.type.toUpperCase()}
                </span>
                <div>
                  <p className="text-xs font-bold text-[#0F172A]">{a.title}</p>
                  <p className="text-[11px] text-[#475569]">{a.date}</p>
                </div>
              </div>
            ))}
            <div className="flex gap-1.5">
              {(['hackathon', 'internship', 'cert'] as const).map((t) => (
                <button
                  key={t}
                  onClick={() => setNewAchType(t)}
                  className={`px-3 py-1 rounded-full text-xs font-bold ${
                    newAchType === t ? 'bg-[#0F172A] text-white' : 'bg-[#F6F7FB] text-[#475569]'
                  }`}
                >
                  {t}
                </button>
              ))}
            </div>
            <div className="flex gap-2">
              <input
                value={newAchTitle}
                onChange={(e) => setNewAchTitle(e.target.value)}
                placeholder="Add achievement..."
                className="flex-1 rounded-xl border border-[#E5E7F0] bg-[#F6F7FB] px-3 py-2 text-xs"
              />
              <button onClick={addAchievement} className="px-3 rounded-xl bg-[#6C5CE7] text-white">
                <Plus className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-[#E5E7F0] p-5 shadow-xs space-y-3">
            <h3 className="font-bold text-base text-[#0F172A] inline-flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-[#10B981]" /> Campus Life Feed
            </h3>
            <div className="flex gap-2">
              <input
                value={newPostCap}
                onChange={(e) => setNewPostCap(e.target.value)}
                placeholder="Share a project demo or fest moment..."
                className="flex-1 rounded-xl border border-[#E5E7F0] bg-[#F6F7FB] px-3 py-2 text-xs"
              />
              <button onClick={addCampusPost} className="px-3 rounded-xl bg-[#6C5CE7] text-white">
                <Plus className="w-4 h-4" />
              </button>
            </div>
            {posts.map((p) => {
              const liked = (p.likedBy || []).includes(user.id);
              return (
                <div key={p.id} className="bg-[#F6F7FB] p-3.5 rounded-xl space-y-1.5">
                  <span className="text-[10px] font-bold text-[#6C5CE7] uppercase">{p.tag}</span>
                  <p className="text-xs font-medium text-[#0F172A]">{p.caption}</p>
                  <button onClick={() => toggleLike(p.id)} className="inline-flex items-center gap-1 text-xs text-[#475569]">
                    <Heart className={`w-3.5 h-3.5 ${liked ? 'text-[#F43F5E]' : ''}`} /> {p.likes_count} likes
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* 3. FEEDBACK */}
      {sub === 'feedback' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-5 bg-white rounded-2xl border border-[#E5E7F0] p-5 shadow-xs space-y-3 h-fit">
            <h3 className="font-bold text-base text-[#0F172A]">Submit Feedback / Feature Request</h3>
            <div className="flex flex-wrap gap-1.5">
              {(['Feature Request', 'Bug Report', 'Campus Service'] as const).map((c) => (
                <button
                  key={c}
                  onClick={() => setFbCat(c)}
                  className={`px-3 py-1 rounded-full text-xs font-bold ${
                    fbCat === c ? 'bg-[#0F172A] text-white' : 'bg-[#F6F7FB] text-[#475569]'
                  }`}
                >
                  {c}
                </button>
              ))}
            </div>
            <input value={fbTitle} onChange={(e) => setFbTitle(e.target.value)} placeholder="Short title..." className="w-full rounded-xl border border-[#E5E7F0] bg-[#F6F7FB] px-3.5 py-2 text-xs" />
            <textarea value={fbDesc} onChange={(e) => setFbDesc(e.target.value)} rows={3} placeholder="Describe what would help students..." className="w-full rounded-xl border border-[#E5E7F0] bg-[#F6F7FB] p-3 text-xs" />
            <button onClick={submitFeedback} className="w-full py-2.5 rounded-xl bg-[#6C5CE7] text-white text-xs font-bold">
              Post to Public Roadmap
            </button>
          </div>

          <div className="lg:col-span-7 space-y-3">
            {feedback.map((f) => (
              <div key={f.id} className="bg-white rounded-2xl border border-[#E5E7F0] p-4 shadow-xs flex items-center gap-4">
                <button
                  onClick={() => upvoteFeedback(f.id)}
                  className={`w-14 py-2.5 rounded-xl flex flex-col items-center gap-1 ${
                    f.hasUpvoted ? 'bg-[#6C5CE7] text-white' : 'bg-[#EDE9FE] text-[#6C5CE7]'
                  }`}
                >
                  <ThumbsUp className="w-4 h-4" />
                  <span className="font-mono-timer text-xs font-bold">{f.upvotes}</span>
                </button>
                <div className="flex-1">
                  <p className="text-[10px] font-bold text-[#6C5CE7]">
                    {f.category.toUpperCase()} • {f.status.replace('_', ' ').toUpperCase()}
                  </p>
                  <p className="font-bold text-sm text-[#0F172A]">{f.title}</p>
                  <p className="text-xs text-[#475569]">{f.description}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 4. MODERATOR QUEUE */}
      {sub === 'mod' && user.role === 'moderator' && modQueue && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="bg-white rounded-2xl border border-[#E5E7F0] p-5 shadow-xs space-y-3">
            <h3 className="font-bold text-base text-[#0F172A] inline-flex items-center gap-2">
              <ShieldAlert className="w-4 h-4 text-[#F43F5E]" /> Safety Reports Queue ({modQueue.reports.length})
            </h3>
            {modQueue.reports.map((r: any) => (
              <div key={r.id} className="bg-[#F6F7FB] p-3.5 rounded-xl space-y-1.5">
                <p className="text-[10px] font-bold text-[#6C5CE7]">
                  {r.target_type.toUpperCase()} • {r.reason} • {r.status.toUpperCase()}
                </p>
                <p className="text-xs font-bold text-[#0F172A]">{r.targetPreview}</p>
                <p className="text-[11px] text-[#475569]">Reported by {r.reporter_name}</p>
                {r.status === 'open' && (
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {[
                      ['dismiss', 'Dismiss', 'bg-[#475569]'],
                      ['hide_content', 'Hide Content', 'bg-[#F97316]'],
                      ['warn_user', 'Warn', 'bg-[#6C5CE7]'],
                      ['mute_user', 'Mute 24h', 'bg-[#F43F5E]'],
                      ['ban_user', 'Ban .edu', 'bg-[#991B1B]'],
                    ].map(([act, lbl, cls]) => (
                      <button
                        key={act}
                        onClick={() => modAction(r.id, act)}
                        className={`px-2.5 py-1 rounded-lg text-[11px] font-bold text-white ${cls}`}
                      >
                        {lbl}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>

          <div className="bg-white rounded-2xl border border-[#E5E7F0] p-5 shadow-xs space-y-3 h-fit">
            <h3 className="font-bold text-base text-[#0F172A] inline-flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-[#10B981]" /> Club Verification Requests
            </h3>
            {modQueue.clubs.map((c: any) => (
              <div key={c.id} className="flex items-center justify-between py-2 border-b border-[#E5E7F0] last:border-0">
                <div>
                  <p className="text-xs font-bold text-[#0F172A]">{c.name}</p>
                  <p className="text-[11px] text-[#475569]">
                    {c.category} • {c.verified_status.toUpperCase()}
                  </p>
                </div>
                {c.verified_status === 'pending' && (
                  <button
                    onClick={() => verifyClub(c.id, 'verified')}
                    className="px-3 py-1.5 rounded-lg bg-[#10B981] text-white text-xs font-bold"
                  >
                    Verify Club
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Edit Profile Modal */}
      {editOpen && (
        <div className="fixed inset-0 z-50 bg-[#0F172A]/60 flex items-center justify-center p-4">
          <div className="w-full max-w-md bg-white rounded-3xl p-6 space-y-3 shadow-2xl">
            <div className="flex justify-between items-center">
              <h3 className="font-bold text-lg text-[#0F172A]">Edit Student Profile</h3>
              <button onClick={() => setEditOpen(false)}>
                <X className="w-5 h-5 text-[#475569]" />
              </button>
            </div>
            <input value={editName} onChange={(e) => setEditName(e.target.value)} placeholder="Full Name" className="w-full rounded-xl border border-[#E5E7F0] bg-[#F6F7FB] px-3.5 py-2.5 text-sm" />
            <input value={editRegNo} onChange={(e) => setEditRegNo(e.target.value)} placeholder="Reg No" className="w-full rounded-xl border border-[#E5E7F0] bg-[#F6F7FB] px-3.5 py-2.5 text-sm" />
            <input value={editBranch} onChange={(e) => setEditBranch(e.target.value)} placeholder="Branch" className="w-full rounded-xl border border-[#E5E7F0] bg-[#F6F7FB] px-3.5 py-2.5 text-sm" />
            <textarea value={editBio} onChange={(e) => setEditBio(e.target.value)} rows={2} placeholder="Bio" className="w-full rounded-xl border border-[#E5E7F0] bg-[#F6F7FB] p-3 text-sm" />
            <button onClick={saveProfile} className="w-full py-3 rounded-xl bg-[#6C5CE7] text-white font-bold text-sm">
              Save Profile Changes
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
