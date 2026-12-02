import { useEffect, useState } from "react";
import {
  Award,
  BookOpen,
  CheckCircle2,
  Flag,
  Heart,
  Pencil,
  Plus,
  Shield,
  ThumbsUp,
  X,
} from "lucide-react";
import { apiRequest, type UserProfile } from "../api/client";
import { FlipCard3D, InlineDrawer, QRMatrixSvg } from "../components/MotionPrimitives";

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
  const [mySlots, setMySlots] = useState<any[]>([]);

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
      const [prof, fb, tt] = await Promise.all([
        apiRequest<any>(`/profile/${user.id}`),
        apiRequest<any>("/feedback"),
        apiRequest<any>("/timetables/match").catch(() => ({ mySlots: [] })),
      ]);
      setAchievements(prof.achievements || []);
      setPosts(prof.posts || []);
      setFeedback(fb.feedback || []);
      setMySlots(tt?.mySlots || []);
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
    <div className="space-y-5">
      {/* Identity Header + Inline Edit */}
      <div className="bento-card p-5 space-y-4">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div
              className="w-12 h-12 rounded-xl flex items-center justify-center text-white font-medium text-base shrink-0"
              style={{ backgroundColor: user.avatarColor }}
            >
              {initials}
            </div>
            <div className="min-w-0">
              <h1 className="font-display text-[28px] leading-tight text-ink truncate">
                {user.name}
              </h1>
              <p className="font-telemetry text-xs text-ink-2 mt-0.5 truncate">
                {user.regNo} · {user.branch} &apos;{String(user.gradYear).slice(-2)}
              </p>
              <p className="font-telemetry text-xs text-accent truncate">{user.eduEmail}</p>
            </div>
          </div>
          <button
            onClick={() => {
              if (!editOpen) {
                setEditName(user.name);
                setEditRegNo(user.regNo);
                setEditBranch(user.branch);
                setEditBio(user.bio);
              }
              setEditOpen((v) => !v);
            }}
            className="cmd-btn cmd-btn-ghost !min-h-9 !px-3 shrink-0"
            aria-label="Edit profile"
          >
            {editOpen ? (
              <X className="w-4 h-4 text-ink-2" strokeWidth={1.5} />
            ) : (
              <Pencil className="w-4 h-4 text-ink-2" strokeWidth={1.5} />
            )}
          </button>
        </div>

        <p className="text-xs text-ink leading-relaxed">{user.bio}</p>

        <div className="flex flex-wrap gap-2">
          <span className="tag-chip bg-success-soft text-success">
            {user.role.replace("_", " ")}
          </span>
          {user.clubs.map((c) => (
            <span key={c} className="tag-chip bg-accent-soft text-accent">
              {c}
            </span>
          ))}
        </div>

        <InlineDrawer open={editOpen}>
          <div className="inline-panel p-4 space-y-3">
            <p className="label-meta">Edit profile</p>
            <input
              value={editName}
              onChange={(e) => setEditName(e.target.value)}
              placeholder="Full name"
              className="cmd-input w-full"
            />
            <div className="grid grid-cols-2 gap-2">
              <input
                value={editRegNo}
                onChange={(e) => setEditRegNo(e.target.value)}
                placeholder="Registration number"
                className="cmd-input w-full"
              />
              <input
                value={editBranch}
                onChange={(e) => setEditBranch(e.target.value)}
                placeholder="Branch"
                className="cmd-input w-full"
              />
            </div>
            <textarea
              value={editBio}
              onChange={(e) => setEditBio(e.target.value)}
              rows={2}
              placeholder="Bio"
              className="cmd-input w-full"
            />
            <div className="flex gap-2">
              <button onClick={() => setEditOpen(false)} className="cmd-btn cmd-btn-ghost flex-1">
                Cancel
              </button>
              <button onClick={saveProfile} className="cmd-btn cmd-btn-accent flex-1">
                Save
              </button>
            </div>
          </div>
        </InlineDrawer>
      </div>

      {/* Sub-tabs */}
      <div
        className={`grid ${
          user.role === "moderator" ? "grid-cols-4" : "grid-cols-3"
        } bento-card p-1 gap-1`}
      >
        {(
          [
            ["wallet", "ID card"],
            ["portfolio", "Portfolio"],
            ["feedback", "Feedback"],
            ...(user.role === "moderator" ? ([["mod", "Review"]] as const) : []),
          ] as Array<["wallet" | "portfolio" | "feedback" | "mod", string]>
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

      {/* 1. STUDENT ID, STATS, COURSES & PRIVACY */}
      {sub === "wallet" && (
        <div className="space-y-4">
          <FlipCard3D
            heightClass="h-48"
            front={
              <div className="h-full bento-hero p-5 flex flex-col justify-between">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-telemetry text-[11px] text-hero-accent">
                    +-- STUDENT ID --+
                  </span>
                  <span className="font-telemetry text-xs text-hero-accent">Active</span>
                </div>
                <div>
                  <p className="font-display text-[24px] leading-tight text-hero-ink">
                    {user.name}{" "}
                    <span className="font-telemetry text-sm text-hero-muted">{user.regNo}</span>
                  </p>
                  <p className="font-telemetry text-xs text-hero-muted mt-1">
                    {user.branch} · Class of {user.gradYear}
                  </p>
                </div>
                <span className="self-start font-telemetry text-xs bg-accent text-accent-fg px-3 py-1.5 rounded-md">
                  ID-{user.regNo} · Tap for QR
                </span>
              </div>
            }
            back={
              <div className="h-full bg-hero rounded-[var(--radius-card)] border border-hero-border p-5 text-hero-ink flex items-center gap-4">
                <QRMatrixSvg token={`ID-${user.regNo}-${user.id}`} size={96} />
                <div className="space-y-1 min-w-0">
                  <p className="text-xs text-hero-accent">Campus gate pass</p>
                  <p className="font-telemetry text-xs break-all text-hero-ink">{user.eduEmail}</p>
                  <p className="text-xs text-hero-muted">Tap card to flip back</p>
                </div>
              </div>
            }
          />

          <div className="grid grid-cols-3 gap-3">
            <div className="bento-card p-4">
              <p className="label-meta">Courses</p>
              <p className="font-telemetry text-2xl font-medium text-ink mt-1">{mySlots.length}</p>
            </div>
            <div className="bento-card p-4">
              <p className="label-meta">Awards</p>
              <p className="font-telemetry text-2xl font-medium text-ink mt-1">
                {achievements.length}
              </p>
            </div>
            <div className="bento-card p-4">
              <p className="label-meta">Posts</p>
              <p className="font-telemetry text-2xl font-medium text-ink mt-1">{posts.length}</p>
            </div>
          </div>

          <div className="bento-card p-4 space-y-3">
            <h3 className="text-sm font-medium text-ink inline-flex items-center gap-2">
              <BookOpen className="w-4 h-4 text-ink-2" strokeWidth={1.5} /> Enrolled courses
            </h3>
            <div className="divide-y divide-border">
              {mySlots.map((slot: any) => (
                <div key={slot.slot} className="h-11 flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-xs font-medium text-ink truncate">{slot.course}</p>
                    <p className="font-telemetry text-xs text-ink-3">{slot.venue}</p>
                  </div>
                  <span className="font-telemetry text-xs text-accent shrink-0">{slot.slot}</span>
                </div>
              ))}
              {!mySlots.length && <p className="text-xs text-ink-2 py-2">No enrolled slots yet</p>}
            </div>
          </div>

          <div className="bento-card p-4 space-y-2">
            <h3 className="text-sm font-medium text-ink inline-flex items-center gap-2">
              <Shield className="w-4 h-4 text-ink-2" strokeWidth={1.5} /> Privacy
            </h3>
            {(
              [
                ["showTimetable", "Share FFCS timetable with friends"],
                ["allowDmRequests", "Allow direct message requests"],
                ["showProfileFeed", "Show Campus Life feed publicly"],
              ] as const
            ).map(([k, label]) => (
              <div
                key={k}
                className="h-11 flex items-center justify-between border-b border-border last:border-0"
              >
                <span className="text-xs text-ink">{label}</span>
                <button
                  onClick={() => togglePrivacy(k)}
                  className={`tag-chip font-telemetry ${
                    user.privacySettings[k]
                      ? "bg-success-soft text-success"
                      : "bg-surface-2 text-ink-3 border border-border"
                  }`}
                >
                  {user.privacySettings[k] ? "Enabled" : "Hidden"}
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 2. PORTFOLIO */}
      {sub === "portfolio" && (
        <div className="space-y-4">
          <div className="bento-card p-4 space-y-3">
            <h3 className="text-sm font-medium text-ink inline-flex items-center gap-2">
              <Award className="w-4 h-4 text-ink-2" strokeWidth={1.5} /> Achievements
            </h3>
            {achievements.map((a) => (
              <div
                key={a.id}
                className="flex items-center gap-3 bg-surface-2 border border-border p-3 rounded-xl"
              >
                <span className="tag-chip bg-accent-soft text-accent font-telemetry">{a.type}</span>
                <div>
                  <p className="text-xs font-medium text-ink">{a.title}</p>
                  <p className="font-telemetry text-xs text-ink-3">{a.date}</p>
                </div>
              </div>
            ))}
            <div className="flex gap-2">
              {(["hackathon", "internship", "cert"] as const).map((t) => (
                <button
                  key={t}
                  onClick={() => setNewAchType(t)}
                  className={`tag-chip border ${
                    newAchType === t
                      ? "bg-ink text-canvas border-ink"
                      : "bg-surface-2 text-ink-2 border-border"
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
                placeholder="Achievement title"
                className="cmd-input flex-1"
              />
              <button
                onClick={addAchievement}
                disabled={!newAchTitle.trim()}
                className="cmd-btn cmd-btn-accent"
                aria-label="Add achievement"
              >
                <Plus className="w-4 h-4" strokeWidth={1.5} />
              </button>
            </div>
          </div>

          <div className="bento-card p-4 space-y-3">
            <h3 className="text-sm font-medium text-ink">Campus feed</h3>
            <div className="flex gap-2">
              <input
                value={newPostCap}
                onChange={(e) => setNewPostCap(e.target.value)}
                placeholder="Share a project update"
                className="cmd-input flex-1"
              />
              <button
                onClick={addCampusPost}
                disabled={!newPostCap.trim()}
                className="cmd-btn cmd-btn-accent"
                aria-label="Add post"
              >
                <Plus className="w-4 h-4" strokeWidth={1.5} />
              </button>
            </div>
            {posts.map((p) => {
              const liked = (p.likedBy || []).includes(user.id);
              return (
                <div
                  key={p.id}
                  className="bg-surface-2 border border-border p-3 rounded-xl space-y-2"
                >
                  <span className="text-xs text-accent">{p.tag}</span>
                  <p className="text-xs text-ink">{p.caption}</p>
                  <button
                    onClick={() => toggleLike(p.id)}
                    className="inline-flex items-center gap-1.5 font-telemetry text-xs text-ink-2 hover:text-danger transition-colors"
                  >
                    <Heart
                      className={`w-4 h-4 ${liked ? "text-danger fill-danger" : ""}`}
                      strokeWidth={1.5}
                    />
                    <span>{p.likes_count}</span>
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* 3. FEEDBACK */}
      {sub === "feedback" && (
        <div className="space-y-4">
          <div className="bento-card p-4 space-y-3">
            <h3 className="text-sm font-medium text-ink">Suggest an improvement</h3>
            <div className="flex flex-wrap gap-2">
              {(["Feature Request", "Bug Report", "Campus Service"] as const).map((c) => (
                <button
                  key={c}
                  onClick={() => setFbCat(c)}
                  className={`tag-chip border ${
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
              placeholder="Summary"
              className="cmd-input w-full"
            />
            <textarea
              value={fbDesc}
              onChange={(e) => setFbDesc(e.target.value)}
              rows={2}
              placeholder="Details"
              className="cmd-input w-full"
            />
            <button
              onClick={submitFeedback}
              disabled={!fbTitle.trim() || !fbDesc.trim()}
              className="cmd-btn cmd-btn-accent w-full"
            >
              Submit feedback
            </button>
          </div>

          <div className="space-y-3">
            {feedback.map((f) => (
              <div key={f.id} className="bento-card p-4 flex items-center gap-4">
                <button
                  onClick={() => upvoteFeedback(f.id)}
                  className={`w-12 py-2 rounded-lg flex flex-col items-center gap-1 transition-colors shrink-0 ${
                    f.hasUpvoted
                      ? "bg-accent text-accent-fg"
                      : "bg-accent-soft text-accent hover:bg-accent hover:text-accent-fg"
                  }`}
                >
                  <ThumbsUp className="w-4 h-4" strokeWidth={1.5} />
                  <span className="font-telemetry text-xs">{f.upvotes}</span>
                </button>
                <div className="flex-1 min-w-0">
                  <p className="text-xs text-accent">
                    {f.category} · {f.status.replace("_", " ")}
                  </p>
                  <p className="font-medium text-sm text-ink mt-0.5">{f.title}</p>
                  <p className="text-xs text-ink-2">{f.description}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 4. MODERATION */}
      {sub === "mod" && user.role === "moderator" && modQueue && (
        <div className="space-y-4">
          <div className="bento-card p-4 space-y-3">
            <h3 className="text-sm font-medium text-ink inline-flex items-center gap-2">
              <Flag className="w-4 h-4 text-danger" strokeWidth={1.5} /> Safety reports (
              {modQueue.reports.length})
            </h3>
            {modQueue.reports.map((r: any) => (
              <div
                key={r.id}
                className="bg-surface-2 border border-border p-3 rounded-xl space-y-2"
              >
                <p className="text-xs text-accent">
                  {r.target_type} · {r.reason} · {r.status}
                </p>
                <p className="text-xs font-medium text-ink">{r.targetPreview}</p>
                <p className="text-xs text-ink-2">Reported by {r.reporter_name}</p>
                {r.status === "open" && (
                  <div className="flex flex-wrap gap-2">
                    <button
                      onClick={() => modAction(r.id, "dismiss")}
                      className="cmd-btn cmd-btn-ghost !min-h-8 !py-1 !px-3 !text-xs"
                    >
                      Dismiss
                    </button>
                    <button
                      onClick={() => modAction(r.id, "hide_content")}
                      className="px-3 py-1 rounded-lg text-xs font-medium bg-warning-soft text-warning border border-warning/30"
                    >
                      Hide
                    </button>
                    <button
                      onClick={() => modAction(r.id, "warn_user")}
                      className="cmd-btn cmd-btn-accent !min-h-8 !py-1 !px-3 !text-xs"
                    >
                      Warn
                    </button>
                    <button
                      onClick={() => modAction(r.id, "ban_user")}
                      className="cmd-btn cmd-btn-danger !min-h-8 !py-1 !px-3 !text-xs"
                    >
                      Ban .edu
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>

          <div className="bento-card p-4 space-y-2">
            <h3 className="text-sm font-medium text-ink inline-flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-success" strokeWidth={1.5} /> Club verification
            </h3>
            {modQueue.clubs.map((c: any) => (
              <div
                key={c.id}
                className="h-12 flex items-center justify-between border-b border-border last:border-0"
              >
                <div>
                  <p className="text-xs font-medium text-ink">{c.name}</p>
                  <p className="text-xs text-ink-2">
                    {c.category} · {c.verified_status}
                  </p>
                </div>
                {c.verified_status === "pending" && (
                  <button
                    onClick={() => verifyClub(c.id, "verified")}
                    className="cmd-btn cmd-btn-accent !min-h-8 !py-1 !px-3 !text-xs"
                  >
                    Verify
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
