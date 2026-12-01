import { useEffect, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { apiRequest, getAuthToken, setAuthToken, type UserProfile } from "./api/client";
import { AsciiBackgroundCanvas } from "./components/AsciiBackgroundCanvas";
import { MobileBottomNav, MobileTopBar, type TabKey } from "./components/SidebarNav";
import { LoginPage } from "./pages/LoginPage";
import { HomePage } from "./pages/HomePage";
import { CommunityPage } from "./pages/CommunityPage";
import { ConfessionsPage } from "./pages/ConfessionsPage";
import { ServicesPage } from "./pages/ServicesPage";
import { ProfilePage } from "./pages/ProfilePage";

export default function App() {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [booting, setBooting] = useState<boolean>(Boolean(getAuthToken()));
  const [activeTab, setActiveTab] = useState<TabKey>("home");
  const [communitySub, setCommunitySub] = useState("ffcs");
  const [servicesSub, setServicesSub] = useState("lost");
  const [targetChatId, setTargetChatId] = useState<number | null>(null);
  const [unreadCount, setUnreadCount] = useState(0);
  const reduced = useReducedMotion();

  useEffect(() => {
    if (!getAuthToken()) {
      setBooting(false);
      return;
    }
    apiRequest<{ user: UserProfile }>("/auth/me")
      .then((res) => setUser(res.user))
      .catch(() => setAuthToken(null))
      .finally(() => setBooting(false));
  }, []);

  useEffect(() => {
    if (!user) return;
    apiRequest<any>("/dashboard")
      .then((res) => setUnreadCount(res?.counts?.messages ?? 0))
      .catch(() => {});
  }, [user]);

  const navigate = (tab: TabKey, sub?: string) => {
    if (tab === "community" && sub) setCommunitySub(sub);
    if (tab === "services" && sub) setServicesSub(sub);
    if (tab !== "services") setTargetChatId(null);
    setActiveTab(tab);
    window.scrollTo({ top: 0, behavior: reduced ? "auto" : "smooth" });
  };

  return (
    <div className="min-h-screen w-full bg-canvas relative">
      <AsciiBackgroundCanvas />

      <div className="relative z-10 min-h-screen w-full">
        {booting ? (
          <div className="min-h-screen flex items-center justify-center">
            <p className="font-telemetry text-xs text-ink-2">Loading schedule</p>
          </div>
        ) : !user ? (
          <LoginPage
            onAuthenticated={(token, nextUser) => {
              setAuthToken(token);
              setUser(nextUser);
              setActiveTab("home");
            }}
          />
        ) : (
          <div className="max-w-[560px] mx-auto min-h-screen flex flex-col sm:border-x sm:border-border bg-canvas/85">
            <MobileTopBar
              user={user}
              onOpenProfile={() => navigate("profile")}
              onLogout={() => {
                setAuthToken(null);
                setUser(null);
              }}
            />

            <main className="flex-1 px-4 py-6">
              <AnimatePresence mode="wait">
                <motion.div
                  key={activeTab}
                  initial={reduced ? { opacity: 1 } : { opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={reduced ? { opacity: 1 } : { opacity: 0, y: -4 }}
                  transition={
                    reduced ? { duration: 0 } : { duration: 0.18, ease: [0.22, 1, 0.36, 1] }
                  }
                >
                  {activeTab === "home" && (
                    <HomePage user={user} onNavigate={({ tab, sub }) => navigate(tab, sub)} />
                  )}
                  {activeTab === "community" && (
                    <CommunityPage
                      user={user}
                      initialSub={communitySub}
                      onOpenChat={(chatId) => {
                        setTargetChatId(chatId);
                        setServicesSub("chat");
                        setActiveTab("services");
                      }}
                    />
                  )}
                  {activeTab === "confess" && <ConfessionsPage />}
                  {activeTab === "services" && (
                    <ServicesPage
                      user={user}
                      initialSub={servicesSub}
                      initialChatId={targetChatId}
                    />
                  )}
                  {activeTab === "profile" && <ProfilePage user={user} onUserUpdated={setUser} />}
                </motion.div>
              </AnimatePresence>
            </main>

            <MobileBottomNav
              activeTab={activeTab}
              onSelect={(tab) => navigate(tab)}
              unreadBadge={unreadCount}
            />
          </div>
        )}
      </div>
    </div>
  );
}
