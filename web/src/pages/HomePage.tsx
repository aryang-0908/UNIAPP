import { useEffect, useState } from 'react';
import { motion } from 'motion/react';
import { ArrowRight, Bell, Calendar, Clock, MessageCircle, Radio, Search, Sparkles, X } from 'lucide-react';
import { apiRequest, UserProfile } from '../api/client';
import { AnimatedEntrance, Floating3DCard, TextStagger } from '../components/MotionPrimitives';

interface HomeDashboardData {
  nextClass: {
    slot: string;
    course: string;
    timeLabel: string;
    venue: string;
    secondsRemaining: number;
    friendsInClass: number;
  };
  counts: { events: number; lostFound: number; messages: number; freeSlots: number };
  featuredHackathon: { id: number; title: string; venue: string; clubName: string; goingCount: number } | null;
  commonFreeSlot: { label: string; members: string[] } | null;
  announcements: Array<{ id: number; club_name: string; message: string; severity: string }>;
}

function formatCountdown(totalSec: number) {
  const s = Math.max(0, totalSec);
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  return [h, m, sec].map((n) => String(n).padStart(2, '0')).join(':');
}

export function HomePage({
  user,
  onNavigate,
}: {
  user: UserProfile;
  onNavigate: (dest: { tab: 'community' | 'confess' | 'services' | 'profile'; sub?: string }) => void;
}) {
  const [data, setData] = useState<HomeDashboardData | null>(null);
  const [secondsLeft, setSecondsLeft] = useState(5076);
  const [notifOpen, setNotifOpen] = useState(false);
  const [customizeOpen, setCustomizeOpen] = useState(false);
  const [visibleTiles, setVisibleTiles] = useState({
    events: true,
    freeSlots: true,
    lostFound: true,
    messages: true,
  });

  useEffect(() => {
    apiRequest<HomeDashboardData>('/dashboard')
      .then((res) => {
        setData(res);
        setSecondsLeft(res.nextClass.secondsRemaining);
      })
      .catch(() => {});
  }, [user.id]);

  useEffect(() => {
    const t = setInterval(() => setSecondsLeft((p) => (p > 0 ? p - 1 : 0)), 1000);
    return () => clearInterval(t);
  }, []);

  const firstName = user.name.split(' ')[0];

  const tiles = [
    {
      key: 'events' as const,
      title: 'Events',
      subtitle: `${data?.counts.events ?? 12} this week`,
      bg: 'bg-[#EDE9FE]',
      fg: 'text-[#6C5CE7]',
      Icon: Calendar,
      onClick: () => onNavigate({ tab: 'community', sub: 'events' }),
    },
    {
      key: 'freeSlots' as const,
      title: 'Free slots',
      subtitle: `${data?.counts.freeSlots ?? 6} matches`,
      bg: 'bg-[#D1FAE5]',
      fg: 'text-[#10B981]',
      Icon: Clock,
      onClick: () => onNavigate({ tab: 'community', sub: 'ffcs' }),
    },
    {
      key: 'lostFound' as const,
      title: 'Lost & found',
      subtitle: `${data?.counts.lostFound ?? 3} near you`,
      bg: 'bg-[#FFEDD5]',
      fg: 'text-[#F97316]',
      Icon: Search,
      onClick: () => onNavigate({ tab: 'services', sub: 'lost' }),
    },
    {
      key: 'messages' as const,
      title: 'Messages',
      subtitle: `${data?.counts.messages ?? 6} unread`,
      bg: 'bg-[#DBEAFE]',
      fg: 'text-[#3B82F6]',
      Icon: MessageCircle,
      onClick: () => onNavigate({ tab: 'services', sub: 'chat' }),
    },
  ].filter((t) => visibleTiles[t.key]);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between gap-4">
        <div>
          <p className="text-[11px] font-bold tracking-widest text-[#94A3B8] uppercase">TUESDAY, 22 APRIL</p>
          <h1 className="text-2xl md:text-3xl font-extrabold text-[#0F172A] tracking-tight">
            <TextStagger text={`Good morning, ${firstName}`} staggerSec={0.125} durationSec={0.26} distance={12} />
          </h1>
        </div>
        <button
          onClick={() => setNotifOpen(true)}
          className="relative w-11 h-11 rounded-full bg-white border border-[#E5E7F0] flex items-center justify-center shadow-xs hover:border-[#6C5CE7] transition"
        >
          <Bell className="w-5 h-5 text-[#0F172A]" />
          {(data?.announcements?.length ?? 0) > 0 && (
            <span className="absolute top-2.5 right-2.5 w-2.5 h-2.5 rounded-full bg-[#6C5CE7]" />
          )}
        </button>
      </div>

      {/* Bento Top Grid: 3D Hero Card + Quick Access */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        <Floating3DCard mode="settle" className="lg:col-span-6">
          <div className="h-full bg-[#0F172A] rounded-3xl p-6 md:p-7 text-white shadow-[0_18px_36px_rgba(15,23,42,0.22)] flex flex-col justify-between gap-5">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold tracking-widest text-[#94A3B8] uppercase">
                YOUR NEXT CLASS
              </span>
              <motion.span
                animate={{ scale: [1, 1.05, 1] }}
                transition={{ duration: 2.2, repeat: Infinity, ease: 'easeInOut' }}
                className="font-mono-timer text-sm font-bold text-[#10B981] bg-[#1E293B] px-3.5 py-1.5 rounded-full"
              >
                {formatCountdown(secondsLeft)}
              </motion.span>
            </div>

            <div>
              <h2 className="text-2xl md:text-3xl font-bold tracking-tight">
                {data?.nextClass.course || 'Machine Learning'}
              </h2>
              <p className="text-sm text-[#94A3B8] mt-1">
                {data?.nextClass.timeLabel || '10:00 AM – 11:30 AM'} • {data?.nextClass.venue || 'SJT 308'}
              </p>
            </div>

            <div className="flex items-center justify-between pt-2">
              <span className="px-3 py-1 rounded-full bg-[#D1FAE5] text-[#10B981] text-xs font-bold">
                {data?.nextClass.friendsInClass ?? 3} friends in class
              </span>
              <button
                onClick={() => onNavigate({ tab: 'community', sub: 'ffcs' })}
                className="inline-flex items-center gap-1.5 text-sm font-semibold text-white hover:text-[#10B981] transition"
              >
                View timetable <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </Floating3DCard>

        <div className="lg:col-span-6 flex flex-col justify-between gap-3">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-[#0F172A]">Quick Access</h2>
            <button
              onClick={() => setCustomizeOpen(true)}
              className="text-xs font-semibold text-[#6C5CE7] hover:underline"
            >
              Customize
            </button>
          </div>
          <div className="grid grid-cols-2 gap-3.5 flex-1">
            {tiles.map((tile, idx) => {
              const IconComp = tile.Icon;
              return (
                <AnimatedEntrance key={tile.key} delay={0.1 + idx * 0.075} duration={0.34}>
                  <button
                    onClick={tile.onClick}
                    className="w-full h-full text-left bg-white rounded-2xl border border-[#E5E7F0] p-4 shadow-xs hover:border-[#6C5CE7] hover:-translate-y-0.5 transition flex flex-col justify-between gap-3"
                  >
                    <div className={`w-10 h-10 rounded-xl ${tile.bg} ${tile.fg} flex items-center justify-center`}>
                      <IconComp className="w-5 h-5" />
                    </div>
                    <div>
                      <p className="font-bold text-base text-[#0F172A]">{tile.title}</p>
                      <p className="text-xs font-medium text-[#475569]">{tile.subtitle}</p>
                    </div>
                  </button>
                </AnimatedEntrance>
              );
            })}
          </div>
        </div>
      </div>

      {/* Campus Pulse */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-bold text-[#0F172A]">Campus Pulse</h2>
          <button
            onClick={() => onNavigate({ tab: 'community', sub: 'hackathons' })}
            className="text-xs font-semibold text-[#6C5CE7] hover:underline"
          >
            See all
          </button>
        </div>

        {data?.announcements?.[0] && (
          <AnimatedEntrance delay={0.28}>
            <button
              onClick={() => onNavigate({ tab: 'services', sub: 'polls' })}
              className="w-full text-left bg-[#FFE4E6] border border-[#FECDD3] rounded-2xl p-4 hover:opacity-95 transition"
            >
              <div className="flex items-center gap-2 text-[11px] font-bold tracking-wider text-[#F43F5E]">
                <Radio className="w-4 h-4" />
                LIVE EVENT MODE • {data.announcements[0].club_name}
              </div>
              <p className="text-sm font-semibold text-[#0F172A] mt-1">{data.announcements[0].message}</p>
            </button>
          </AnimatedEntrance>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <AnimatedEntrance delay={0.34}>
            <button
              onClick={() => onNavigate({ tab: 'community', sub: 'hackathons' })}
              className="w-full text-left bg-white rounded-2xl border border-[#E5E7F0] p-5 shadow-xs hover:border-[#6C5CE7] transition space-y-2"
            >
              <span className="inline-block px-2.5 py-0.5 rounded-full bg-[#EDE9FE] text-[#6C5CE7] text-[10px] font-bold tracking-wider">
                HACKATHON
              </span>
              <p className="font-bold text-base text-[#0F172A]">
                {data?.featuredHackathon?.title || 'Buildathon 6.0'}
              </p>
              <p className="text-xs font-medium text-[#475569]">
                24 APR • {data?.featuredHackathon?.venue || 'Anna Auditorium'} •{' '}
                {data?.featuredHackathon?.goingCount ?? 248} students going
              </p>
            </button>
          </AnimatedEntrance>

          <AnimatedEntrance delay={0.42}>
            <button
              onClick={() => onNavigate({ tab: 'community', sub: 'ffcs' })}
              className="w-full text-left bg-white rounded-2xl border border-[#E5E7F0] p-5 shadow-xs hover:border-[#10B981] transition space-y-2"
            >
              <span className="inline-block px-2.5 py-0.5 rounded-full bg-[#D1FAE5] text-[#10B981] text-[10px] font-bold tracking-wider">
                COMMON FREE SLOT
              </span>
              <p className="font-bold text-base text-[#0F172A]">
                You, {(data?.commonFreeSlot?.members || ['Arjun', 'Rahul', 'Priya']).slice(1, 3).join(' & ')}
              </p>
              <p className="text-xs font-medium text-[#475569]">
                {data?.commonFreeSlot?.label || 'Tue • 2:00–4:00 PM'} • Free between slots
              </p>
            </button>
          </AnimatedEntrance>
        </div>
      </div>

      {/* Live Alerts Modal */}
      {notifOpen && (
        <div className="fixed inset-0 z-50 bg-[#0F172A]/50 flex items-center justify-center p-4">
          <div className="w-full max-w-md bg-white rounded-3xl p-6 space-y-3 shadow-2xl">
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-base text-[#0F172A]">Live Campus Alerts</h3>
              <button onClick={() => setNotifOpen(false)}>
                <X className="w-5 h-5 text-[#475569]" />
              </button>
            </div>
            {(data?.announcements || []).map((a) => (
              <div key={a.id} className="bg-[#F6F7FB] p-3.5 rounded-xl space-y-1">
                <p className="text-xs font-bold text-[#6C5CE7]">{a.club_name}</p>
                <p className="text-sm font-medium text-[#0F172A]">{a.message}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Customize Quick Access Modal */}
      {customizeOpen && (
        <div className="fixed inset-0 z-50 bg-[#0F172A]/50 flex items-center justify-center p-4">
          <div className="w-full max-w-md bg-white rounded-3xl p-6 space-y-3 shadow-2xl">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-[#6C5CE7]" />
                <h3 className="font-bold text-base text-[#0F172A]">Customize Quick Access</h3>
              </div>
              <button onClick={() => setCustomizeOpen(false)}>
                <X className="w-5 h-5 text-[#475569]" />
              </button>
            </div>
            {(
              [
                ['events', 'Events & Registrations'],
                ['freeSlots', 'FFCS Free Slots'],
                ['lostFound', 'Lost & Found'],
                ['messages', 'Campus Messages'],
              ] as const
            ).map(([k, label]) => (
              <button
                key={k}
                onClick={() => setVisibleTiles((p) => ({ ...p, [k]: !p[k] }))}
                className="w-full flex items-center justify-between py-2.5 border-b border-[#E5E7F0] text-sm font-semibold"
              >
                <span>{label}</span>
                <span
                  className={`px-3 py-1 rounded-full text-xs font-bold ${
                    visibleTiles[k] ? 'bg-[#D1FAE5] text-[#10B981]' : 'bg-[#F6F7FB] text-[#475569]'
                  }`}
                >
                  {visibleTiles[k] ? 'Shown' : 'Hidden'}
                </span>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
