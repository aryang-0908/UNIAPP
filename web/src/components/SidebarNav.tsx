import { useState } from "react";
import {
  GraduationCap,
  Heart,
  Home,
  LayoutGrid,
  LogOut,
  Moon,
  PanelLeftClose,
  PanelLeftOpen,
  Sun,
  User,
  Users,
} from "lucide-react";
import type { UserProfile } from "../api/client";
import { useTheme } from "./ThemeProvider";

export type TabKey = "home" | "community" | "confess" | "services" | "profile";

const NAV_ITEMS: Array<{ key: TabKey; label: string; code: string; Icon: any }> = [
  { key: "home", label: "Command Home", code: "CMD", Icon: Home },
  { key: "community", label: "FFCS & Events", code: "ACA", Icon: Users },
  { key: "confess", label: "Confessions", code: "ANO", Icon: Heart },
  { key: "services", label: "Campus Services", code: "SRV", Icon: LayoutGrid },
  { key: "profile", label: "Identity & Mod", code: "IDN", Icon: User },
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
  const [collapsed, setCollapsed] = useState(false);
  const { theme, toggle } = useTheme();
  const initials = user.name
    .split(" ")
    .map((p) => p[0])
    .join("")
    .slice(0, 2);

  return (
    <>
      <aside
        className={`hidden md:flex md:flex-col shrink-0 bg-surface border-r border-border h-screen sticky top-0 transition-all duration-300 justify-between ${
          collapsed ? "w-[76px] p-3" : "w-[252px] p-4"
        }`}
      >
        <div className="space-y-6">
          <div className={`flex items-center ${collapsed ? "justify-center" : "justify-between"} gap-2`}>
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-9 h-9 rounded-xl bg-ink flex items-center justify-center shrink-0 shadow-sm">
                <GraduationCap className="w-4.5 h-4.5 text-accent" />
              </div>
              {!collapsed && (
                <div className="min-w-0">
                  <p className="font-display text-[19px] leading-tight text-ink tracking-tight">
                    Pulse<span className="text-accent">.</span>
                  </p>
                  <p className="font-telemetry text-[10px] text-ink-3 tracking-[0.18em]">
                    CAMPUS COMMAND OS
                  </p>
                </div>
              )}
            </div>
            {!collapsed && (
              <button
                onClick={() => setCollapsed(true)}
                title="Collapse rail"
                className="cmd-btn cmd-btn-ghost !p-1.5"
                aria-label="Collapse sidebar"
              >
                <PanelLeftClose className="w-4 h-4" />
              </button>
            )}
          </div>

          {collapsed && (
            <button
              onClick={() => setCollapsed(false)}
              title="Expand rail"
              className="w-full py-2 rounded-lg flex items-center justify-center text-ink-3 hover:text-ink hover:bg-surface-2 transition"
              aria-label="Expand sidebar"
            >
              <PanelLeftOpen className="w-4 h-4" />
            </button>
          )}

          <nav className="space-y-1">
            {!collapsed && <p className="label-caps px-3 pb-2">Modules</p>}
            {NAV_ITEMS.map(({ key, label, code, Icon }) => {
              const active = activeTab === key;
              return (
                <button
                  key={key}
                  onClick={() => onSelect(key)}
                  title={collapsed ? label : undefined}
                  className={`relative w-full flex items-center ${
                    collapsed ? "justify-center px-0 py-2.5" : "gap-3 px-3 py-2.5"
                  } rounded-lg text-left transition group ${
                    active
                      ? "bg-surface-2 text-ink border border-border-strong"
                      : "text-ink-2 hover:bg-surface-2 hover:text-ink border border-transparent"
                  }`}
                >
                  {active && (
                    <span className="absolute left-0 top-2 bottom-2 w-[3px] rounded-r bg-accent" />
                  )}
                  <Icon className={`w-4 h-4 shrink-0 ${active ? "text-accent" : ""}`} />
                  {!collapsed && (
                    <div className="flex-1 min-w-0 flex items-center justify-between gap-2">
                      <span className={`text-[13px] truncate ${active ? "font-semibold" : "font-medium"}`}>
                        {label}
                      </span>
                      {key === "services" && unreadBadge > 0 ? (
                        <span className="font-telemetry px-1.5 py-0.5 text-[10px] font-bold rounded-full bg-danger text-white">
                          {unreadBadge}
                        </span>
                      ) : (
                        <span className="font-telemetry text-[10px] text-ink-3 opacity-0 group-hover:opacity-100 transition">
                          {code}
                        </span>
                      )}
                    </div>
                  )}
                </button>
              );
            })}
          </nav>
        </div>

        <div className="pt-3 border-t border-border space-y-2">
          <button
            onClick={toggle}
            className={`w-full flex items-center ${
              collapsed ? "justify-center" : "justify-between px-3"
            } py-2 rounded-lg text-ink-2 hover:bg-surface-2 hover:text-ink transition`}
            aria-label="Toggle theme"
          >
            <div className="flex items-center gap-2.5">
              {theme === "dark" ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
              {!collapsed && (
                <span className="text-[13px] font-medium">
                  {theme === "dark" ? "Light mode" : "Dark mode"}
                </span>
              )}
            </div>
            {!collapsed && (
              <span className="font-telemetry text-[10px] text-ink-3">
                {theme === "dark" ? "◐" : "◑"}
              </span>
            )}
          </button>

          {collapsed ? (
            <button
              onClick={onLogout}
              title="Sign out"
              className="w-full py-2 rounded-lg flex items-center justify-center text-danger hover:bg-surface-2"
              aria-label="Sign out"
            >
              <LogOut className="w-4 h-4" />
            </button>
          ) : (
            <div className="p-2.5 rounded-xl bg-surface-2 border border-border flex items-center gap-2.5">
              <div
                className="w-8 h-8 rounded-lg flex items-center justify-center text-white font-bold text-xs shrink-0"
                style={{ backgroundColor: user.avatarColor }}
              >
                {initials}
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-xs font-semibold text-ink truncate">{user.name}</p>
                <p className="font-telemetry text-[10px] text-accent truncate">
                  {user.regNo} • {user.role.replace("_", " ").toUpperCase()}
                </p>
              </div>
              <button
                onClick={onLogout}
                title="Sign out"
                className="p-1.5 rounded-md text-ink-3 hover:text-danger hover:bg-surface transition"
                aria-label="Sign out"
              >
                <LogOut className="w-3.5 h-3.5" />
              </button>
            </div>
          )}
        </div>
      </aside>

      <nav className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-surface/95 backdrop-blur-xl border-t border-border px-2 pt-2 pb-[calc(0.5rem+env(safe-area-inset-bottom))] flex items-center justify-around">
        {NAV_ITEMS.map(({ key, label, Icon }) => {
          const active = activeTab === key;
          return (
            <button
              key={key}
              onClick={() => onSelect(key)}
              className="flex flex-col items-center gap-1 px-2 py-1 relative"
            >
              <div
                className={`relative px-2.5 py-1.5 rounded-lg transition ${
                  active ? "bg-ink text-accent" : "text-ink-3"
                }`}
              >
                <Icon className="w-4 h-4" />
                {key === "services" && unreadBadge > 0 && (
                  <span className="absolute -top-1 -right-1 w-3.5 h-3.5 rounded-full bg-danger text-white text-[9px] font-bold flex items-center justify-center">
                    {unreadBadge}
                  </span>
                )}
              </div>
              <span
                className={`text-[10px] ${active ? "font-bold text-ink" : "font-medium text-ink-3"}`}
              >
                {label.split(" ")[0]}
              </span>
            </button>
          );
        })}
      </nav>
    </>
  );
}
