import { GraduationCap, Heart, Home, LayoutGrid, LogOut, User, Users } from 'lucide-react';
import { UserProfile } from '../api/client';

export type TabKey = 'home' | 'community' | 'confess' | 'services' | 'profile';

const NAV_ITEMS: Array<{ key: TabKey; label: string; desc: string; Icon: any }> = [
  { key: 'home', label: 'Home', desc: 'Next Class & Pulse', Icon: Home },
  { key: 'community', label: 'Community', desc: 'FFCS, Events & Hackathons', Icon: Users },
  { key: 'confess', label: 'Confessions', desc: 'Accountable Anonymity', Icon: Heart },
  { key: 'services', label: 'Services', desc: 'Lost&Found, Chat, Gym, Polls', Icon: LayoutGrid },
  { key: 'profile', label: 'Profile', desc: '3D Wallet, Portfolio & Mod', Icon: User },
];

export function SidebarNav({
  activeTab,
  onSelect,
  user,
  onLogout,
  unreadBadge = 3,
}: {
  activeTab: TabKey;
  onSelect: (tab: TabKey) => void;
  user: UserProfile;
  onLogout: () => void;
  unreadBadge?: number;
}) {
  const initials = user.name
    .split(' ')
    .map((p) => p[0])
    .join('')
    .slice(0, 2);

  return (
    <>
      {/* Desktop Left Sidebar */}
      <aside className="hidden md:flex md:flex-col md:w-68 shrink-0 bg-white border-r border-[#E5E7F0] h-screen sticky top-0 p-5 justify-between">
        <div className="space-y-6">
          <div className="flex items-center gap-3 px-1">
            <div className="w-10 h-10 rounded-xl bg-[#6C5CE7] flex items-center justify-center text-white shadow-sm">
              <GraduationCap className="w-5 h-5" />
            </div>
            <div>
              <p className="font-extrabold text-lg tracking-tight text-[#0F172A] leading-tight">PULSE</p>
              <p className="text-[11px] font-medium text-[#475569]">Campus Super-App</p>
            </div>
          </div>

          <nav className="space-y-1.5">
            {NAV_ITEMS.map(({ key, label, desc, Icon }) => {
              const active = activeTab === key;
              return (
                <button
                  key={key}
                  onClick={() => onSelect(key)}
                  className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-2xl text-left transition ${
                    active
                      ? 'bg-[#EDE9FE] text-[#6C5CE7]'
                      : 'text-[#475569] hover:bg-[#F6F7FB] hover:text-[#0F172A]'
                  }`}
                >
                  <Icon className="w-5 h-5 shrink-0" />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between">
                      <span className={`text-sm ${active ? 'font-bold' : 'font-semibold'}`}>{label}</span>
                      {key === 'services' && unreadBadge > 0 && (
                        <span className="px-1.5 py-0.5 text-[10px] font-bold rounded-full bg-[#F43F5E] text-white">
                          {unreadBadge}
                        </span>
                      )}
                    </div>
                    <p className="text-[11px] text-[#94A3B8] truncate">{desc}</p>
                  </div>
                </button>
              );
            })}
          </nav>
        </div>

        <div className="p-3.5 rounded-2xl bg-[#F6F7FB] border border-[#E5E7F0] flex items-center gap-3">
          <div
            className="w-10 h-10 rounded-full flex items-center justify-center text-white font-bold text-sm shrink-0"
            style={{ backgroundColor: user.avatarColor }}
          >
            {initials}
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-bold text-[#0F172A] truncate">{user.name}</p>
            <p className="text-[11px] font-medium text-[#475569] truncate">
              {user.regNo} • {user.role.replace('_', ' ')}
            </p>
          </div>
          <button
            onClick={onLogout}
            title="Sign out"
            className="p-2 rounded-xl text-[#F43F5E] hover:bg-[#FFE4E6] transition"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </aside>

      {/* Mobile Bottom Nav */}
      <nav className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-white border-t border-[#E5E7F0] px-2 py-2 flex items-center justify-around">
        {NAV_ITEMS.map(({ key, label, Icon }) => {
          const active = activeTab === key;
          return (
            <button
              key={key}
              onClick={() => onSelect(key)}
              className="flex flex-col items-center gap-1 px-2 py-1"
            >
              <div
                className={`relative px-3 py-1 rounded-full ${
                  active ? 'bg-[#EDE9FE] text-[#6C5CE7]' : 'text-[#94A3B8]'
                }`}
              >
                <Icon className="w-5 h-5" />
                {key === 'services' && unreadBadge > 0 && (
                  <span className="absolute -top-1 right-0.5 w-4 h-4 rounded-full bg-[#F43F5E] text-white text-[9px] font-bold flex items-center justify-center">
                    {unreadBadge}
                  </span>
                )}
              </div>
              <span className={`text-[10px] ${active ? 'font-bold text-[#6C5CE7]' : 'font-medium text-[#94A3B8]'}`}>
                {label}
              </span>
            </button>
          );
        })}
      </nav>
    </>
  );
}
