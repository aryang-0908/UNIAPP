import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Home, Users, Heart, LayoutGrid, User } from 'lucide-react-native';
import { colors, fonts } from '../theme/tokens';

export type TabKey = 'home' | 'community' | 'confess' | 'services' | 'profile';

const TAB_ITEMS: Array<{ key: TabKey; label: string; Icon: any }> = [
  { key: 'home', label: 'Home', Icon: Home },
  { key: 'community', label: 'Community', Icon: Users },
  { key: 'confess', label: 'Confess', Icon: Heart },
  { key: 'services', label: 'Services', Icon: LayoutGrid },
  { key: 'profile', label: 'Profile', Icon: User },
];

export function BottomTabBar({
  activeTab,
  onSelect,
  unreadBadge = 0,
}: {
  activeTab: TabKey;
  onSelect: (tab: TabKey) => void;
  unreadBadge?: number;
}) {
  return (
    <View style={styles.bar}>
      {TAB_ITEMS.map(({ key, label, Icon }) => {
        const active = activeTab === key;
        const tint = active ? colors.accentViolet : colors.textMuted;
        return (
          <Pressable
            key={key}
            onPress={() => onSelect(key)}
            style={styles.tabBtn}
            accessibilityRole="button"
            accessibilityLabel={label}
          >
            <View style={[styles.iconWrap, active && styles.iconWrapActive]}>
              <Icon size={20} color={tint} strokeWidth={active ? 2.3 : 1.9} />
              {key === 'services' && unreadBadge > 0 && (
                <View style={styles.badgeDot}>
                  <Text style={styles.badgeText}>{unreadBadge > 9 ? '9+' : unreadBadge}</Text>
                </View>
              )}
            </View>
            <Text style={[styles.label, active && styles.labelActive]}>{label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: colors.bgSurface,
    borderTopWidth: 1,
    borderTopColor: colors.borderSubtle,
    paddingHorizontal: 14,
    paddingTop: 8,
    paddingBottom: 12,
  },
  tabBtn: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 3,
  },
  iconWrap: {
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 999,
    position: 'relative',
  },
  iconWrapActive: {
    backgroundColor: colors.accentVioletSoft,
  },
  label: {
    fontFamily: fonts.medium,
    fontSize: 11,
    color: colors.textMuted,
  },
  labelActive: {
    fontFamily: fonts.bold,
    color: colors.accentViolet,
  },
  badgeDot: {
    position: 'absolute',
    top: -2,
    right: 2,
    minWidth: 15,
    height: 15,
    borderRadius: 8,
    backgroundColor: colors.accentRose,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 3,
  },
  badgeText: {
    color: '#FFFFFF',
    fontSize: 9,
    fontFamily: fonts.bold,
  },
});
