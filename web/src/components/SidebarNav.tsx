import { motion } from "motion/react";
import {
  Calendar,
  GraduationCap,
  Heart,
  Home,
  LayoutGrid,
  LogOut,
  Moon,
  Sun,
  User,
} from "lucide-react";
import type { UserProfile } from "../api/client";
import { AsciiPulse } from "./MotionPrimitives";
import { useTheme } from "./ThemeProvider";

export type TabKey = "home" | "community" | "confess" | "services" | "profile";

const NAV_ITEMS: Array<{ key: TabKey; label: string; Icon: any }> = [
  { key: "home", label: "Home", Icon: Home },
  { key: "community", label: "Schedule", Icon: Calendar },
  { key: "confess", label: "Confess", Icon: Heart },
  { key: "services", label: "Services", Icon: LayoutGrid },
  { key: "profile", label: "Profile", Icon: User },
];

export function MobileTopBar({
  user,
  onOpenProfile,
  onLogout,
}: {
  user: UserProfile;
  onOpenProfile: () => void;
  onLogout: () => void;
}) {
  const { theme, toggle } = useTheme();
  const initials = user.name
    .split(" ")
    .map((p) => p[0])
    .join("")
    .slice(0, 2);

  return (
    <header className="sticky top-0 z-20 bg-surface border-b border-border px-4 h-14 flex items-center justify-between gap-3">
      <div className="flex items-center gap-2 min-w-0">
        <GraduationCap className="w-4 h-4 text-accent shrink-0" strokeWidth={1.5} />
        <span className="text-base font-medium text-ink tracking-tight">Pulse</span>
        <AsciiPulse className="text-[11px] text-accent ml-1" />
      </div>

      <div className="flex items-center gap-2">
        <button
          onClick={toggle}
          className="w-9 h-9 rounded-lg border border-border bg-surface-2 flex items-center justify-center text-ink-2 hover:text-ink transition-colors"
          aria-label="Toggle theme"
          title={theme === "dark" ? "Light theme" : "Dark theme"}
        >
          {theme === "dark" ? (
            <Sun className="w-4 h-4" strokeWidth={1.5} />
          ) : (
            <Moon className="w-4 h-4" strokeWidth={1.5} />
          )}
        </button>

        <button
          onClick={onOpenProfile}
          className="h-9 pl-1.5 pr-3 rounded-lg border border-border bg-surface-2 flex items-center gap-2 hover:border-border-strong transition-colors"
          title="Open profile"
        >
          <span
            className="w-6 h-6 rounded-md flex items-center justify-center text-white text-[11px] font-medium shrink-0"
            style={{ backgroundColor: user.avatarColor }}
          >
            {initials}
          </span>
          <span className="font-telemetry text-xs text-ink">{user.regNo}</span>
        </button>

        <button
          onClick={onLogout}
          className="w-9 h-9 rounded-lg border border-border bg-surface-2 flex items-center justify-center text-ink-2 hover:text-danger transition-colors"
          aria-label="Sign out"
          title="Sign out"
        >
          <LogOut className="w-4 h-4" strokeWidth={1.5} />
        </button>
      </div>
    </header>
  );
}

export function MobileBottomNav({
  activeTab,
  onSelect,
  unreadBadge = 0,
}: {
  activeTab: TabKey;
  onSelect: (tab: TabKey) => void;
  unreadBadge?: number;
}) {
  return (
    <nav
      aria-label="Primary navigation"
      className="sticky bottom-0 z-20 bg-surface border-t border-border px-2 py-2 grid grid-cols-5 gap-1"
    >
      {NAV_ITEMS.map(({ key, label, Icon }) => {
        const active = activeTab === key;
        return (
          <button
            key={key}
            onClick={() => onSelect(key)}
            className="relative flex flex-col items-center justify-center gap-1 py-2 rounded-lg transition-colors"
          >
            {active && (
              <motion.span
                layoutId="lumina-nav-active"
                transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
                className="absolute inset-x-1 inset-y-0.5 rounded-lg bg-surface-2 border border-border -z-0"
              />
            )}
            <div className="relative z-10 flex items-center justify-center">
              <Icon
                className={`w-4 h-4 ${active ? "text-accent" : "text-ink-3"}`}
                strokeWidth={1.5}
              />
              {key === "services" && unreadBadge > 0 && (
                <span className="ml-1 font-telemetry text-[11px] text-accent">
                  {unreadBadge}
                </span>
              )}
            </div>
            <span
              className={`relative z-10 text-[11px] leading-none ${
                active ? "font-medium text-ink" : "font-normal text-ink-3"
              }`}
            >
              {label}
            </span>
          </button>
        );
      })}
    </nav>
  );
}
