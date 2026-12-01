import { useEffect, useState } from 'react';
import { apiRequest, getAuthToken, setAuthToken, UserProfile } from './api/client';
import { SidebarNav, TabKey } from './components/SidebarNav';
import { LoginPage } from './pages/LoginPage';
import { HomePage } from './pages/HomePage';
import { CommunityPage } from './pages/CommunityPage';
import { ConfessionsPage } from './pages/ConfessionsPage';
import { ServicesPage } from './pages/ServicesPage';
import { ProfilePage } from './pages/ProfilePage';

export default function App() {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [booting, setBooting] = useState(Boolean(getAuthToken()));
  const [activeTab, setActiveTab] = useState<TabKey>('home');
  const [communitySub, setCommunitySub] = useState('ffcs');
  const [servicesSub, setServicesSub] = useState('lost');
  const [targetChatId, setTargetChatId] = useState<number | null>(null);

  useEffect(() => {
    if (!getAuthToken()) return;
    apiRequest<{ user: UserProfile }>('/auth/me')
      .then((res) => setUser(res.user))
      .catch(() => setAuthToken(null))
      .finally(() => setBooting(false));
  }, []);

  if (booting) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#F6F7FB] text-sm font-semibold text-[#475569]">
        Loading PULSE Campus OS...
      </div>
    );
  }

  if (!user) {
    return (
      <LoginPage
        onAuthenticated={(token, nextUser) => {
          setAuthToken(token);
          setUser(nextUser);
          setActiveTab('home');
        }}
      />
    );
  }

  return (
    <div className="min-h-screen bg-[#F6F7FB] flex flex-col md:flex-row">
      <SidebarNav
        activeTab={activeTab}
        onSelect={(tab) => {
          if (tab !== 'services') setTargetChatId(null);
          setActiveTab(tab);
        }}
        user={user}
        onLogout={() => {
          setAuthToken(null);
          setUser(null);
        }}
      />

      <main className="flex-1 min-w-0 p-5 md:p-8 pb-24 md:pb-10 max-w-6xl w-full mx-auto">
        {activeTab === 'home' && (
          <HomePage
            user={user}
            onNavigate={({ tab, sub }) => {
              if (tab === 'community' && sub) setCommunitySub(sub);
              if (tab === 'services' && sub) setServicesSub(sub);
              setActiveTab(tab);
            }}
          />
        )}
        {activeTab === 'community' && (
          <CommunityPage
            user={user}
            initialSub={communitySub}
            onOpenChat={(chatId) => {
              setTargetChatId(chatId);
              setServicesSub('chat');
              setActiveTab('services');
            }}
          />
        )}
        {activeTab === 'confess' && <ConfessionsPage />}
        {activeTab === 'services' && (
          <ServicesPage
            user={user}
            initialSub={servicesSub}
            initialChatId={targetChatId}
          />
        )}
        {activeTab === 'profile' && (
          <ProfilePage user={user} onUserUpdated={setUser} />
        )}
      </main>
    </div>
  );
}
