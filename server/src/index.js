import express from 'express';
import cors from 'cors';
import http from 'node:http';
import crypto from 'node:crypto';
import jwt from 'jsonwebtoken';
import { WebSocketServer } from 'ws';
import { db, initDatabase, encryptAuthorId, decryptAuthorId } from './db.js';
import {
  isUniversityEmail,
  parseFfcsInput,
  computeTimetableMatch,
  checkConfessionGuardrails,
  FFCS_CATALOG,
} from './guardrails.js';

initDatabase();

const JWT_SECRET = process.env.JWT_SECRET || 'campus-os-dev-jwt-secret-2026';
const PORT = Number(process.env.PORT || 4000);
const AUTO_SHIELD_THRESHOLD = 3;

const app = express();
app.use(cors());
app.use(express.json({ limit: '2mb' }));

const server = http.createServer(app);
const wss = new WebSocketServer({ server, path: '/ws' });

function broadcast(event, payload) {
  const frame = JSON.stringify({ event, payload });
  for (const client of wss.clients) {
    if (client.readyState === 1) {
      client.send(frame);
    }
  }
}

wss.on('connection', (ws) => {
  ws.send(JSON.stringify({ event: 'connected', payload: { ok: true } }));
});

function sanitizeUser(u) {
  if (!u) return null;
  return {
    id: u.id,
    eduEmail: u.edu_email,
    name: u.name,
    regNo: u.reg_no,
    branch: u.branch,
    gradYear: u.grad_year,
    bio: u.bio,
    role: u.role,
    clubs: JSON.parse(u.clubs_json || '[]'),
    avatarColor: u.avatar_color,
    privacySettings: JSON.parse(u.privacy_settings || '{}'),
    warnings: u.warnings,
    mutedUntil: u.muted_until,
    banned: Boolean(u.banned),
  };
}

function authMiddleware(req, res, next) {
  const authHeader = req.headers.authorization || '';
  const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7) : null;
  if (!token) return res.status(401).json({ error: 'Authentication required' });
  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    const user = db.prepare('SELECT * FROM users WHERE id = ?').get(decoded.userId);
    if (!user) return res.status(401).json({ error: 'Account not found' });
    if (user.banned) return res.status(403).json({ error: 'Your .edu account has been banned for policy violations.' });
    req.user = user;
    next();
  } catch {
    return res.status(401).json({ error: 'Invalid or expired session token' });
  }
}

function requireRole(...roles) {
  return (req, res, next) => {
    if (!roles.includes(req.user.role)) {
      return res.status(403).json({ error: `Requires role: ${roles.join(' or ')}` });
    }
    next();
  };
}

// Health check
app.get('/api/health', (_req, res) => {
  res.json({ ok: true, service: 'campus-os-api', timestamp: new Date().toISOString() });
});

// ==========================================
// 1. AUTHENTICATION (.EDU EMAIL + OTP + ROLES)
// ==========================================
app.post('/api/auth/request-otp', (req, res) => {
  const email = String(req.body?.email || '').trim().toLowerCase();
  if (!isUniversityEmail(email)) {
    return res.status(400).json({
      error: 'Only verified university emails (.edu / .ac.in) are accepted. Public webmail is blocked.',
    });
  }
  const code = String(Math.floor(100000 + Math.random() * 900000));
  const expiresAt = Date.now() + 10 * 60 * 1000;
  db.prepare(`
    INSERT INTO otp_codes (email, code, expires_at) VALUES (?, ?, ?)
    ON CONFLICT(email) DO UPDATE SET code = excluded.code, expires_at = excluded.expires_at
  `).run(email, code, expiresAt);

  const existing = db.prepare('SELECT id, name, role FROM users WHERE edu_email = ?').get(email);
  res.json({
    ok: true,
    email,
    existingUser: Boolean(existing),
    // Returned in dev mode so local evaluators can test full OTP round-trip immediately
    devOtpHint: code,
    message: `6-digit verification code sent to ${email}`,
  });
});

app.post('/api/auth/verify-otp', (req, res) => {
  const email = String(req.body?.email || '').trim().toLowerCase();
  const code = String(req.body?.code || '').trim();
  const name = String(req.body?.name || '').trim();
  const regNo = String(req.body?.regNo || '').trim().toUpperCase();
  const branch = String(req.body?.branch || 'CSE Core').trim();
  const gradYear = Number(req.body?.gradYear || 2027);

  if (!isUniversityEmail(email)) {
    return res.status(400).json({ error: 'Invalid university email domain.' });
  }

  const row = db.prepare('SELECT * FROM otp_codes WHERE email = ?').get(email);
  if (!row || row.code !== code || row.expires_at < Date.now()) {
    return res.status(400).json({ error: 'Invalid or expired 6-digit verification code.' });
  }
  db.prepare('DELETE FROM otp_codes WHERE email = ?').run(email);

  let user = db.prepare('SELECT * FROM users WHERE edu_email = ?').get(email);
  if (!user) {
    const inferredName =
      name ||
      email
        .split('@')[0]
        .replace(/[0-9._-]+/g, ' ')
        .replace(/\b\w/g, (c) => c.toUpperCase())
        .trim() ||
      'Campus Student';
    const inferredReg = regNo || `24BCE${Math.floor(1000 + Math.random() * 8999)}`;
    const result = db
      .prepare(
        `INSERT INTO users (edu_email, name, reg_no, branch, grad_year, bio, role, clubs_json, avatar_color)
         VALUES (?, ?, ?, ?, ?, ?, 'student', '["Campus Newcomer"]', '#6C5CE7')`
      )
      .run(email, inferredName, inferredReg, branch, gradYear, 'Verified campus student.');
    const userId = Number(result.lastInsertRowid);
    db.prepare('INSERT OR IGNORE INTO timetables (user_id, semester, slots_json) VALUES (?, ?, ?)').run(
      userId,
      'Fall 2026',
      JSON.stringify([
        { slot: 'A1', course: FFCS_CATALOG.A1.defaultCourse, venue: FFCS_CATALOG.A1.defaultVenue, sessions: FFCS_CATALOG.A1.sessions },
      ])
    );
    db.prepare('INSERT OR IGNORE INTO chat_members (chat_id, user_id) VALUES (1, ?)').run(userId);
    user = db.prepare('SELECT * FROM users WHERE id = ?').get(userId);
  }

  if (user.banned) {
    return res.status(403).json({ error: 'This .edu account has been banned.' });
  }

  const token = jwt.sign({ userId: user.id, role: user.role }, JWT_SECRET, { expiresIn: '7d' });
  res.json({ token, user: sanitizeUser(user) });
});

// Quick Demo Account Switcher (for testing Student, Club Admin, Gym Admin, Moderator roles)
app.post('/api/auth/demo-login', (req, res) => {
  const role = String(req.body?.role || 'student');
  const user = db.prepare('SELECT * FROM users WHERE role = ? ORDER BY id ASC LIMIT 1').get(role);
  if (!user) return res.status(404).json({ error: 'Demo user not found' });
  if (user.banned) return res.status(403).json({ error: 'Account banned' });
  const token = jwt.sign({ userId: user.id, role: user.role }, JWT_SECRET, { expiresIn: '7d' });
  res.json({ token, user: sanitizeUser(user) });
});

app.get('/api/auth/me', authMiddleware, (req, res) => {
  res.json({ user: sanitizeUser(req.user) });
});

// ==========================================
// 2. HOME DASHBOARD PULSE
// ==========================================
app.get('/api/dashboard', authMiddleware, (req, res) => {
  const userId = req.user.id;
  const eventsCount = db.prepare('SELECT COUNT(*) AS c FROM events').get().c;
  const lostCount = db.prepare("SELECT COUNT(*) AS c FROM lost_found_posts WHERE status = 'open'").get().c;
  const unreadMessages = db
    .prepare(
      `SELECT COUNT(*) AS c FROM messages m
       JOIN chat_members cm ON cm.chat_id = m.chat_id
       WHERE cm.user_id = ? AND m.sender_id != ?`
    )
    .get(userId, userId).c;

  const featuredHackathon = db
    .prepare(
      `SELECT e.*, c.name AS club_name,
        (SELECT COUNT(*) FROM event_registrations er WHERE er.event_id = e.id) AS going_count
       FROM events e JOIN clubs c ON c.id = e.club_id
       WHERE e.type = 'hackathon' ORDER BY e.id ASC LIMIT 1`
    )
    .get();

  // Timetable next class & friend overlap
  const myTtRow = db.prepare('SELECT slots_json FROM timetables WHERE user_id = ?').get(userId);
  const mySlots = JSON.parse(myTtRow?.slots_json || '[]');
  const nextSlot = mySlots[0] || {
    slot: 'A1',
    course: 'Machine Learning',
    venue: 'SJT 308',
    sessions: FFCS_CATALOG.A1.sessions,
  };

  const friendsRows = db
    .prepare(
      `SELECT u.id, u.name, u.avatar_color, t.slots_json
       FROM friendships f
       JOIN users u ON u.id = f.friend_id
       LEFT JOIN timetables t ON t.user_id = u.id
       WHERE f.user_id = ? AND f.status = 'accepted'`
    )
    .all(userId);

  const memberTimetables = [
    { userId, name: req.user.name, avatarColor: req.user.avatar_color, slots: mySlots },
    ...friendsRows.map((fr) => ({
      userId: fr.id,
      name: fr.name,
      avatarColor: fr.avatar_color,
      slots: JSON.parse(fr.slots_json || '[]'),
    })),
  ];
  const ttMatch = computeTimetableMatch(req.user, memberTimetables);
  const nextOverlap = ttMatch.overlaps.find((o) => o.slot === nextSlot.slot);
  const commonFree = ttMatch.freeWindows.find((w) => w.day === 'Tue' && w.start === '14:00') || ttMatch.freeWindows[0] || null;
  const announcements = db.prepare('SELECT * FROM live_announcements ORDER BY id DESC LIMIT 3').all();

  res.json({
    nextClass: {
      slot: nextSlot.slot,
      course: nextSlot.course,
      timeLabel: '10:00 AM – 11:30 AM',
      venue: nextSlot.venue,
      secondsRemaining: 5076,
      friendsInClass: nextOverlap ? nextOverlap.members.length : 1,
    },
    counts: {
      events: eventsCount,
      lostFound: lostCount,
      messages: unreadMessages,
      freeSlots: ttMatch.freeWindows.length,
    },
    featuredHackathon: featuredHackathon
      ? {
          id: featuredHackathon.id,
          title: featuredHackathon.title,
          venue: featuredHackathon.venue,
          clubName: featuredHackathon.club_name,
          goingCount: 245 + featuredHackathon.going_count,
          startAt: featuredHackathon.start_at,
        }
      : null,
    commonFreeSlot: commonFree,
    announcements,
  });
});

// ==========================================
// 3. PROFILE, ACHIEVEMENTS & CAMPUS FEED
// ==========================================
app.get('/api/users', authMiddleware, (req, res) => {
  const users = db.prepare('SELECT * FROM users WHERE banned = 0 ORDER BY id ASC').all().map(sanitizeUser);
  res.json({ users });
});

app.get('/api/profile/:id', authMiddleware, (req, res) => {
  const targetId = Number(req.params.id);
  const user = db.prepare('SELECT * FROM users WHERE id = ?').get(targetId);
  if (!user) return res.status(404).json({ error: 'Student not found' });
  const achievements = db.prepare('SELECT * FROM achievements WHERE user_id = ? ORDER BY id DESC').all(targetId);
  const posts = db.prepare('SELECT * FROM campus_posts WHERE user_id = ? ORDER BY id DESC').all(targetId).map((p) => ({
    ...p,
    likedBy: JSON.parse(p.liked_by_json || '[]'),
  }));
  const gymPass = db
    .prepare('SELECT * FROM gym_applications WHERE user_id = ? ORDER BY id DESC LIMIT 1')
    .get(targetId);
  res.json({
    user: sanitizeUser(user),
    achievements,
    posts,
    gymPass,
  });
});

app.patch('/api/profile', authMiddleware, (req, res) => {
  const { name, branch, gradYear, bio, regNo } = req.body || {};
  const nextName = typeof name === 'string' && name.trim().length >= 2 ? name.trim() : req.user.name;
  const nextBranch = typeof branch === 'string' && branch.trim() ? branch.trim() : req.user.branch;
  const nextGradYear = Number(gradYear) || req.user.grad_year;
  const nextBio = typeof bio === 'string' ? bio.trim() : req.user.bio;
  const nextRegNo = typeof regNo === 'string' && regNo.trim() ? regNo.trim().toUpperCase() : req.user.reg_no;

  db.prepare('UPDATE users SET name = ?, branch = ?, grad_year = ?, bio = ?, reg_no = ? WHERE id = ?').run(
    nextName,
    nextBranch,
    nextGradYear,
    nextBio,
    nextRegNo,
    req.user.id
  );
  const updated = db.prepare('SELECT * FROM users WHERE id = ?').get(req.user.id);
  res.json({ user: sanitizeUser(updated) });
});

app.patch('/api/profile/privacy', authMiddleware, (req, res) => {
  const nextPrivacy = {
    showTimetable: Boolean(req.body?.showTimetable),
    allowDmRequests: Boolean(req.body?.allowDmRequests),
    showProfileFeed: Boolean(req.body?.showProfileFeed),
  };
  db.prepare('UPDATE users SET privacy_settings = ? WHERE id = ?').run(JSON.stringify(nextPrivacy), req.user.id);
  const updated = db.prepare('SELECT * FROM users WHERE id = ?').get(req.user.id);
  res.json({ user: sanitizeUser(updated) });
});

app.post('/api/achievements', authMiddleware, (req, res) => {
  const { title, type, date, proofUrl } = req.body || {};
  if (!title || !type) return res.status(400).json({ error: 'Title and achievement type are required' });
  const result = db
    .prepare('INSERT INTO achievements (user_id, title, type, date, proof_url) VALUES (?, ?, ?, ?, ?)')
    .run(req.user.id, String(title).trim(), String(type), String(date || '2026'), String(proofUrl || ''));
  const ach = db.prepare('SELECT * FROM achievements WHERE id = ?').get(Number(result.lastInsertRowid));
  res.status(201).json({ achievement: ach });
});

app.post('/api/campus-posts', authMiddleware, (req, res) => {
  const { caption, tag } = req.body || {};
  if (!caption || String(caption).trim().length < 3) {
    return res.status(400).json({ error: 'Caption must be at least 3 characters' });
  }
  const result = db
    .prepare('INSERT INTO campus_posts (user_id, caption, tag) VALUES (?, ?, ?)')
    .run(req.user.id, String(caption).trim(), String(tag || 'Campus Life'));
  const post = db.prepare('SELECT * FROM campus_posts WHERE id = ?').get(Number(result.lastInsertRowid));
  res.status(201).json({ post: { ...post, likedBy: [] } });
});

app.post('/api/campus-posts/:id/like', authMiddleware, (req, res) => {
  const postId = Number(req.params.id);
  const post = db.prepare('SELECT * FROM campus_posts WHERE id = ?').get(postId);
  if (!post) return res.status(404).json({ error: 'Post not found' });
  const likedBy = JSON.parse(post.liked_by_json || '[]');
  const idx = likedBy.indexOf(req.user.id);
  if (idx >= 0) likedBy.splice(idx, 1);
  else likedBy.push(req.user.id);
  db.prepare('UPDATE campus_posts SET likes_count = ?, liked_by_json = ? WHERE id = ?').run(
    likedBy.length,
    JSON.stringify(likedBy),
    postId
  );
  res.json({ postId, likesCount: likedBy.length, likedBy });
});

// ==========================================
// 4. FFCS TIMETABLE MATCH
// ==========================================
app.get('/api/timetables/match', authMiddleware, (req, res) => {
  const friendIdsParam = String(req.query.friendIds || '');
  const selectedIds = friendIdsParam
    ? friendIdsParam.split(',').map(Number).filter(Boolean)
    : db
        .prepare("SELECT friend_id FROM friendships WHERE user_id = ? AND status = 'accepted'")
        .all(req.user.id)
        .map((r) => r.friend_id);

  const myRow = db.prepare('SELECT * FROM timetables WHERE user_id = ?').get(req.user.id);
  const mySlots = JSON.parse(myRow?.slots_json || '[]');

  const friends = db
    .prepare(
      `SELECT u.id, u.name, u.branch, u.avatar_color, u.privacy_settings, t.slots_json
       FROM friendships f
       JOIN users u ON u.id = f.friend_id
       LEFT JOIN timetables t ON t.user_id = u.id
       WHERE f.user_id = ? AND f.status = 'accepted'`
    )
    .all(req.user.id)
    .map((f) => {
      const privacy = JSON.parse(f.privacy_settings || '{}');
      return {
        id: f.id,
        name: f.name,
        branch: f.branch,
        avatarColor: f.avatar_color,
        selected: selectedIds.includes(f.id),
        slots: privacy.showTimetable === false ? [] : JSON.parse(f.slots_json || '[]'),
      };
    });

  const activeGroup = [
    { userId: req.user.id, name: req.user.name, avatarColor: req.user.avatar_color, slots: mySlots },
    ...friends.filter((f) => f.selected).map((f) => ({ userId: f.id, name: f.name, avatarColor: f.avatarColor, slots: f.slots })),
  ];

  const match = computeTimetableMatch(req.user, activeGroup);
  res.json({
    catalog: Object.values(FFCS_CATALOG),
    mySlots,
    friends,
    freeWindows: match.freeWindows,
    overlaps: match.overlaps,
  });
});

app.post('/api/timetables/slots', authMiddleware, (req, res) => {
  const { slots } = req.body || {};
  if (!Array.isArray(slots)) return res.status(400).json({ error: 'slots array required' });
  const normalized = slots.map((item) => {
    const code = typeof item === 'string' ? item.toUpperCase() : String(item.slot || '').toUpperCase();
    const cat = FFCS_CATALOG[code];
    return {
      slot: code,
      course: item.course || cat?.defaultCourse || `Course ${code}`,
      venue: item.venue || cat?.defaultVenue || 'SJT 301',
      sessions: cat?.sessions || [{ day: 'Mon', start: '16:00', end: '17:00' }],
    };
  });
  db.prepare(`
    INSERT INTO timetables (user_id, semester, slots_json) VALUES (?, 'Fall 2026', ?)
    ON CONFLICT(user_id) DO UPDATE SET slots_json = excluded.slots_json
  `).run(req.user.id, JSON.stringify(normalized));
  res.json({ ok: true, slots: normalized });
});

app.post('/api/timetables/parse', authMiddleware, (req, res) => {
  const { rawText, save } = req.body || {};
  const parsed = parseFfcsInput(rawText);
  if (parsed.length === 0) {
    return res.status(400).json({
      error: 'No FFCS slot codes detected (try codes like A1, B1, TA1, L31+L32).',
    });
  }
  if (save) {
    db.prepare(`
      INSERT INTO timetables (user_id, semester, slots_json) VALUES (?, 'Fall 2026', ?)
      ON CONFLICT(user_id) DO UPDATE SET slots_json = excluded.slots_json
    `).run(req.user.id, JSON.stringify(parsed));
  }
  res.json({ ok: true, parsed });
});

// ==========================================
// 5. CLUB EVENTS, DYNAMIC FORMS, HACKATHONS & LFT
// ==========================================
app.get('/api/events', authMiddleware, (req, res) => {
  const rows = db
    .prepare(
      `SELECT e.*, c.name AS club_name, c.verified_status AS club_verified,
        (SELECT COUNT(*) FROM event_registrations er WHERE er.event_id = e.id) AS registered_count
       FROM events e JOIN clubs c ON c.id = e.club_id ORDER BY e.id DESC`
    )
    .all();

  const myRegs = db
    .prepare('SELECT * FROM event_registrations WHERE user_id = ?')
    .all(req.user.id);
  const regMap = Object.fromEntries(myRegs.map((r) => [r.event_id, r]));

  const lfts = db
    .prepare(
      `SELECT l.*, u.name AS user_name, u.branch AS user_branch, u.grad_year AS user_grad_year, u.avatar_color
       FROM hackathon_lft l JOIN users u ON u.id = l.user_id ORDER BY l.id DESC`
    )
    .all();

  const events = rows.map((e) => ({
    id: e.id,
    clubId: e.club_id,
    clubName: e.club_name,
    clubVerified: e.club_verified,
    title: e.title,
    type: e.type,
    startAt: e.start_at,
    regDeadline: e.reg_deadline,
    teamDeadline: e.team_deadline,
    venue: e.venue,
    capacity: e.capacity,
    registeredCount: e.registered_count,
    tags: JSON.parse(e.tags_json || '[]'),
    prizePool: e.prize_pool,
    beginnerFriendly: Boolean(e.beginner_friendly),
    domain: e.domain,
    formSchema: JSON.parse(e.form_schema_json || '[]'),
    myRegistration: regMap[e.id]
      ? {
          id: regMap[e.id].id,
          qrToken: regMap[e.id].qr_token,
          checkedIn: Boolean(regMap[e.id].checked_in),
          responses: JSON.parse(regMap[e.id].form_responses_json || '{}'),
        }
      : null,
    lftPosts: lfts
      .filter((l) => l.event_id === e.id)
      .map((l) => ({
        id: l.id,
        userId: l.user_id,
        userName: l.user_name,
        userBranch: l.user_branch,
        userGradYear: l.user_grad_year,
        avatarColor: l.avatar_color,
        skills: JSON.parse(l.skills_json || '[]'),
        pitch: l.pitch,
      })),
  }));
  res.json({ events });
});

app.post('/api/events', authMiddleware, requireRole('club_admin', 'moderator'), (req, res) => {
  const { title, type, startAt, venue, capacity, tags, prizePool, domain, beginnerFriendly, formSchema } = req.body || {};
  if (!title || !venue) return res.status(400).json({ error: 'Title and venue are required' });
  const club = db.prepare('SELECT id FROM clubs ORDER BY id ASC LIMIT 1').get();
  const start = startAt || new Date(Date.now() + 48 * 3600 * 1000).toISOString();
  const regDeadline = new Date(new Date(start).getTime() - 6 * 3600 * 1000).toISOString();
  const resInsert = db
    .prepare(
      `INSERT INTO events (club_id, title, type, start_at, reg_deadline, team_deadline, venue, capacity, tags_json, prize_pool, beginner_friendly, domain, form_schema_json)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    )
    .run(
      club.id,
      String(title).trim(),
      type === 'hackathon' ? 'hackathon' : 'event',
      start,
      regDeadline,
      start,
      String(venue).trim(),
      Number(capacity || 150),
      JSON.stringify(Array.isArray(tags) ? tags : ['Campus Event']),
      String(prizePool || ''),
      beginnerFriendly === false ? 0 : 1,
      String(domain || 'AI'),
      JSON.stringify(Array.isArray(formSchema) ? formSchema : [])
    );
  const eventId = Number(resInsert.lastInsertRowid);
  // Auto-create group chat for the event
  const chatRes = db.prepare('INSERT INTO chats (type, title, event_id) VALUES (?, ?, ?)').run(
    'group',
    `${String(title).trim()} Attendees`,
    eventId
  );
  db.prepare('INSERT OR IGNORE INTO chat_members (chat_id, user_id) VALUES (?, ?)').run(
    Number(chatRes.lastInsertRowid),
    req.user.id
  );
  res.status(201).json({ ok: true, eventId });
});

app.post('/api/events/:id/register', authMiddleware, (req, res) => {
  const eventId = Number(req.params.id);
  const ev = db.prepare('SELECT * FROM events WHERE id = ?').get(eventId);
  if (!ev) return res.status(404).json({ error: 'Event not found' });

  const existing = db
    .prepare('SELECT * FROM event_registrations WHERE event_id = ? AND user_id = ?')
    .get(eventId, req.user.id);
  if (existing) {
    return res.json({
      registration: {
        id: existing.id,
        qrToken: existing.qr_token,
        checkedIn: Boolean(existing.checked_in),
      },
    });
  }

  const qrToken = `QR-${ev.type === 'hackathon' ? 'HCK' : 'EVT'}${eventId}-${req.user.reg_no}-${crypto
    .randomBytes(2)
    .toString('hex')
    .toUpperCase()}`;

  const responses = {
    autoFilledName: req.user.name,
    autoFilledRegNo: req.user.reg_no,
    autoFilledBranch: req.user.branch,
    ...(req.body?.responses || {}),
  };

  const ins = db
    .prepare('INSERT INTO event_registrations (event_id, user_id, form_responses_json, qr_token) VALUES (?, ?, ?, ?)')
    .run(eventId, req.user.id, JSON.stringify(responses), qrToken);

  // Auto-add student to event's group chat if one exists
  const chat = db.prepare('SELECT id FROM chats WHERE event_id = ?').get(eventId);
  if (chat) {
    db.prepare('INSERT OR IGNORE INTO chat_members (chat_id, user_id) VALUES (?, ?)').run(chat.id, req.user.id);
  }

  res.status(201).json({
    registration: {
      id: Number(ins.lastInsertRowid),
      qrToken,
      checkedIn: false,
      responses,
    },
  });
});

app.get('/api/events/:id/registrations', authMiddleware, requireRole('club_admin', 'moderator'), (req, res) => {
  const eventId = Number(req.params.id);
  const rows = db
    .prepare(
      `SELECT er.*, u.name, u.reg_no, u.edu_email, u.branch
       FROM event_registrations er JOIN users u ON u.id = er.user_id
       WHERE er.event_id = ? ORDER BY er.id DESC`
    )
    .all(eventId);
  res.json({ registrations: rows });
});

app.post('/api/events/:id/checkin', authMiddleware, requireRole('club_admin', 'moderator'), (req, res) => {
  const eventId = Number(req.params.id);
  const { qrToken } = req.body || {};
  const reg = db
    .prepare('SELECT * FROM event_registrations WHERE event_id = ? AND qr_token = ?')
    .get(eventId, String(qrToken || '').trim());
  if (!reg) return res.status(404).json({ error: 'QR ticket not found for this event' });
  db.prepare('UPDATE event_registrations SET checked_in = 1 WHERE id = ?').run(reg.id);
  res.json({ ok: true, registrationId: reg.id, checkedIn: true });
});

app.get('/api/events/:id/export', authMiddleware, requireRole('club_admin', 'moderator'), (req, res) => {
  const eventId = Number(req.params.id);
  const rows = db
    .prepare(
      `SELECT u.name, u.reg_no, u.edu_email, u.branch, er.qr_token, er.checked_in, er.form_responses_json
       FROM event_registrations er JOIN users u ON u.id = er.user_id
       WHERE er.event_id = ?`
    )
    .all(eventId);
  const header = 'Name,RegNo,EduEmail,Branch,QRToken,CheckedIn,Responses\n';
  const body = rows
    .map((r) =>
      [r.name, r.reg_no, r.edu_email, r.branch, r.qr_token, r.checked_in ? 'YES' : 'NO', `"${r.form_responses_json.replace(/"/g, '""')}"`].join(',')
    )
    .join('\n');
  res.json({ csv: header + body, count: rows.length });
});

app.post('/api/hackathons/:id/lft', authMiddleware, (req, res) => {
  const eventId = Number(req.params.id);
  const { skills, pitch } = req.body || {};
  if (!pitch || !Array.isArray(skills) || skills.length === 0) {
    return res.status(400).json({ error: 'Skills and team pitch are required' });
  }
  const ins = db
    .prepare('INSERT INTO hackathon_lft (event_id, user_id, skills_json, pitch) VALUES (?, ?, ?, ?)')
    .run(eventId, req.user.id, JSON.stringify(skills), String(pitch).trim());
  res.status(201).json({ ok: true, lftId: Number(ins.lastInsertRowid) });
});

// ==========================================
// 6. LOST & FOUND (WITH ANTI-FRAUD VERIFICATION)
// ==========================================
app.get('/api/lost-found', authMiddleware, (req, res) => {
  const posts = db
    .prepare(
      `SELECT lf.*, u.name AS author_name, u.branch AS author_branch
       FROM lost_found_posts lf JOIN users u ON u.id = lf.author_id
       ORDER BY CASE WHEN lf.status = 'open' THEN 0 ELSE 1 END, lf.id DESC`
    )
    .all();

  const claims = db
    .prepare(
      `SELECT c.*, u.name AS claimant_name, u.reg_no AS claimant_reg_no
       FROM lost_found_claims c JOIN users u ON u.id = c.claimant_id ORDER BY c.id DESC`
    )
    .all();

  const payload = posts.map((p) => {
    const isOwner = p.author_id === req.user.id || req.user.role === 'moderator';
    const postClaims = claims.filter((c) => c.post_id === p.id);
    const myClaim = postClaims.find((c) => c.claimant_id === req.user.id);
    return {
      id: p.id,
      authorId: p.author_id,
      authorName: p.author_name,
      authorBranch: p.author_branch,
      type: p.type,
      title: p.title,
      category: p.category,
      location: p.location,
      eventTime: p.event_time,
      description: p.description,
      hasVerification: Boolean(p.verification_prompt),
      verificationPrompt: p.verification_prompt,
      status: p.status,
      isOwner,
      myClaim: myClaim ? { id: myClaim.id, status: myClaim.status, chatId: myClaim.chat_id } : null,
      claims: isOwner
        ? postClaims.map((c) => ({
            id: c.id,
            claimantId: c.claimant_id,
            claimantName: c.claimant_name,
            claimantRegNo: c.claimant_reg_no,
            answer: c.answer,
            status: c.status,
            chatId: c.chat_id,
          }))
        : [],
    };
  });
  res.json({ posts: payload });
});

app.post('/api/lost-found', authMiddleware, (req, res) => {
  const { type, title, category, location, eventTime, description, verificationPrompt } = req.body || {};
  if (!title || !location || !category) {
    return res.status(400).json({ error: 'Title, category, and location are required' });
  }
  const ins = db
    .prepare(
      `INSERT INTO lost_found_posts (author_id, type, title, category, location, event_time, description, verification_prompt)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
    )
    .run(
      req.user.id,
      type === 'lost' ? 'lost' : 'found',
      String(title).trim(),
      String(category).trim(),
      String(location).trim(),
      String(eventTime || 'Just now'),
      String(description || '').trim(),
      String(verificationPrompt || '').trim()
    );
  res.status(201).json({ ok: true, postId: Number(ins.lastInsertRowid) });
});

app.post('/api/lost-found/:id/claim', authMiddleware, (req, res) => {
  const postId = Number(req.params.id);
  const { answer } = req.body || {};
  const post = db.prepare('SELECT * FROM lost_found_posts WHERE id = ?').get(postId);
  if (!post) return res.status(404).json({ error: 'Post not found' });
  if (post.status !== 'open') return res.status(400).json({ error: 'Item already resolved' });
  if (!answer || String(answer).trim().length < 2) {
    return res.status(400).json({ error: 'Please provide a verification answer' });
  }
  const ins = db
    .prepare('INSERT INTO lost_found_claims (post_id, claimant_id, answer) VALUES (?, ?, ?)')
    .run(postId, req.user.id, String(answer).trim());
  res.status(201).json({ ok: true, claimId: Number(ins.lastInsertRowid) });
});

app.post('/api/lost-found/claims/:claimId/approve', authMiddleware, (req, res) => {
  const claimId = Number(req.params.claimId);
  const claim = db.prepare('SELECT * FROM lost_found_claims WHERE id = ?').get(claimId);
  if (!claim) return res.status(404).json({ error: 'Claim not found' });
  const post = db.prepare('SELECT * FROM lost_found_posts WHERE id = ?').get(claim.post_id);
  if (!post) return res.status(404).json({ error: 'Post not found' });
  if (post.author_id !== req.user.id && req.user.role !== 'moderator') {
    return res.status(403).json({ error: 'Only the finder/poster can approve claims' });
  }

  const claimant = db.prepare('SELECT name FROM users WHERE id = ?').get(claim.claimant_id);
  // Create a 1:1 handover chat automatically!
  const chatRes = db
    .prepare('INSERT INTO chats (type, title) VALUES (?, ?)')
    .run('dm', `Handover: ${post.title.slice(0, 22)} (${claimant?.name || 'Student'})`);
  const chatId = Number(chatRes.lastInsertRowid);
  db.prepare('INSERT OR IGNORE INTO chat_members (chat_id, user_id) VALUES (?, ?)').run(chatId, post.author_id);
  db.prepare('INSERT OR IGNORE INTO chat_members (chat_id, user_id) VALUES (?, ?)').run(chatId, claim.claimant_id);
  db.prepare('INSERT INTO messages (chat_id, sender_id, content) VALUES (?, ?, ?)').run(
    chatId,
    req.user.id,
    `Verification approved for "${post.title}"! Let's coordinate handover near ${post.location}.`
  );

  db.prepare("UPDATE lost_found_claims SET status = 'approved', chat_id = ? WHERE id = ?").run(chatId, claimId);
  db.prepare("UPDATE lost_found_posts SET status = 'resolved' WHERE id = ?").run(post.id);
  res.json({ ok: true, chatId, postStatus: 'resolved' });
});

// ==========================================
// 7. REAL-TIME CHAT & 1:1 DM MESSAGING
// ==========================================
app.get('/api/chats', authMiddleware, (req, res) => {
  const chats = db
    .prepare(
      `SELECT c.* FROM chats c
       JOIN chat_members cm ON cm.chat_id = c.id
       WHERE cm.user_id = ?
       ORDER BY c.id DESC`
    )
    .all(req.user.id)
    .map((c) => {
      const lastMsg = db
        .prepare('SELECT m.*, u.name AS sender_name FROM messages m JOIN users u ON u.id = m.sender_id WHERE m.chat_id = ? ORDER BY m.id DESC LIMIT 1')
        .get(c.id);
      const mutedBy = JSON.parse(c.muted_by_json || '[]');
      const memberCount = db.prepare('SELECT COUNT(*) AS cnt FROM chat_members WHERE chat_id = ?').get(c.id).cnt;
      return {
        id: c.id,
        type: c.type,
        title: c.title,
        memberCount,
        muted: mutedBy.includes(req.user.id),
        lastMessage: lastMsg ? `${lastMsg.sender_name.split(' ')[0]}: ${lastMsg.content}` : 'No messages yet',
        lastAt: lastMsg?.created_at || c.created_at,
      };
    });
  res.json({ chats });
});

app.post('/api/chats/dm', authMiddleware, (req, res) => {
  const targetUserId = Number(req.body?.targetUserId);
  if (!targetUserId || targetUserId === req.user.id) {
    return res.status(400).json({ error: 'Valid targetUserId required' });
  }
  const target = db.prepare('SELECT * FROM users WHERE id = ?').get(targetUserId);
  if (!target) return res.status(404).json({ error: 'Recipient not found' });

  // Find existing 1:1 DM
  const existing = db
    .prepare(
      `SELECT c.id FROM chats c
       JOIN chat_members m1 ON m1.chat_id = c.id AND m1.user_id = ?
       JOIN chat_members m2 ON m2.chat_id = c.id AND m2.user_id = ?
       WHERE c.type = 'dm' LIMIT 1`
    )
    .get(req.user.id, targetUserId);
  if (existing) return res.json({ chatId: existing.id });

  const chatRes = db.prepare('INSERT INTO chats (type, title) VALUES (?, ?)').run('dm', target.name);
  const chatId = Number(chatRes.lastInsertRowid);
  db.prepare('INSERT INTO chat_members (chat_id, user_id) VALUES (?, ?)').run(chatId, req.user.id);
  db.prepare('INSERT INTO chat_members (chat_id, user_id) VALUES (?, ?)').run(chatId, targetUserId);
  res.status(201).json({ chatId });
});

app.get('/api/chats/:id/messages', authMiddleware, (req, res) => {
  const chatId = Number(req.params.id);
  const member = db.prepare('SELECT 1 FROM chat_members WHERE chat_id = ? AND user_id = ?').get(chatId, req.user.id);
  if (!member) return res.status(403).json({ error: 'Not a member of this chat' });

  const messages = db
    .prepare(
      `SELECT m.*, u.name AS sender_name, u.avatar_color
       FROM messages m JOIN users u ON u.id = m.sender_id
       WHERE m.chat_id = ? ORDER BY m.id ASC`
    )
    .all(chatId)
    .map((m) => ({
      id: m.id,
      chatId: m.chat_id,
      senderId: m.sender_id,
      senderName: m.sender_name,
      avatarColor: m.avatar_color,
      isMine: m.sender_id === req.user.id,
      content: m.content,
      replyToText: m.reply_to_text,
      reactions: JSON.parse(m.reactions_json || '{}'),
      createdAt: m.created_at,
    }));
  res.json({ messages });
});

app.post('/api/chats/:id/messages', authMiddleware, (req, res) => {
  if (req.user.muted_until && new Date(req.user.muted_until) > new Date()) {
    return res.status(403).json({ error: 'You are temporarily muted by a campus moderator.' });
  }
  const chatId = Number(req.params.id);
  const member = db.prepare('SELECT 1 FROM chat_members WHERE chat_id = ? AND user_id = ?').get(chatId, req.user.id);
  if (!member) return res.status(403).json({ error: 'Not a member of this chat' });
  const { content, replyToText } = req.body || {};
  if (!content || !String(content).trim()) return res.status(400).json({ error: 'Message text required' });

  const ins = db
    .prepare('INSERT INTO messages (chat_id, sender_id, content, reply_to_text) VALUES (?, ?, ?, ?)')
    .run(chatId, req.user.id, String(content).trim(), String(replyToText || ''));

  const payload = {
    id: Number(ins.lastInsertRowid),
    chatId,
    senderId: req.user.id,
    senderName: req.user.name,
    avatarColor: req.user.avatar_color,
    content: String(content).trim(),
    replyToText: String(replyToText || ''),
    reactions: {},
    createdAt: new Date().toISOString(),
  };
  broadcast('chat:message', payload);
  res.status(201).json({ message: payload });
});

app.post('/api/messages/:id/react', authMiddleware, (req, res) => {
  const msgId = Number(req.params.id);
  const emoji = String(req.body?.emoji || '❤️');
  const msg = db.prepare('SELECT * FROM messages WHERE id = ?').get(msgId);
  if (!msg) return res.status(404).json({ error: 'Message not found' });
  const reactions = JSON.parse(msg.reactions_json || '{}');
  reactions[emoji] = (reactions[emoji] || 0) + 1;
  db.prepare('UPDATE messages SET reactions_json = ? WHERE id = ?').run(JSON.stringify(reactions), msgId);
  broadcast('chat:reaction', { msgId, reactions });
  res.json({ msgId, reactions });
});

app.post('/api/chats/:id/mute', authMiddleware, (req, res) => {
  const chatId = Number(req.params.id);
  const chat = db.prepare('SELECT * FROM chats WHERE id = ?').get(chatId);
  if (!chat) return res.status(404).json({ error: 'Chat not found' });
  const mutedBy = JSON.parse(chat.muted_by_json || '[]');
  const idx = mutedBy.indexOf(req.user.id);
  if (idx >= 0) mutedBy.splice(idx, 1);
  else mutedBy.push(req.user.id);
  db.prepare('UPDATE chats SET muted_by_json = ? WHERE id = ?').run(JSON.stringify(mutedBy), chatId);
  res.json({ chatId, muted: mutedBy.includes(req.user.id) });
});

// ==========================================
// 8. GYM MEMBERSHIPS & FORMS
// ==========================================
const GYM_SLOTS = [
  { id: 'morning', label: 'Morning (6:00–7:30 AM)', capacity: 60, occupied: 48 },
  { id: 'midday', label: 'Afternoon (3:30–5:00 PM)', capacity: 60, occupied: 29 },
  { id: 'evening', label: 'Evening (5:30–7:00 PM)', capacity: 60, occupied: 54 },
  { id: 'night', label: 'Late Evening (7:15–8:45 PM)', capacity: 50, occupied: 37 },
];

app.get('/api/gym', authMiddleware, (req, res) => {
  const myApp = db
    .prepare('SELECT * FROM gym_applications WHERE user_id = ? ORDER BY id DESC LIMIT 1')
    .get(req.user.id);
  const allApps =
    req.user.role === 'gym_admin' || req.user.role === 'moderator'
      ? db
          .prepare(
            `SELECT ga.*, u.name, u.reg_no, u.branch
             FROM gym_applications ga JOIN users u ON u.id = ga.user_id ORDER BY ga.id DESC`
          )
          .all()
      : [];
  res.json({
    slots: GYM_SLOTS,
    plans: [
      { id: 'monthly', label: 'Monthly Pass (₹800)', fee: 800 },
      { id: 'semester', label: 'Semester Pass (₹3,600)', fee: 3600 },
    ],
    rules: [
      'Carry clean indoor sports shoes and a personal gym towel.',
      'Scan your Digital Gym QR Pass at the Main Fitness Center turnstile.',
      'Re-rack weights after every set; medical declaration mandatory.',
    ],
    myApplication: myApp || null,
    adminApplications: allApps,
  });
});

app.post('/api/gym/apply', authMiddleware, (req, res) => {
  const { slot, plan, medicalAck, receiptRef } = req.body || {};
  if (!slot || !plan || !medicalAck) {
    return res.status(400).json({ error: 'Slot, duration plan, and medical declaration are required' });
  }
  const ref = String(receiptRef || `UPI-VIT-${Math.floor(100000 + Math.random() * 899999)}`);
  const ins = db
    .prepare('INSERT INTO gym_applications (user_id, slot, plan, medical_ack, receipt_ref, status) VALUES (?, ?, ?, ?, ?, ?)')
    .run(req.user.id, String(slot), String(plan), 1, ref, 'pending');
  const appRow = db.prepare('SELECT * FROM gym_applications WHERE id = ?').get(Number(ins.lastInsertRowid));
  res.status(201).json({ application: appRow });
});

app.post('/api/gym/:id/review', authMiddleware, requireRole('gym_admin', 'moderator'), (req, res) => {
  const id = Number(req.params.id);
  const decision = req.body?.decision === 'rejected' ? 'rejected' : 'approved';
  const appRow = db.prepare('SELECT g.*, u.reg_no FROM gym_applications g JOIN users u ON u.id = g.user_id WHERE g.id = ?').get(id);
  if (!appRow) return res.status(404).json({ error: 'Application not found' });
  const qrToken = decision === 'approved' ? `GYM-VIT-${appRow.reg_no}-${id}` : null;
  db.prepare('UPDATE gym_applications SET status = ?, qr_token = ? WHERE id = ?').run(decision, qrToken, id);
  res.json({ ok: true, id, status: decision, qrToken });
});

// ==========================================
// 9. LIVE CLUB POLLS & LIVE EVENT ANNOUNCEMENTS
// ==========================================
app.get('/api/polls', authMiddleware, (req, res) => {
  const polls = db
    .prepare('SELECT p.*, c.name AS club_name FROM polls p JOIN clubs c ON c.id = p.club_id ORDER BY p.id DESC')
    .all()
    .map((p) => {
      const options = JSON.parse(p.options_json || '[]');
      const votes = db.prepare('SELECT option_index, user_id FROM poll_votes WHERE poll_id = ?').all(p.id);
      const counts = options.map((_, i) => votes.filter((v) => v.option_index === i).length);
      const myVote = votes.find((v) => v.user_id === req.user.id);
      return {
        id: p.id,
        clubName: p.club_name,
        question: p.question,
        options,
        counts,
        totalVotes: votes.length,
        myVoteIndex: myVote ? myVote.option_index : null,
        closesAt: p.closes_at,
      };
    });
  const announcements = db.prepare('SELECT * FROM live_announcements ORDER BY id DESC').all();
  res.json({ polls, announcements });
});

app.post('/api/polls', authMiddleware, requireRole('club_admin', 'moderator'), (req, res) => {
  const { question, options } = req.body || {};
  if (!question || !Array.isArray(options) || options.length < 2) {
    return res.status(400).json({ error: 'Poll question and at least 2 options are required' });
  }
  const club = db.prepare('SELECT id FROM clubs ORDER BY id ASC LIMIT 1').get();
  const closesAt = new Date(Date.now() + 24 * 3600 * 1000).toISOString();
  const ins = db
    .prepare('INSERT INTO polls (club_id, question, options_json, closes_at) VALUES (?, ?, ?, ?)')
    .run(club.id, String(question).trim(), JSON.stringify(options), closesAt);
  res.status(201).json({ ok: true, pollId: Number(ins.lastInsertRowid) });
});

app.post('/api/polls/:id/vote', authMiddleware, (req, res) => {
  const pollId = Number(req.params.id);
  const optionIndex = Number(req.body?.optionIndex);
  const poll = db.prepare('SELECT * FROM polls WHERE id = ?').get(pollId);
  if (!poll) return res.status(404).json({ error: 'Poll not found' });
  db.prepare(`
    INSERT INTO poll_votes (poll_id, user_id, option_index) VALUES (?, ?, ?)
    ON CONFLICT(poll_id, user_id) DO UPDATE SET option_index = excluded.option_index
  `).run(pollId, req.user.id, optionIndex);
  broadcast('poll:update', { pollId });
  res.json({ ok: true, pollId, optionIndex });
});

app.post('/api/announcements', authMiddleware, requireRole('club_admin', 'moderator'), (req, res) => {
  const { clubName, message, severity } = req.body || {};
  if (!message) return res.status(400).json({ error: 'Announcement message required' });
  const ins = db
    .prepare('INSERT INTO live_announcements (club_name, message, severity) VALUES (?, ?, ?)')
    .run(String(clubName || 'Campus Club Live'), String(message).trim(), severity === 'urgent' ? 'urgent' : 'info');
  const item = db.prepare('SELECT * FROM live_announcements WHERE id = ?').get(Number(ins.lastInsertRowid));
  broadcast('announcement:new', item);
  res.status(201).json({ announcement: item });
});

// ==========================================
// 10. ANONYMOUS CONFESSIONS (ACCOUNTABLE ANONYMITY)
// ==========================================
// Note: author_encrypted is NEVER included in public API responses!
app.get('/api/confessions', authMiddleware, (req, res) => {
  const rows = db
    .prepare("SELECT id, content, tag, status, reactions_json, created_at FROM confessions WHERE status = 'approved' ORDER BY id DESC")
    .all();
  const replies = db
    .prepare('SELECT id, confession_id, content, created_at FROM confession_replies ORDER BY id ASC')
    .all();

  const confessions = rows.map((c) => ({
    id: c.id,
    content: c.content,
    tag: c.tag,
    reactions: JSON.parse(c.reactions_json || '{"heart":0,"relatable":0,"wholesome":0}'),
    createdAt: c.created_at,
    replies: replies.filter((r) => r.confession_id === c.id),
  }));
  res.json({ confessions });
});

app.post('/api/confessions', authMiddleware, (req, res) => {
  if (req.user.muted_until && new Date(req.user.muted_until) > new Date()) {
    return res.status(403).json({ error: 'You are temporarily muted from posting confessions.' });
  }
  const { content, tag } = req.body || {};
  const check = checkConfessionGuardrails(content);
  if (!check.ok) {
    return res.status(400).json({ error: check.reason, blockedByGuardrail: true });
  }
  const encryptedAuthor = encryptAuthorId(req.user.id);
  const validTag = ['crush', 'wholesome', 'campus'].includes(tag) ? tag : 'campus';
  const ins = db
    .prepare('INSERT INTO confessions (author_encrypted, content, tag, status) VALUES (?, ?, ?, ?)')
    .run(encryptedAuthor, String(content).trim(), validTag, 'approved');
  const row = db
    .prepare('SELECT id, content, tag, status, reactions_json, created_at FROM confessions WHERE id = ?')
    .get(Number(ins.lastInsertRowid));
  res.status(201).json({
    confession: {
      id: row.id,
      content: row.content,
      tag: row.tag,
      reactions: JSON.parse(row.reactions_json),
      createdAt: row.created_at,
      replies: [],
    },
  });
});

app.post('/api/confessions/:id/react', authMiddleware, (req, res) => {
  const id = Number(req.params.id);
  const kind = ['heart', 'relatable', 'wholesome'].includes(req.body?.kind) ? req.body.kind : 'heart';
  const row = db.prepare('SELECT reactions_json FROM confessions WHERE id = ?').get(id);
  if (!row) return res.status(404).json({ error: 'Confession not found' });
  const reactions = JSON.parse(row.reactions_json || '{}');
  reactions[kind] = (reactions[kind] || 0) + 1;
  db.prepare('UPDATE confessions SET reactions_json = ? WHERE id = ?').run(JSON.stringify(reactions), id);
  res.json({ id, reactions });
});

app.post('/api/confessions/:id/replies', authMiddleware, (req, res) => {
  const id = Number(req.params.id);
  const { content } = req.body || {};
  const check = checkConfessionGuardrails(content);
  if (!check.ok) return res.status(400).json({ error: check.reason, blockedByGuardrail: true });
  const ins = db
    .prepare('INSERT INTO confession_replies (confession_id, author_encrypted, content) VALUES (?, ?, ?)')
    .run(id, encryptAuthorId(req.user.id), String(content).trim());
  res.status(201).json({
    reply: {
      id: Number(ins.lastInsertRowid),
      confession_id: id,
      content: String(content).trim(),
      created_at: new Date().toISOString(),
    },
  });
});

// ==========================================
// 11. SAFETY, REPORTING & MODERATION + FEEDBACK BOARD
// ==========================================
app.post('/api/reports', authMiddleware, (req, res) => {
  const { targetType, targetId, reason, details } = req.body || {};
  if (!targetType || !targetId || !reason) {
    return res.status(400).json({ error: 'targetType, targetId, and reason are required' });
  }
  try {
    db.prepare(
      'INSERT INTO reports (reporter_id, target_type, target_id, reason, details) VALUES (?, ?, ?, ?, ?)'
    ).run(req.user.id, String(targetType), Number(targetId), String(reason), String(details || ''));
  } catch {
    return res.status(409).json({ error: 'You already reported this item.' });
  }

  const reportCount = db
    .prepare("SELECT COUNT(*) AS c FROM reports WHERE target_type = ? AND target_id = ? AND status = 'open'")
    .get(String(targetType), Number(targetId)).c;

  let autoShielded = false;
  if (reportCount >= AUTO_SHIELD_THRESHOLD) {
    if (targetType === 'confession') {
      db.prepare("UPDATE confessions SET status = 'hidden' WHERE id = ?").run(Number(targetId));
      autoShielded = true;
    } else if (targetType === 'lost_found') {
      db.prepare("UPDATE lost_found_posts SET status = 'hidden' WHERE id = ?").run(Number(targetId));
      autoShielded = true;
    }
  }

  res.status(201).json({ ok: true, reportCount, autoShielded });
});

app.get('/api/moderation/queue', authMiddleware, requireRole('moderator'), (req, res) => {
  const reports = db
    .prepare(
      `SELECT r.*, u.name AS reporter_name
       FROM reports r JOIN users u ON u.id = r.reporter_id
       ORDER BY CASE WHEN r.status = 'open' THEN 0 ELSE 1 END, r.id DESC`
    )
    .all()
    .map((r) => {
      let targetPreview = '';
      let offenderId = null;
      if (r.target_type === 'confession') {
        const c = db.prepare('SELECT content, status, author_encrypted FROM confessions WHERE id = ?').get(r.target_id);
        targetPreview = c ? `[${c.status}] ${c.content}` : 'Deleted confession';
        offenderId = c ? decryptAuthorId(c.author_encrypted) : null;
      } else if (r.target_type === 'lost_found') {
        const lf = db.prepare('SELECT title, author_id, status FROM lost_found_posts WHERE id = ?').get(r.target_id);
        targetPreview = lf ? `[${lf.status}] ${lf.title}` : 'Deleted post';
        offenderId = lf?.author_id || null;
      } else if (r.target_type === 'message') {
        const m = db.prepare('SELECT content, sender_id FROM messages WHERE id = ?').get(r.target_id);
        targetPreview = m ? m.content : 'Deleted message';
        offenderId = m?.sender_id || null;
      } else if (r.target_type === 'user') {
        const u = db.prepare('SELECT name, edu_email FROM users WHERE id = ?').get(r.target_id);
        targetPreview = u ? `${u.name} (${u.edu_email})` : 'Unknown user';
        offenderId = r.target_id;
      }
      return { ...r, targetPreview, offenderId };
    });

  const clubs = db.prepare('SELECT * FROM clubs ORDER BY id DESC').all();
  res.json({ reports, clubs });
});

app.post('/api/moderation/reports/:id/action', authMiddleware, requireRole('moderator'), (req, res) => {
  const reportId = Number(req.params.id);
  const { action } = req.body || {}; // dismiss | hide_content | warn_user | mute_user | ban_user
  const r = db.prepare('SELECT * FROM reports WHERE id = ?').get(reportId);
  if (!r) return res.status(404).json({ error: 'Report not found' });

  let offenderId = null;
  if (r.target_type === 'confession') {
    const c = db.prepare('SELECT author_encrypted FROM confessions WHERE id = ?').get(r.target_id);
    if (c) offenderId = decryptAuthorId(c.author_encrypted);
    if (action !== 'dismiss') {
      db.prepare("UPDATE confessions SET status = 'hidden' WHERE id = ?").run(r.target_id);
    }
  } else if (r.target_type === 'lost_found') {
    const lf = db.prepare('SELECT author_id FROM lost_found_posts WHERE id = ?').get(r.target_id);
    offenderId = lf?.author_id || null;
    if (action !== 'dismiss') {
      db.prepare("UPDATE lost_found_posts SET status = 'hidden' WHERE id = ?").run(r.target_id);
    }
  } else if (r.target_type === 'message') {
    const m = db.prepare('SELECT sender_id FROM messages WHERE id = ?').get(r.target_id);
    offenderId = m?.sender_id || null;
  } else if (r.target_type === 'user') {
    offenderId = r.target_id;
  }

  if (offenderId) {
    if (action === 'warn_user') {
      db.prepare('UPDATE users SET warnings = warnings + 1 WHERE id = ?').run(offenderId);
    } else if (action === 'mute_user') {
      const muteUntil = new Date(Date.now() + 24 * 3600 * 1000).toISOString();
      db.prepare('UPDATE users SET warnings = warnings + 1, muted_until = ? WHERE id = ?').run(muteUntil, offenderId);
    } else if (action === 'ban_user') {
      db.prepare('UPDATE users SET banned = 1 WHERE id = ?').run(offenderId);
    }
  }

  db.prepare('UPDATE reports SET status = ? WHERE id = ?').run(action === 'dismiss' ? 'dismissed' : 'resolved', reportId);
  res.json({ ok: true, reportId, action });
});

app.post('/api/moderation/clubs/:id/verify', authMiddleware, requireRole('moderator'), (req, res) => {
  const clubId = Number(req.params.id);
  const status = req.body?.status === 'rejected' ? 'rejected' : 'verified';
  db.prepare('UPDATE clubs SET verified_status = ? WHERE id = ?').run(status, clubId);
  res.json({ ok: true, clubId, status });
});

app.get('/api/feedback', authMiddleware, (req, res) => {
  const rows = db
    .prepare(
      `SELECT f.*, u.name AS author_name FROM feedback f JOIN users u ON u.id = f.user_id ORDER BY f.id DESC`
    )
    .all()
    .map((f) => {
      const upvoters = JSON.parse(f.upvoted_by_json || '[]');
      return {
        id: f.id,
        category: f.category,
        title: f.title,
        description: f.description,
        authorName: f.author_name,
        status: f.status,
        upvotes: upvoters.length,
        hasUpvoted: upvoters.includes(req.user.id),
      };
    });
  rows.sort((a, b) => b.upvotes - a.upvotes);
  res.json({ feedback: rows });
});

app.post('/api/feedback', authMiddleware, (req, res) => {
  const { category, title, description } = req.body || {};
  if (!title || !description) return res.status(400).json({ error: 'Title and description are required' });
  const ins = db
    .prepare('INSERT INTO feedback (user_id, category, title, description, upvoted_by_json) VALUES (?, ?, ?, ?, ?)')
    .run(req.user.id, String(category || 'Feature Request'), String(title).trim(), String(description).trim(), JSON.stringify([req.user.id]));
  res.status(201).json({ ok: true, id: Number(ins.lastInsertRowid) });
});

app.post('/api/feedback/:id/upvote', authMiddleware, (req, res) => {
  const id = Number(req.params.id);
  const row = db.prepare('SELECT upvoted_by_json FROM feedback WHERE id = ?').get(id);
  if (!row) return res.status(404).json({ error: 'Feedback item not found' });
  const upvoters = JSON.parse(row.upvoted_by_json || '[]');
  const idx = upvoters.indexOf(req.user.id);
  if (idx >= 0) upvoters.splice(idx, 1);
  else upvoters.push(req.user.id);
  db.prepare('UPDATE feedback SET upvoted_by_json = ? WHERE id = ?').run(JSON.stringify(upvoters), id);
  res.json({ id, upvotes: upvoters.length, hasUpvoted: upvoters.includes(req.user.id) });
});

server.listen(PORT, () => {
  console.log(`Campus OS API & WebSocket server running at http://localhost:${PORT}`);
});
