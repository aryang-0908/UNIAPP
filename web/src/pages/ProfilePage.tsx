import { useEffect, useState } from "react";
import {
  Award,
  CheckCircle2,
  Heart,
  Pencil,
  Plus,
  Shield,
  ShieldAlert,
  Sparkles,
  ThumbsUp,
  X,
} from "lucide-react";
import { apiRequest, type UserProfile } from "../api/client";
import { AnimatedEntrance, FlipCard3D, QRMatrixSvg, TextStagger } from "../components/MotionPrimitives";

export function ProfilePage({
  user,
  onUserUpdated,
}: {
  user: UserProfile;
  onUserUpdated: (u: UserProfile) => void;
}) {
  const [sub, setSub] = useState<"wallet" | "portfolio" | "feedback" | "mod">("wallet");
  const [achievements, setAchievements] = useState<any[]>([]);
  const [posts, setPosts] = useState<any[]>([]);
  const [feedback, setFeedback] = useState<any[]>([]);
  const [modQueue, setModQueue] = useState<any>(null);
  const [newAchTitle, setNewAchTitle] = useState("");
  const [newAchType, setNewAchType] = useState<"hackathon" | "internship" | "cert">("hackathon");
  const [newPostCap, setNewPostCap] = useState("");
  const [fbTitle, setFbTitle] = useState("");
  const [fbDesc, setFbDesc] = useState("");
  const [fbCat, setFbCat] = useState<"Feature Request" | "Bug Report" | "Campus Service">(
    "Feature Request"
  );
  const [editOpen, setEditOpen] = useState(false);
  const [editName, setEditName] = useState(user.name);
  const [editRegNo, setEditRegNo] = useState(user.regNo);
  const [editBranch, setEditBranch] = useState(user.branch);
  const [editBio, setEditBio] = useState(user.bio);

  const loadAll = async () => {
    try {
      const [prof, fb] = await Promise.all([
        apiRequest<any>(`/profile/${user.id}`),
        apiRequest<any>("/feedback"),
      ]);
      setAchievements(prof.achievements || []);
      setPosts(prof.posts || []);
      setFeedback(fb.feedback || []);
      if (user.role === "moderator") {
        setModQueue(await apiRequest<any>("/moderation/queue"));
      }
    } catch {
      /* ignore */
    }
  };
  useEffect(() => {
    loadAll();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user.id]);

  const togglePrivacy = async (key: keyof UserProfile["privacySettings"]) => {
    const next = { ...user.privacySettings, [key]: !user.privacySettings[key] };
    const res = await apiRequest<{ user: UserProfile }>("/profile/privacy", {
      method: "PATCH",
      body: next,
    });
    onUserUpdated(res.user);
  };
  const saveProfile = async () => {
    const res = await apiRequest<{ user: UserProfile }>("/profile", {
      method: "PATCH",
      body: { name: editName, regNo: editRegNo, branch: editBranch, bio: editBio },
    });
    onUserUpdated(res.user);
    setEditOpen(false);
  };
  const addAchievement = async () => {
    if (!newAchTitle.trim()) return;
    await apiRequest("/achievements", {
      method: "POST",
      body: { title: newAchTitle.trim(), type: newAchType, date: "Apr 2026" },
    });
    setNewAchTitle("");
    await loadAll();
  };
  const addCampusPost = async () => {
    if (!newPostCap.trim()) return;
    await apiRequest("/campus-posts", {
      method: "POST",
      body: { caption: newPostCap.trim(), tag: "Campus Life" },
    });
    setNewPostCap("");
    await loadAll();
  };
  const toggleLike = async (postId: number) => {
    await apiRequest(`/campus-posts/${postId}/like`, { method: "POST" });
    await loadAll();
  };
  const submitFeedback = async () => {
    if (!fbTitle.trim() || !fbDesc.trim()) return;
    await apiRequest("/feedback", {
      method: "POST",
      body: { category: fbCat, title: fbTitle.trim(), description: fbDesc.trim() },
    });
    setFbTitle("");
    setFbDesc("");
    await loadAll();
  };
  const upvoteFeedback = async (id: number) => {
    await apiRequest(`/feedback/${id}/upvote`, { method: "POST" });
    await loadAll();
  };
  const modAction = async (reportId: number, action: string) => {
    await apiRequest(`/moderation/reports/${reportId}/action`, {
      method: "POST",
      body: { action },
    });
    await loadAll();
  };
  const verifyClub = async (clubId: number, status: "verified" | "rejected") => {
    await apiRequest(`/moderation/clubs/${clubId}/verify`, {
      method: "POST",
      body: { status },
    });
    await loadAll();
  };

  const initials = user.name
    .split(" ")
    .map((p) => p[0])
    .join("")
    .slice(0, 2);

  return (
    <div className="space-y-6">
      <div className="bento-card p-6 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex items-center gap-4">
            <div
              className="w-14 h-14 rounded-xl flex items-center justify-center text-white font-bold text-lg shrink-0"
              style={{ backgroundColor: user.avatarColor }}
            >
              {initials}
            </div>
            <div>
              <p className="label-caps mb-1">MOD-05 • IDENTITY TELEMETRY</p>
              <h1 className="font-display text-[30px] leading-tight tracking-[-0.02em] text-ink">
                <TextStagger text={user.name} staggerSec={0.06} durationSec={0.45} />
              </h1>
              <p className="font-telemetry text-xs text-ink-2 mt-1">
                {user.regNo} • {user.branch} &apos;{String(user.gradYear).slice(-2)} •{" "}
                <span className="text-accent font-semibold">{user.eduEmail}</span>
              </p>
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
            className="cmd-btn cmd-btn-ghost"
          >
            <Pencil className="w-3.5 h-3.5 text-accent" /> Edit profile
          </button>
        </div>
        <p className="text-sm text-ink leading-relaxed">{user.bio}</p>
        <div className="flex flex-wrap gap-1.5 pt-1">
          <span className="slot-badge bg-success-soft text-success">
            <span className="w-1.5 h-1.5 rounded-full bg-success" />
            {user.role.replace("_", " ").toUpperCase()}
          </span>
          {user.clubs.map((c) => (
            <span key={c} className="slot-badge bg-accent-soft text-accent">
              {c}
            </span>
          ))}
        </div>
      </div>

      <div className="inline-flex bento-card p-1 gap-1 flex-wrap">
        {(
          [
            ["wallet", "3D Wallet"],
            ["portfolio", "Portfolio"],
            ["feedback", "Feedback"],
            ...(user.role === "moderator" ? ([["mod", "Mod Queue"]] as const) : []),
          ] as Array<["wallet" | "portfolio" | "feedback" | "mod", string]>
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

      {sub === "wallet" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-6 space-y-4">
            <p className="label-caps">INTERACTIVE 3D CAMPUS WALLET</p>
            <FlipCard3D
              heightClass="h-52"
              front={
                <div className="h-full bento-hero p-5 flex flex-col justify-between">
                  <div className="flex items-center justify-between">
                    <span className="label-caps !text-accent">VERIFIED .EDU STUDENT PASS</span>
                    <span className="slot-badge bg-surface-2/20 text-canvas border border-border font-telemetry">
                      ACTIVE • SEM II
                    </span>
                  </div>
                  <div>
                    <p className="font-display text-[22px] leading-tight text-canvas">
                      {user.name}{" "}
                      <span className="font-telemetry text-sm text-ink-3">{user.regNo}</span>
                    </p>
                    <p className="font-telemetry text-xs text-ink-3 mt-1">
                      {user.branch} • Class of {user.gradYear}
                    </p>
                  </div>
                  <span className="self-start font-telemetry text-xs font-bold bg-accent text-accent-fg px-3 py-1 rounded-md">
                    ID-{user.regNo} • CLICK TO FLIP
                  </span>
                </div>
              }
              back={
                <div className="h-full bg-accent rounded-[var(--radius-card)] border border-accent p-5 text-accent-fg flex items-center gap-5">
                  <QRMatrixSvg token={`ID-${user.regNo}-${user.id}`} size={112} />
                  <div className="space-y-1 min-w-0">
                    <p className="label-caps !text-accent-fg/80">SCAN AT CAMPUS GATES</p>
                    <p className="font-telemetry text-sm font-bold break-all">{user.eduEmail}</p>
                    <p className="text-xs opacity-80">
                      Valid for Gym, Library & Club Event Check-Ins
                    </p>
                  </div>
                </div>
              }
            />

            <div className="bento-card p-5 space-y-2.5">
              <h3 className="font-semibold text-sm text-ink inline-flex items-center gap-2">
                <Shield className="w-4 h-4 text-accent" /> Privacy controls
              </h3>
              {(
                [
                  ["showTimetable", "Share FFCS timetable with friends"],
                  ["allowDmRequests", "Allow 1:1 DM requests"],
                  ["showProfileFeed", "Show Campus Life feed on profile"],
                ] as const
              ).map(([k, label]) => (
                <div
                  key={k}
                  className="flex items-center justify-between py-2.5 border-b border-border last:border-0"
                >
                  <span className="text-xs font-medium text-ink">{label}</span>
                  <button
                    onClick={() => togglePrivacy(k)}
                    className={`slot-badge font-telemetry ${
                      user.privacySettings[k]
                        ? "bg-success-soft text-success"
                        : "bg-surface-2 text-ink-3 border border-border"
                    }`}
                  >
                    {user.privacySettings[k] ? "ON" : "OFF"}
                  </button>
                </div>
              ))}
            </div>
          </div>

          <div className="lg:col-span-6 space-y-3">
            <p className="label-caps">LIVE MODULE DEPTH DECK</p>
            {[
              {
                tag: "FFCS TIMETABLE MATCH",
                pill: "bg-success-soft text-success",
                text: "3 Friends Free • Tue 2:00–4:00 PM",
                ry: -1.5,
              },
              {
                tag: "LOST & FOUND SHIELD",
                pill: "bg-warning-soft text-warning",
                text: "Anti-fraud hidden verification active",
                ry: -1,
              },
              {
                tag: "ACCOUNTABLE CONFESSIONS",
                pill: "bg-danger-soft text-danger",
                text: "Zero public ID • Auto-shield at 3 reports",
                ry: -0.5,
              },
            ].map((item, idx) => (
              <AnimatedEntrance key={item.tag} delay={idx * 0.07}>
                <div
                  className="perspective-900"
                  style={{
                    transform: `perspective(900px) rotateX(3deg) rotateY(${item.ry}deg)`,
                  }}
                >
                  <div className="bento-card bento-card-interactive p-4 space-y-1.5">
                    <span className={`slot-badge ${item.pill}`}>{item.tag}</span>
                    <p className="font-semibold text-sm text-ink">{item.text}</p>
                  </div>
                </div>
              </AnimatedEntrance>
            ))}
          </div>
        </div>
      )}

      {sub === "portfolio" && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          <div className="bento-card p-5 space-y-3">
            <h3 className="font-semibold text-sm text-ink inline-flex items-center gap-2">
              <Award className="w-4 h-4 text-accent" /> Achievements & portfolio
            </h3>
            {achievements.map((a) => (
              <div
                key={a.id}
                className="flex items-center gap-3 bg-surface-2 border border-border p-3 rounded-lg"
              >
                <span className="slot-badge bg-accent-soft text-accent font-telemetry">
                  {a.type.toUpperCase()}
                </span>
                <div>
                  <p className="text-xs font-bold text-ink">{a.title}</p>
                  <p className="font-telemetry text-[11px] text-ink-3">{a.date}</p>
                </div>
              </div>
            ))}
            {!achievements.length && (
              <p className="font-telemetry text-[11px] text-ink-3">No achievements yet.</p>
            )}
            <div className="flex gap-1.5 pt-1">
              {(["hackathon", "internship", "cert"] as const).map((t) => (
                <button
                  key={t}
                  onClick={() => setNewAchType(t)}
                  className={`slot-badge border ${
                    newAchType === t
                      ? "bg-ink text-canvas border-ink"
                      : "bg-surface-2 text-ink-2 border-border"
                  }`}
                >
                  {t.toUpperCase()}
                </button>
              ))}
            </div>
            <div className="flex gap-2">
              <input
                value={newAchTitle}
                onChange={(e) => setNewAchTitle(e.target.value)}
                placeholder="Add achievement..."
                className="cmd-input flex-1"
              />
              <button
                onClick={addAchievement}
                disabled={!newAchTitle.trim()}
                className="cmd-btn cmd-btn-accent"
                aria-label="Add achievement"
              >
                <Plus className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div className="bento-card p-5 space-y-3">
            <h3 className="font-semibold text-sm text-ink inline-flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-accent" /> Campus life feed
            </h3>
            <div className="flex gap-2">
              <input
                value={newPostCap}
                onChange={(e) => setNewPostCap(e.target.value)}
                placeholder="Share a project demo or fest moment..."
                className="cmd-input flex-1"
              />
              <button
                onClick={addCampusPost}
                disabled={!newPostCap.trim()}
                className="cmd-btn cmd-btn-accent"
                aria-label="Add post"
              >
                <Plus className="w-4 h-4" />
              </button>
            </div>
            {posts.map((p) => {
              const liked = (p.likedBy || []).includes(user.id);
              return (
                <div
                  key={p.id}
                  className="bg-surface-2 border border-border p-3.5 rounded-lg space-y-1.5"
                >
                  <span className="label-caps !text-accent">{p.tag}</span>
                  <p className="text-xs font-medium text-ink">{p.caption}</p>
                  <button
                    onClick={() => toggleLike(p.id)}
                    className="inline-flex items-center gap-1 font-telemetry text-xs text-ink-2 hover:text-danger transition"
                  >
                    <Heart className={`w-3.5 h-3.5 ${liked ? "text-danger fill-danger" : ""}`} />{" "}
                    {p.likes_count} likes
                  </button>
                </div>
              );
            })}
            {!posts.length && (
              <p className="font-telemetry text-[11px] text-ink-3">No posts yet.</p>
            )}
          </div>
        </div>
      )}

      {sub === "feedback" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-5 bento-card p-5 space-y-3 h-fit">
            <h3 className="font-semibold text-sm text-ink">Submit feedback / feature request</h3>
            <div className="flex flex-wrap gap-1.5">
              {(["Feature Request", "Bug Report", "Campus Service"] as const).map((c) => (
                <button
                  key={c}
                  onClick={() => setFbCat(c)}
                  className={`slot-badge border ${
                    fbCat === c
                      ? "bg-ink text-canvas border-ink"
                      : "bg-surface-2 text-ink-2 border-border"
                  }`}
                >
                  {c}
                </button>
              ))}
            </div>
            <input
              value={fbTitle}
              onChange={(e) => setFbTitle(e.target.value)}
              placeholder="Short title..."
              className="cmd-input w-full"
            />
            <textarea
              value={fbDesc}
              onChange={(e) => setFbDesc(e.target.value)}
              rows={3}
              placeholder="Describe what would help students..."
              className="cmd-input w-full"
            />
            <button
              onClick={submitFeedback}
              disabled={!fbTitle.trim() || !fbDesc.trim()}
              className="cmd-btn cmd-btn-accent w-full"
            >
              Post to public roadmap
            </button>
          </div>
          <div className="lg:col-span-7 space-y-3">
            {feedback.map((f) => (
              <div key={f.id} className="bento-card p-4 flex items-center gap-4">
                <button
                  onClick={() => upvoteFeedback(f.id)}
                  className={`w-14 py-2 rounded-lg flex flex-col items-center gap-1 transition ${
                    f.hasUpvoted
                      ? "bg-accent text-accent-fg"
                      : "bg-accent-soft text-accent hover:bg-accent hover:text-accent-fg"
                  }`}
                >
                  <ThumbsUp className="w-4 h-4" />
                  <span className="font-telemetry text-xs font-bold">{f.upvotes}</span>
                </button>
                <div className="flex-1 min-w-0">
                  <p className="label-caps !text-accent">
                    {f.category.toUpperCase()} • {f.status.replace("_", " ").toUpperCase()}
                  </p>
                  <p className="font-semibold text-sm text-ink mt-0.5">{f.title}</p>
                  <p className="text-xs text-ink-2">{f.description}</p>
                </div>
              </div>
            ))}
            {!feedback.length && (
              <div className="bento-card p-10 text-center">
                <p className="font-telemetry text-xs text-ink-3">No feedback yet. Be the first.</p>
              </div>
            )}
          </div>
        </div>
      )}

      {sub === "mod" && user.role === "moderator" && modQueue && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          <div className="bento-card p-5 space-y-3">
            <h3 className="font-semibold text-sm text-ink inline-flex items-center gap-2">
              <ShieldAlert className="w-4 h-4 text-danger" /> Safety reports queue (
              {modQueue.reports.length})
            </h3>
            {modQueue.reports.map((r: any) => (
              <div
                key={r.id}
                className="bg-surface-2 border border-border p-3.5 rounded-lg space-y-1.5"
              >
                <p className="label-caps !text-accent">
                  {r.target_type.toUpperCase()} • {r.reason} • {r.status.toUpperCase()}
                </p>
                <p className="text-xs font-bold text-ink">{r.targetPreview}</p>
                <p className="font-telemetry text-[11px] text-ink-2">Reported by {r.reporter_name}</p>
                {r.status === "open" && (
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {[
                      ["dismiss", "Dismiss", "bg-ink-3"],
                      ["hide_content", "Hide content", "bg-warning"],
                      ["warn_user", "Warn", "bg-accent"],
                      ["mute_user", "Mute 24h", "bg-danger"],
                      ["ban_user", "Ban .edu", "bg-danger"],
                    ].map(([act, lbl, cls]) => (
                      <button
                        key={act}
                        onClick={() => modAction(r.id, act)}
                        className={`px-2.5 py-1 rounded-md text-[11px] font-bold text-white ${cls} hover:opacity-90 transition`}
                      >
                        {lbl}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            ))}
            {!modQueue.reports.length && (
              <p className="font-telemetry text-[11px] text-ink-3">No open reports.</p>
            )}
          </div>

          <div className="bento-card p-5 space-y-3 h-fit">
            <h3 className="font-semibold text-sm text-ink inline-flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-success" /> Club verification requests
            </h3>
            {modQueue.clubs.map((c: any) => (
              <div
                key={c.id}
                className="flex items-center justify-between py-2 border-b border-border last:border-0"
              >
                <div>
                  <p className="text-xs font-bold text-ink">{c.name}</p>
                  <p className="font-telemetry text-[11px] text-ink-2">
                    {c.category} • {c.verified_status.toUpperCase()}
                  </p>
                </div>
                {c.verified_status === "pending" && (
                  <button
                    onClick={() => verifyClub(c.id, "verified")}
                    className="cmd-btn cmd-btn-accent !py-1.5 !px-3 !text-[11px]"
                  >
                    Verify
                  </button>
                )}
              </div>
            ))}
            {!modQueue.clubs.length && (
              <p className="font-telemetry text-[11px] text-ink-3">No pending verifications.</p>
            )}
          </div>
        </div>
      )}

      {editOpen && (
        <div
          className="fixed inset-0 z-50 bg-ink/60 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setEditOpen(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md bento-modal p-6 space-y-4"
          >
            <div className="flex justify-between items-center">
              <h3 className="font-display text-[22px] leading-tight text-ink">Edit profile</h3>
              <button
                onClick={() => setEditOpen(false)}
                className="cmd-btn cmd-btn-ghost !p-1.5"
                aria-label="Close"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <input
              value={editName}
              onChange={(e) => setEditName(e.target.value)}
              placeholder="Full name"
              className="cmd-input w-full"
            />
            <input
              value={editRegNo}
              onChange={(e) => setEditRegNo(e.target.value)}
              placeholder="Reg no"
              className="cmd-input w-full"
            />
            <input
              value={editBranch}
              onChange={(e) => setEditBranch(e.target.value)}
              placeholder="Branch"
              className="cmd-input w-full"
            />
            <textarea
              value={editBio}
              onChange={(e) => setEditBio(e.target.value)}
              rows={2}
              placeholder="Bio"
              className="cmd-input w-full"
            />
            <button onClick={saveProfile} className="cmd-btn cmd-btn-accent w-full !py-3">
              Save profile changes
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
