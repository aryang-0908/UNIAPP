import { useEffect, useState } from "react";
import { apiRequest, getAuthToken, setAuthToken, type UserProfile } from "./api/client";
import { SidebarNav, type TabKey } from "./components/SidebarNav";
import { TelemetryDock } from "./components/TelemetryDock";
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

  if (booting) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-canvas">
        <div className="flex flex-col items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-ink flex items-center justify-center">
            <div className="w-3 h-3 rounded-full bg-accent animate-pulse" />
          </div>
          <p className="font-telemetry text-[11px] font-semibold text-ink-3 tracking-[0.2em]">
            INITIALIZING PULSE OS
          </p>
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <LoginPage
        onAuthenticated={(token, nextUser) => {
          setAuthToken(token);
          setUser(nextUser);
          setActiveTab("home");
        }}
      />
    );
  }

  const navigate = (tab: TabKey, sub?: string) => {
    if (tab === "community" && sub) setCommunitySub(sub);
    if (tab === "services" && sub) setServicesSub(sub);
    if (tab !== "services") setTargetChatId(null);
    setActiveTab(tab);
  };

  return (
    <div className="min-h-screen bg-canvas flex flex-col md:flex-row">
      <SidebarNav
        activeTab={activeTab}
        onSelect={(tab) => navigate(tab)}
        user={user}
        onLogout={() => {
          setAuthToken(null);
          setUser(null);
        }}
      />

      <div className="flex-1 min-w-0 max-w-[1600px] mx-auto w-full p-4 md:p-8 pb-24 md:pb-10 flex flex-col xl:flex-row gap-6 items-start">
        <main className="flex-1 min-w-0 w-full">
          {activeTab === "home" && <HomePage user={user} onNavigate={({ tab, sub }) => navigate(tab, sub)} />}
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
            <ServicesPage user={user} initialSub={servicesSub} initialChatId={targetChatId} />
          )}
          {activeTab === "profile" && <ProfilePage user={user} onUserUpdated={setUser} />}
        </main>
        <TelemetryDock user={user} onNavigate={navigate} />
      </div>
    </div>
  );
}
