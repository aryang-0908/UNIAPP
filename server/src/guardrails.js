// Domain validation, FFCS slot parsing & overlap math, and confession safety guardrails

const PUBLIC_DOMAINS = new Set([
  'gmail.com',
  'yahoo.com',
  'hotmail.com',
  'outlook.com',
  'icloud.com',
  'proton.me',
  'protonmail.com',
]);

export function isUniversityEmail(email) {
  if (!email || typeof email !== 'string') return false;
  const trimmed = email.trim().toLowerCase();
  const match = trimmed.match(/^[^\s@]+@([a-z0-9.-]+\.[a-z]{2,})$/);
  if (!match) return false;
  const domain = match[1];
  if (PUBLIC_DOMAINS.has(domain)) return false;
  return (
    domain.endsWith('.edu') ||
    domain.includes('.edu.') ||
    domain.endsWith('.ac.in') ||
    domain.endsWith('.ac.uk') ||
    domain.includes('university') ||
    domain.includes('student')
  );
}

// Canonical FFCS timetable slot blocks (Mon-Fri)
export const FFCS_CATALOG = {
  A1: {
    slot: 'A1',
    defaultCourse: 'Machine Learning',
    defaultVenue: 'SJT 308',
    sessions: [
      { day: 'Mon', start: '08:00', end: '08:50' },
      { day: 'Tue', start: '10:00', end: '11:30' },
      { day: 'Thu', start: '09:00', end: '09:50' },
    ],
  },
  B1: {
    slot: 'B1',
    defaultCourse: 'Distributed Systems',
    defaultVenue: 'SJT 402',
    sessions: [
      { day: 'Mon', start: '09:00', end: '09:50' },
      { day: 'Wed', start: '08:00', end: '08:50' },
      { day: 'Fri', start: '10:00', end: '10:50' },
    ],
  },
  C1: {
    slot: 'C1',
    defaultCourse: 'Compiler Design',
    defaultVenue: 'PRP 214',
    sessions: [
      { day: 'Mon', start: '10:00', end: '10:50' },
      { day: 'Thu', start: '08:00', end: '08:50' },
      { day: 'Fri', start: '11:00', end: '11:50' },
    ],
  },
  D1: {
    slot: 'D1',
    defaultCourse: 'Cloud Computing',
    defaultVenue: 'SJT 504',
    sessions: [
      { day: 'Tue', start: '08:00', end: '08:50' },
      { day: 'Thu', start: '10:00', end: '10:50' },
      { day: 'Fri', start: '09:00', end: '09:50' },
    ],
  },
  E1: {
    slot: 'E1',
    defaultCourse: 'Natural Language Processing',
    defaultVenue: 'TT 302',
    sessions: [
      { day: 'Tue', start: '09:00', end: '09:50' },
      { day: 'Wed', start: '10:00', end: '10:50' },
      { day: 'Fri', start: '12:00', end: '12:50' },
    ],
  },
  F1: {
    slot: 'F1',
    defaultCourse: 'Computer Networks',
    defaultVenue: 'PRP 109',
    sessions: [
      { day: 'Mon', start: '11:00', end: '11:50' },
      { day: 'Wed', start: '09:00', end: '09:50' },
      { day: 'Thu', start: '11:00', end: '11:50' },
    ],
  },
  G1: {
    slot: 'G1',
    defaultCourse: 'Software Engineering',
    defaultVenue: 'TT 412',
    sessions: [
      { day: 'Tue', start: '12:00', end: '12:50' },
      { day: 'Wed', start: '11:00', end: '11:50' },
    ],
  },
  TA1: {
    slot: 'TA1',
    defaultCourse: 'Linear Algebra Tutorial',
    defaultVenue: 'SJT 211',
    sessions: [{ day: 'Thu', start: '12:00', end: '12:50' }],
  },
  'L11+L12': {
    slot: 'L11+L12',
    defaultCourse: 'Networks Lab',
    defaultVenue: 'SJT 218 Lab',
    sessions: [{ day: 'Mon', start: '14:00', end: '16:00' }],
  },
  'L31+L32': {
    slot: 'L31+L32',
    defaultCourse: 'Deep Learning Lab',
    defaultVenue: 'PRP 320 Lab',
    sessions: [{ day: 'Wed', start: '14:00', end: '16:00' }],
  },
  'L43+L44': {
    slot: 'L43+L44',
    defaultCourse: 'Cloud Architecture Lab',
    defaultVenue: 'SJT 420 Lab',
    sessions: [{ day: 'Thu', start: '14:00', end: '16:00' }],
  },
  'L51+L52': {
    slot: 'L51+L52',
    defaultCourse: 'UI/UX Prototyping Studio',
    defaultVenue: 'TT 108 Lab',
    sessions: [{ day: 'Fri', start: '14:00', end: '16:00' }],
  },
};

const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'];
const HOURS = [
  { start: '08:00', end: '09:00', label: '8:00–9:00 AM' },
  { start: '09:00', end: '10:00', label: '9:00–10:00 AM' },
  { start: '10:00', end: '11:30', label: '10:00–11:30 AM' },
  { start: '11:30', end: '13:00', label: '11:30 AM–1:00 PM' },
  { start: '14:00', end: '16:00', label: '2:00–4:00 PM' },
  { start: '16:00', end: '18:00', label: '4:00–6:00 PM' },
];

export function parseFfcsInput(rawText) {
  if (!rawText || typeof rawText !== 'string') return [];
  const stripped = rawText.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
  const tokenRegex = /\b(L\d+\+L\d+|T[A-G][12]|[A-G][12])\b/gi;
  const seen = new Set();
  const parsed = [];
  let match;

  while ((match = tokenRegex.exec(stripped)) !== null) {
    const code = match[1].toUpperCase();
    if (seen.has(code)) continue;
    seen.add(code);

    const catalog = FFCS_CATALOG[code];
    // Look ahead slightly in text for venue like "SJT 308" or "PRP 214"
    const tail = stripped.slice(match.index, match.index + 90);
    const venueMatch = tail.match(/\b(SJT|PRP|TT|MB|SMV|CDMM|GDN)\s*-?\s*\d{3}[A-Z]?\b/i);
    const courseMatch = tail.match(/(?:[-–|:]\s*)([A-Za-z][A-Za-z0-9\s&/]{3,34})/);

    parsed.push({
      slot: code,
      course: courseMatch?.[1]?.trim() || catalog?.defaultCourse || `Course ${code}`,
      venue: venueMatch ? venueMatch[0].toUpperCase().replace(/\s+/, ' ') : catalog?.defaultVenue || 'SJT 301',
      sessions: catalog?.sessions || [{ day: 'Mon', start: '16:00', end: '17:00' }],
    });
  }
  return parsed;
}

function overlaps(aStart, aEnd, bStart, bEnd) {
  return aStart < bEnd && bStart < aEnd;
}

export function computeTimetableMatch(currentUser, allMemberTimetables) {
  // allMemberTimetables: Array<{ userId, name, avatarColor, slots: Array<{slot, course, venue, sessions}> }>
  const freeWindows = [];

  for (const day of DAYS) {
    for (const hour of HOURS) {
      const busyUsers = [];
      for (const member of allMemberTimetables) {
        const isBusy = (member.slots || []).some((entry) => {
          const sessions = entry.sessions || FFCS_CATALOG[entry.slot]?.sessions || [];
          return sessions.some((s) => s.day === day && overlaps(s.start, s.end, hour.start, hour.end));
        });
        if (isBusy) busyUsers.push(member.name);
      }
      if (busyUsers.length === 0 && allMemberTimetables.length > 0) {
        freeWindows.push({
          day,
          start: hour.start,
          end: hour.end,
          label: `${day} • ${hour.label}`,
          members: allMemberTimetables.map((m) => m.name.split(' ')[0]),
        });
      }
    }
  }

  // Compute classmate overlaps per slot
  const slotMap = new Map();
  for (const member of allMemberTimetables) {
    for (const entry of member.slots || []) {
      const key = entry.slot;
      if (!slotMap.has(key)) {
        slotMap.set(key, {
          slot: entry.slot,
          course: entry.course,
          venue: entry.venue,
          members: [],
        });
      }
      const rec = slotMap.get(key);
      if (!rec.members.some((m) => m.userId === member.userId)) {
        rec.members.push({ userId: member.userId, name: member.name });
      }
    }
  }

  const overlapsList = [...slotMap.values()]
    .filter((item) => item.members.length > 1)
    .map((item) => ({
      ...item,
      includesSelf: item.members.some((m) => m.userId === currentUser.id),
    }));

  return { freeWindows, overlaps: overlapsList };
}

const PROFANITY_PATTERNS = [
  /\b(fuck|shit|bitch|asshole|bastard|slut|whore|kys|kill yourself)\b/i,
  /\b(idiot|loser|stupid)\s+[A-Z][a-z]+/i,
];

export function checkConfessionGuardrails(content) {
  if (!content || typeof content !== 'string' || content.trim().length < 6) {
    return { ok: false, reason: 'Confession must be at least 6 characters long.' };
  }
  if (content.length > 500) {
    return { ok: false, reason: 'Confession must be 500 characters or fewer.' };
  }
  // Block phone numbers (doxxing guardrail)
  if (/(?:\+?\d{1,3}[\s-]?)?\b\d{10}\b|\b\d{3}[-.\s]\d{3}[-.\s]\d{4}\b/.test(content)) {
    return {
      ok: false,
      reason: 'Blocked by Auto-Shield: phone numbers are not allowed to prevent doxxing.',
    };
  }
  // Block hostel/room + person callout
  if (/\b(?:room|hostel|block)\s*(?:#|no\.?)?\s*[a-z]?-?\d{2,4}\b/i.test(content)) {
    return {
      ok: false,
      reason: 'Blocked by Auto-Shield: hostel room numbers cannot be posted publicly.',
    };
  }
  for (const rx of PROFANITY_PATTERNS) {
    if (rx.test(content)) {
      return {
        ok: false,
        reason: 'Blocked by Decorum Filter: harassment or abusive language violates campus guidelines.',
      };
    }
  }
  return { ok: true };
}
