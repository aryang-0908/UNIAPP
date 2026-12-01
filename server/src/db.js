import { DatabaseSync } from 'node:sqlite';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import crypto from 'node:crypto';
import { FFCS_CATALOG } from './guardrails.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const dbPath = path.join(__dirname, '..', 'campus.db');

export const db = new DatabaseSync(dbPath);
db.exec('PRAGMA journal_mode = WAL;');
db.exec('PRAGMA foreign_keys = ON;');

// Simple symmetric hash/encryption helper for accountable anonymity on confessions
const ENCRYPTION_SECRET = crypto
  .createHash('sha256')
  .update(process.env.CONFESSION_SECRET || 'campus-os-accountable-anonymity-key')
  .digest();

export function encryptAuthorId(userId) {
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv('aes-256-gcm', ENCRYPTION_SECRET, iv);
  const encrypted = Buffer.concat([cipher.update(String(userId), 'utf8'), cipher.final()]);
  const tag = cipher.getAuthTag();
  return `${iv.toString('hex')}:${tag.toString('hex')}:${encrypted.toString('hex')}`;
}

export function decryptAuthorId(payload) {
  try {
    const [ivHex, tagHex, dataHex] = String(payload).split(':');
    const decipher = crypto.createDecipheriv('aes-256-gcm', ENCRYPTION_SECRET, Buffer.from(ivHex, 'hex'));
    decipher.setAuthTag(Buffer.from(tagHex, 'hex'));
    const plain = Buffer.concat([decipher.update(Buffer.from(dataHex, 'hex')), decipher.final()]);
    return Number(plain.toString('utf8'));
  } catch {
    return null;
  }
}

export function initDatabase() {
  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      edu_email TEXT NOT NULL UNIQUE,
      name TEXT NOT NULL,
      reg_no TEXT NOT NULL,
      branch TEXT NOT NULL,
      grad_year INTEGER NOT NULL,
      bio TEXT DEFAULT '',
      role TEXT NOT NULL DEFAULT 'student',
      clubs_json TEXT DEFAULT '[]',
      avatar_color TEXT DEFAULT '#6C5CE7',
      privacy_settings TEXT DEFAULT '{"showTimetable":true,"allowDmRequests":true,"showProfileFeed":true}',
      warnings INTEGER DEFAULT 0,
      muted_until TEXT,
      banned INTEGER DEFAULT 0,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS otp_codes (
      email TEXT PRIMARY KEY,
      code TEXT NOT NULL,
      expires_at INTEGER NOT NULL
    );

    CREATE TABLE IF NOT EXISTS achievements (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      title TEXT NOT NULL,
      type TEXT NOT NULL,
      date TEXT NOT NULL,
      proof_url TEXT DEFAULT '',
      FOREIGN KEY (user_id) REFERENCES users(id)
    );

    CREATE TABLE IF NOT EXISTS campus_posts (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      caption TEXT NOT NULL,
      tag TEXT DEFAULT 'Campus Life',
      likes_count INTEGER DEFAULT 0,
      liked_by_json TEXT DEFAULT '[]',
      created_at TEXT DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users(id)
    );

    CREATE TABLE IF NOT EXISTS clubs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      category TEXT NOT NULL,
      description TEXT DEFAULT '',
      verified_status TEXT NOT NULL DEFAULT 'verified'
    );

    CREATE TABLE IF NOT EXISTS events (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      club_id INTEGER NOT NULL,
      title TEXT NOT NULL,
      type TEXT NOT NULL,
      start_at TEXT NOT NULL,
      reg_deadline TEXT,
      team_deadline TEXT,
      venue TEXT NOT NULL,
      capacity INTEGER NOT NULL DEFAULT 120,
      tags_json TEXT DEFAULT '[]',
      prize_pool TEXT DEFAULT '',
      beginner_friendly INTEGER DEFAULT 1,
      domain TEXT DEFAULT 'AI',
      form_schema_json TEXT DEFAULT '[]',
      FOREIGN KEY (club_id) REFERENCES clubs(id)
    );

    CREATE TABLE IF NOT EXISTS event_registrations (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      event_id INTEGER NOT NULL,
      user_id INTEGER NOT NULL,
      form_responses_json TEXT DEFAULT '{}',
      qr_token TEXT NOT NULL UNIQUE,
      checked_in INTEGER DEFAULT 0,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP,
      UNIQUE(event_id, user_id),
      FOREIGN KEY (event_id) REFERENCES events(id),
      FOREIGN KEY (user_id) REFERENCES users(id)
    );

    CREATE TABLE IF NOT EXISTS hackathon_lft (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      event_id INTEGER NOT NULL,
      user_id INTEGER NOT NULL,
      skills_json TEXT NOT NULL,
      pitch TEXT NOT NULL,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (event_id) REFERENCES events(id),
      FOREIGN KEY (user_id) REFERENCES users(id)
    );

    CREATE TABLE IF NOT EXISTS lost_found_posts (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      author_id INTEGER NOT NULL,
      type TEXT NOT NULL,
      title TEXT NOT NULL,
      category TEXT NOT NULL,
      location TEXT NOT NULL,
      event_time TEXT NOT NULL,
      description TEXT DEFAULT '',
      verification_prompt TEXT DEFAULT '',
      status TEXT NOT NULL DEFAULT 'open',
      created_at TEXT DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (author_id) REFERENCES users(id)
    );

    CREATE TABLE IF NOT EXISTS lost_found_claims (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      post_id INTEGER NOT NULL,
      claimant_id INTEGER NOT NULL,
      answer TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'pending',
      chat_id INTEGER,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (post_id) REFERENCES lost_found_posts(id),
      FOREIGN KEY (claimant_id) REFERENCES users(id)
    );

    CREATE TABLE IF NOT EXISTS timetables (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL UNIQUE,
      semester TEXT NOT NULL DEFAULT 'Fall 2026',
      slots_json TEXT NOT NULL DEFAULT '[]',
      FOREIGN KEY (user_id) REFERENCES users(id)
    );

    CREATE TABLE IF NOT EXISTS friendships (
      user_id INTEGER NOT NULL,
      friend_id INTEGER NOT NULL,
      status TEXT NOT NULL DEFAULT 'accepted',
      PRIMARY KEY (user_id, friend_id)
    );

    CREATE TABLE IF NOT EXISTS polls (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      club_id INTEGER NOT NULL,
      question TEXT NOT NULL,
      options_json TEXT NOT NULL,
      closes_at TEXT NOT NULL,
      FOREIGN KEY (club_id) REFERENCES clubs(id)
    );

    CREATE TABLE IF NOT EXISTS poll_votes (
      poll_id INTEGER NOT NULL,
      user_id INTEGER NOT NULL,
      option_index INTEGER NOT NULL,
      PRIMARY KEY (poll_id, user_id)
    );

    CREATE TABLE IF NOT EXISTS live_announcements (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      event_id INTEGER,
      club_name TEXT NOT NULL,
      message TEXT NOT NULL,
      severity TEXT DEFAULT 'info',
      created_at TEXT DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS chats (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      type TEXT NOT NULL,
      title TEXT NOT NULL,
      event_id INTEGER,
      muted_by_json TEXT DEFAULT '[]',
      created_at TEXT DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS chat_members (
      chat_id INTEGER NOT NULL,
      user_id INTEGER NOT NULL,
      PRIMARY KEY (chat_id, user_id)
    );

    CREATE TABLE IF NOT EXISTS messages (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      chat_id INTEGER NOT NULL,
      sender_id INTEGER NOT NULL,
      content TEXT NOT NULL,
      reply_to_text TEXT DEFAULT '',
      reactions_json TEXT DEFAULT '{}',
      created_at TEXT DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (chat_id) REFERENCES chats(id),
      FOREIGN KEY (sender_id) REFERENCES users(id)
    );

    CREATE TABLE IF NOT EXISTS gym_applications (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      slot TEXT NOT NULL,
      plan TEXT NOT NULL,
      medical_ack INTEGER NOT NULL DEFAULT 1,
      receipt_ref TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'pending',
      qr_token TEXT,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users(id)
    );

    CREATE TABLE IF NOT EXISTS confessions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      author_encrypted TEXT NOT NULL,
      content TEXT NOT NULL,
      tag TEXT NOT NULL DEFAULT 'campus',
      status TEXT NOT NULL DEFAULT 'approved',
      reactions_json TEXT DEFAULT '{"heart":0,"relatable":0,"wholesome":0}',
      created_at TEXT DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS confession_replies (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      confession_id INTEGER NOT NULL,
      author_encrypted TEXT NOT NULL,
      content TEXT NOT NULL,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (confession_id) REFERENCES confessions(id)
    );

    CREATE TABLE IF NOT EXISTS reports (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      reporter_id INTEGER NOT NULL,
      target_type TEXT NOT NULL,
      target_id INTEGER NOT NULL,
      reason TEXT NOT NULL,
      details TEXT DEFAULT '',
      status TEXT NOT NULL DEFAULT 'open',
      created_at TEXT DEFAULT CURRENT_TIMESTAMP,
      UNIQUE(reporter_id, target_type, target_id)
    );

    CREATE TABLE IF NOT EXISTS feedback (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      category TEXT NOT NULL,
      title TEXT NOT NULL,
      description TEXT NOT NULL,
      upvoted_by_json TEXT DEFAULT '[]',
      status TEXT NOT NULL DEFAULT 'under_review',
      created_at TEXT DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users(id)
    );
  `);

  const userCount = db.prepare('SELECT COUNT(*) AS c FROM users').get().c;
  if (userCount === 0) {
    seedDatabase();
  }
}

function seedDatabase() {
  const insertUser = db.prepare(`
    INSERT INTO users (edu_email, name, reg_no, branch, grad_year, bio, role, clubs_json, avatar_color)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  insertUser.run('arjun.sharma2024@vitstudent.ac.in', 'Arjun Sharma', '24BCE1042', 'CSE Core', 2027, 'Building ML systems & campus tools. Always down for hackathons & late night filter coffee.', 'student', JSON.stringify(['IEEE CS', 'AI Collective']), '#6C5CE7');
  insertUser.run('rahul.verma2024@vitstudent.ac.in', 'Rahul Verma', '24BCE1188', 'CSE AI & ML', 2027, 'Full-stack React Native & distributed systems geek.', 'student', JSON.stringify(['ACM Chapter']), '#10B981');
  insertUser.run('priya.nair2024@vitstudent.ac.in', 'Priya Nair', '24BAI0412', 'CSE Bioinformatics', 2027, 'Product designer & frontend motion enthusiast.', 'student', JSON.stringify(['IEEE CS', 'Design Guild']), '#F97316');
  insertUser.run('ananya.iyer2023@vitstudent.ac.in', 'Ananya Iyer', '23BCE0871', 'CSE Data Science', 2026, 'President @ IEEE Computer Society. Organizing Buildathon 6.0!', 'club_admin', JSON.stringify(['IEEE CS']), '#3B82F6');
  insertUser.run('gym.admin@vitstudent.ac.in', 'Coach Vikram Singh', 'STAFF-GYM-04', 'Campus Athletics', 2030, 'Head Trainer & Facility Admin at Main Campus Fitness Center.', 'gym_admin', JSON.stringify(['Campus Athletics']), '#0F172A');
  insertUser.run('safety.mod@vitstudent.ac.in', 'Meera Nair', '23BCE0419', 'CSE Core', 2026, 'Student Welfare & Campus Decorum Moderator.', 'moderator', JSON.stringify(['Student Welfare']), '#F43F5E');

  // Friendships for Arjun (1) <-> Rahul (2), Priya (3), Ananya (4)
  const insertFriend = db.prepare('INSERT INTO friendships (user_id, friend_id, status) VALUES (?, ?, ?)');
  for (const fid of [2, 3, 4]) {
    insertFriend.run(1, fid, 'accepted');
    insertFriend.run(fid, 1, 'accepted');
  }
  insertFriend.run(2, 3, 'accepted');
  insertFriend.run(3, 2, 'accepted');

  // Achievements & Campus Posts
  const insertAch = db.prepare('INSERT INTO achievements (user_id, title, type, date, proof_url) VALUES (?, ?, ?, ?, ?)');
  insertAch.run(1, '1st Runner-Up • Devsoc Hackathon', 'hackathon', 'Feb 2026', 'https://github.com/arjun/devsoc');
  insertAch.run(1, 'Summer ML Intern • TensorLabs', 'internship', 'May 2026', 'https://linkedin.com/in/arjun');
  insertAch.run(2, 'AWS Cloud Practitioner Certified', 'cert', 'Jan 2026', 'https://aws.amazon.com/verify');

  const insertPost = db.prepare('INSERT INTO campus_posts (user_id, caption, tag, likes_count, liked_by_json) VALUES (?, ?, ?, ?, ?)');
  insertPost.run(1, 'Just wrapped our Machine Learning prototype in SJT 308! Ready for Buildathon 6.0 this Friday.', 'Project Demo', 24, JSON.stringify([2, 3]));
  insertPost.run(3, 'Sunset outside Anna Auditorium after design review — drop your favorite coffee spot on campus.', 'Campus Life', 41, JSON.stringify([1, 2]));

  // Clubs
  const insertClub = db.prepare('INSERT INTO clubs (name, category, description, verified_status) VALUES (?, ?, ?, ?)');
  insertClub.run('IEEE Computer Society', 'Tech', 'Flagship computing society hosting Buildathon & ML workshops.', 'verified');
  insertClub.run('ACM Student Chapter', 'Tech', 'Competitive programming, open source & systems talks.', 'verified');
  insertClub.run('Robotics & Autonomous Lab', 'Hardware', 'Drones, ROS2 rovers, and embedded hardware.', 'verified');
  insertClub.run('Entrepreneurship Cell', 'Business', 'Campus startups, founder firesides & pitch nights.', 'pending');

  // Events & Hackathons
  const now = Date.now();
  const hrs = (h) => new Date(now + h * 3600 * 1000).toISOString();
  const insertEvent = db.prepare(`
    INSERT INTO events (club_id, title, type, start_at, reg_deadline, team_deadline, venue, capacity, tags_json, prize_pool, beginner_friendly, domain, form_schema_json)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  insertEvent.run(
    1,
    'Buildathon 6.0',
    'hackathon',
    hrs(52),
    hrs(36),
    hrs(44),
    'Anna Auditorium',
    300,
    JSON.stringify(['Cash Prize', '36-Hr', 'AI']),
    '₹1,50,000 Prize Pool',
    1,
    'AI',
    JSON.stringify([
      { id: 'track', label: 'Preferred Track', type: 'dropdown', options: ['Agentic AI', 'FinTech', 'Campus OS', 'HealthTech'], required: true },
      { id: 'github', label: 'GitHub Profile URL', type: 'text', placeholder: 'https://github.com/username', required: true },
      { id: 'tshirt', label: 'T-Shirt Size', type: 'dropdown', options: ['S', 'M', 'L', 'XL'], required: true },
    ])
  );
  insertEvent.run(
    2,
    'Distributed Systems & Rust Bootcamp',
    'event',
    hrs(18),
    hrs(14),
    null,
    'SJT 308',
    120,
    JSON.stringify(['Workshop', 'Beginner-Friendly']),
    'Certificates + Swag',
    1,
    'Web',
    JSON.stringify([
      { id: 'exp', label: 'Experience Level', type: 'dropdown', options: ['Beginner', 'Intermediate', 'Advanced'], required: true },
      { id: 'laptop', label: 'Bringing Laptop?', type: 'dropdown', options: ['Yes', 'Need Lab PC'], required: true },
    ])
  );
  insertEvent.run(
    3,
    'RoboWars & Drone Sprint',
    'hackathon',
    hrs(-4),
    hrs(6),
    hrs(8),
    'TT Ground Floor Arena',
    180,
    JSON.stringify(['Ongoing', 'Hardware', 'Cash Prize']),
    '₹80,000 Prize Pool',
    0,
    'Hardware',
    JSON.stringify([
      { id: 'botName', label: 'Bot / Team Name', type: 'text', placeholder: 'AeroValkyrie', required: true },
    ])
  );
  insertEvent.run(
    1,
    'Figma Motion & UI Engineering Night',
    'event',
    hrs(72),
    hrs(60),
    null,
    'PRP 214',
    90,
    JSON.stringify(['Design', 'Beginner-Friendly']),
    'Figma Swag',
    1,
    'Web',
    JSON.stringify([
      { id: 'portfolio', label: 'Portfolio / Dribbble (Optional)', type: 'text', placeholder: 'https://...', required: false },
    ])
  );

  // Pre-register Arjun for Buildathon 6.0 & Rahul/Priya too
  const insertReg = db.prepare('INSERT INTO event_registrations (event_id, user_id, form_responses_json, qr_token, checked_in) VALUES (?, ?, ?, ?, ?)');
  insertReg.run(1, 1, JSON.stringify({ track: 'Agentic AI', github: 'https://github.com/arjun', tshirt: 'L' }), 'QR-BLD6-24BCE1042', 0);
  insertReg.run(1, 2, JSON.stringify({ track: 'Campus OS', github: 'https://github.com/rahul', tshirt: 'M' }), 'QR-BLD6-24BCE1188', 0);
  insertReg.run(1, 3, JSON.stringify({ track: 'Agentic AI', github: 'https://github.com/priya', tshirt: 'S' }), 'QR-BLD6-24BAI0412', 1);

  // Hackathon LFT (Looking For Team) posts
  const insertLft = db.prepare('INSERT INTO hackathon_lft (event_id, user_id, skills_json, pitch) VALUES (?, ?, ?, ?)');
  insertLft.run(1, 2, JSON.stringify(['React Native', 'Node.js', 'WebSockets']), 'Looking for an ML engineer + UI designer to build an AI study copilot!');
  insertLft.run(1, 3, JSON.stringify(['Figma', 'Motion Design', 'React']), 'Have a complete design system ready for Buildathon — need 2 backend devs.');

  // Lost & Found Posts
  const insertLf = db.prepare(`
    INSERT INTO lost_found_posts (author_id, type, title, category, location, event_time, description, verification_prompt, status)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);
  insertLf.run(2, 'found', 'Sony WH-1000XM5 Headphones (Midnight Blue)', 'Electronics', 'SJT 3rd Floor, Outside 308', 'Today, 11:35 AM', 'Left on the window bench after ML lecture. Case included.', 'What sticker is on the inner left earcup?', 'open');
  insertLf.run(3, 'found', 'Student ID Card • 24BME0211', 'ID Card', 'Anna Auditorium Main Gate', 'Yesterday, 5:15 PM', 'Found near the water fountain after tech talk.', 'What is the emergency contact last 4 digits?', 'open');
  insertLf.run(1, 'lost', 'Matte Black HydroFlask 32oz', 'Bottle', 'Main Campus Gym Locker #14', 'Today, 7:15 AM', 'Has a white IEEE Computer Society sticker near the bottom.', '', 'open');

  // FFCS Timetables (Arjun, Rahul, Priya ALL share A1 Machine Learning @ SJT 308 and are ALL free Tue 2:00-4:00 PM!)
  const makeSlots = (codes) =>
    codes.map((c) => ({
      slot: c,
      course: FFCS_CATALOG[c].defaultCourse,
      venue: FFCS_CATALOG[c].defaultVenue,
      sessions: FFCS_CATALOG[c].sessions,
    }));
  const insertTt = db.prepare('INSERT INTO timetables (user_id, semester, slots_json) VALUES (?, ?, ?)');
  insertTt.run(1, 'Fall 2026', JSON.stringify(makeSlots(['A1', 'B1', 'C1', 'L31+L32'])));
  insertTt.run(2, 'Fall 2026', JSON.stringify(makeSlots(['A1', 'D1', 'F1', 'L11+L12'])));
  insertTt.run(3, 'Fall 2026', JSON.stringify(makeSlots(['A1', 'E1', 'G1', 'L51+L52'])));
  insertTt.run(4, 'Fall 2026', JSON.stringify(makeSlots(['B1', 'C1', 'TA1', 'L43+L44'])));

  // Live Polls & Live Event Announcements
  const insertPoll = db.prepare('INSERT INTO polls (club_id, question, options_json, closes_at) VALUES (?, ?, ?, ?)');
  insertPoll.run(1, 'Buildathon 6.0 Midnight Workshop Topic?', JSON.stringify(['Agentic AI with Gemini', '3D WebGL & Motion.dev', 'Realtime Distributed Systems']), hrs(20));
  insertPoll.run(2, 'Official Club Hoodie Colorway?', JSON.stringify(['Deep Navy + Violet', 'Charcoal + Mint', 'Cream + Navy']), hrs(48));
  db.prepare('INSERT INTO poll_votes (poll_id, user_id, option_index) VALUES (?, ?, ?)').run(1, 2, 0);
  db.prepare('INSERT INTO poll_votes (poll_id, user_id, option_index) VALUES (?, ?, ?)').run(1, 3, 0);
  db.prepare('INSERT INTO poll_votes (poll_id, user_id, option_index) VALUES (?, ?, ?)').run(1, 4, 1);

  const insertAnn = db.prepare('INSERT INTO live_announcements (event_id, club_name, message, severity) VALUES (?, ?, ?, ?)');
  insertAnn.run(1, 'IEEE CS • Buildathon 6.0', 'Check-in desks open at Anna Auditorium Foyer! Bring your QR Ticket.', 'urgent');
  insertAnn.run(2, 'ACM Chapter', 'Room changed from SJT 307 to SJT 308 for Distributed Systems Bootcamp.', 'info');

  // Chats & Messages
  const insertChat = db.prepare('INSERT INTO chats (type, title, event_id) VALUES (?, ?, ?)');
  insertChat.run('group', 'Buildathon 6.0 Official', 1);
  insertChat.run('group', 'IEEE Computer Society Core', null);
  insertChat.run('dm', 'Rahul Verma', null);
  insertChat.run('dm', 'Priya Nair', null);

  const insertMember = db.prepare('INSERT INTO chat_members (chat_id, user_id) VALUES (?, ?)');
  [1, 2, 3, 4].forEach((uid) => insertMember.run(1, uid));
  [1, 3, 4].forEach((uid) => insertMember.run(2, uid));
  [1, 2].forEach((uid) => insertMember.run(3, uid));
  [1, 3].forEach((uid) => insertMember.run(4, uid));

  const insertMsg = db.prepare('INSERT INTO messages (chat_id, sender_id, content, reply_to_text, reactions_json) VALUES (?, ?, ?, ?, ?)');
  insertMsg.run(1, 4, 'Welcome to Buildathon 6.0! Mentors will be stationed at Anna Auditorium Zone B.', '', JSON.stringify({ '🔥': 8, '🙌': 5 }));
  insertMsg.run(1, 2, 'Can we submit a React Native + Node.js campus super-app?', 'Welcome to Buildathon 6.0!', JSON.stringify({ '❤️': 4 }));
  insertMsg.run(1, 1, 'Yes! Priya and I already have the Figma 3D & motion tokens ready.', '', JSON.stringify({ '🚀': 6 }));
  insertMsg.run(3, 2, 'Bro we are both free 2:00–4:00 PM today! Wanna grab coffee near SJT?', '', JSON.stringify({ '☕': 2 }));
  insertMsg.run(4, 3, 'Hey Arjun, pushed the updated Campus OS animations to Figma!', '', JSON.stringify({ '✨': 3 }));

  // Gym Applications
  const insertGym = db.prepare('INSERT INTO gym_applications (user_id, slot, plan, medical_ack, receipt_ref, status, qr_token) VALUES (?, ?, ?, ?, ?, ?, ?)');
  insertGym.run(1, 'Morning (6:00–7:30 AM)', 'Semester Pass (₹3,600)', 1, 'UPI-VIT-998124', 'approved', 'GYM-VIT-24BCE1042');
  insertGym.run(2, 'Evening (5:30–7:00 PM)', 'Monthly Pass (₹800)', 1, 'UPI-VIT-774102', 'pending', null);

  // Anonymous Confessions (Accountable Anonymity!)
  const insertConf = db.prepare('INSERT INTO confessions (author_encrypted, content, tag, status, reactions_json) VALUES (?, ?, ?, ?, ?)');
  insertConf.run(encryptAuthorId(2), 'To the person in SJT 308 wearing the lavender hoodie who lent me a charger during Machine Learning — you saved my whole quiz!', 'crush', 'approved', JSON.stringify({ heart: 42, relatable: 18, wholesome: 31 }));
  insertConf.run(encryptAuthorId(3), 'Nothing beats walking across campus past Anna Auditorium at 6 PM right after finishing a lab submission with friends.', 'wholesome', 'approved', JSON.stringify({ heart: 29, relatable: 54, wholesome: 48 }));
  insertConf.run(encryptAuthorId(1), 'Hot take: FFCS slot registration at 8 AM needs its own Olympic sport medal.', 'campus', 'approved', JSON.stringify({ heart: 19, relatable: 93, wholesome: 12 }));

  db.prepare('INSERT INTO confession_replies (confession_id, author_encrypted, content) VALUES (?, ?, ?)').run(1, encryptAuthorId(3), 'That was literally so sweet, hope they see this!');
  db.prepare('INSERT INTO confession_replies (confession_id, author_encrypted, content) VALUES (?, ?, ?)').run(3, encryptAuthorId(2), 'Waitlist anxiety is real every semester.');

  // Feedback & Upvote Board
  const insertFb = db.prepare('INSERT INTO feedback (user_id, category, title, description, upvoted_by_json, status) VALUES (?, ?, ?, ?, ?, ?)');
  insertFb.run(1, 'Feature Request', 'Dark Mode for Late-Night Timetable Checks', 'Add an OLED dark theme toggle synced with campus schedule.', JSON.stringify([1, 2, 3, 4]), 'planned');
  insertFb.run(2, 'Campus Service', 'Live Shuttle Bus Tracker on Home Screen', 'Show shuttle ETA between SJT, PRP, and Hostel blocks.', JSON.stringify([1, 2, 3]), 'under_review');
  insertFb.run(3, 'Bug Report', 'Add ICS Calendar Export for FFCS', 'Allow 1-tap export of selected FFCS slots to Google Calendar.', JSON.stringify([2, 3]), 'in_progress');

  // Seed one open safety report for Moderator queue showcase
  db.prepare('INSERT INTO reports (reporter_id, target_type, target_id, reason, details, status) VALUES (?, ?, ?, ?, ?, ?)').run(
    2, 'confession', 3, 'Spam', 'Checking moderation triage queue workflow.', 'open'
  );
}
