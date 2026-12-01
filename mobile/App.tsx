import React, { useState } from 'react';
import {
  ActivityIndicator,
  Platform,
  SafeAreaView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import { StatusBar } from 'expo-status-bar';
import {
  useFonts,
  PlusJakartaSans_400Regular,
  PlusJakartaSans_500Medium,
  PlusJakartaSans_600SemiBold,
  PlusJakartaSans_700Bold,
  PlusJakartaSans_800ExtraBold,
} from '@expo-google-fonts/plus-jakarta-sans';
import {
  JetBrainsMono_500Medium,
  JetBrainsMono_700Bold,
} from '@expo-google-fonts/jetbrains-mono';
import { setAuthToken, UserProfile } from './src/api/client';
import { BottomTabBar, TabKey } from './src/components/BottomTabBar';
import { LoginScreen } from './src/screens/LoginScreen';
import { HomeScreen } from './src/screens/HomeScreen';
import { CommunityScreen } from './src/screens/CommunityScreen';
import { ConfessionsScreen } from './src/screens/ConfessionsScreen';
import { ServicesScreen } from './src/screens/ServicesScreen';
import { ProfileScreen } from './src/screens/ProfileScreen';
import { colors, fonts } from './src/theme/tokens';

export default function App() {
  const [fontsLoaded] = useFonts({
    PlusJakartaSans_400Regular,
    PlusJakartaSans_500Medium,
    PlusJakartaSans_600SemiBold,
    PlusJakartaSans_700Bold,
    PlusJakartaSans_800ExtraBold,
    JetBrainsMono_500Medium,
    JetBrainsMono_700Bold,
  });

  const [user, setUser] = useState<UserProfile | null>(null);
  const [activeTab, setActiveTab] = useState<TabKey>('home');
  const [communitySub, setCommunitySub] = useState<string>('ffcs');
  const [servicesSub, setServicesSub] = useState<string>('lost');
  const [targetChatId, setTargetChatId] = useState<number | null>(null);
  const { width } = useWindowDimensions();

  const isDesktopWeb = Platform.OS === 'web' && width > 560;

  if (!fontsLoaded) {
    return (
      <View style={styles.loadingScreen}>
        <ActivityIndicator size="large" color={colors.accentViolet} />
        <Text style={styles.loadingText}>Loading Campus OS...</Text>
      </View>
    );
  }

  const handleAuthenticated = (token: string, nextUser: UserProfile) => {
    setAuthToken(token);
    setUser(nextUser);
    setActiveTab('home');
  };

  const handleLogout = () => {
    setAuthToken(null);
    setUser(null);
  };

  const content = !user ? (
    <LoginScreen onAuthenticated={handleAuthenticated} />
  ) : (
    <View style={{ flex: 1 }}>
      <View style={{ flex: 1 }}>
        {activeTab === 'home' && (
          <HomeScreen
            user={user}
            onNavigate={({ tab, sub }) => {
              if (tab === 'community' && sub) setCommunitySub(sub);
              if (tab === 'services' && sub) setServicesSub(sub);
              setActiveTab(tab);
            }}
          />
        )}
        {activeTab === 'community' && (
          <CommunityScreen
            user={user}
            initialSub={communitySub}
            onOpenChat={(chatId) => {
              setTargetChatId(chatId);
              setServicesSub('chat');
              setActiveTab('services');
            }}
          />
        )}
        {activeTab === 'confess' && <ConfessionsScreen />}
        {activeTab === 'services' && (
          <ServicesScreen
            user={user}
            initialSub={servicesSub}
            initialChatId={targetChatId}
          />
        )}
        {activeTab === 'profile' && (
          <ProfileScreen
            user={user}
            onUserUpdated={setUser}
            onLogout={handleLogout}
          />
        )}
      </View>
      <BottomTabBar
        activeTab={activeTab}
        onSelect={(tab) => {
          if (tab !== 'services') setTargetChatId(null);
          setActiveTab(tab);
        }}
        unreadBadge={3}
      />
    </View>
  );

  return (
    <SafeAreaView style={isDesktopWeb ? styles.desktopStage : styles.mobileRoot}>
      <StatusBar style="dark" />
      <View style={isDesktopWeb ? styles.phoneFrame : styles.mobileRoot}>
        {content}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  loadingScreen: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.bgCanvas,
    gap: 12,
  },
  loadingText: {
    fontFamily: fonts.semiBold,
    fontSize: 14,
    color: colors.textSecondary,
  },
  mobileRoot: {
    flex: 1,
    backgroundColor: colors.bgCanvas,
  },
  desktopStage: {
    flex: 1,
    backgroundColor: '#E9ECF5',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 18,
  },
  phoneFrame: {
    width: 412,
    height: '100%',
    maxHeight: 868,
    backgroundColor: colors.bgCanvas,
    borderRadius: 34,
    overflow: 'hidden',
    borderWidth: 6,
    borderColor: '#0F172A',
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 24 },
    shadowOpacity: 0.22,
    shadowRadius: 48,
  },
});
