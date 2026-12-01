import React, { useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { GraduationCap, ShieldCheck, ArrowRight, Sparkles, Lock } from 'lucide-react-native';
import { apiRequest, UserProfile } from '../api/client';
import {
  AnimatedEntrance,
  Floating3DCard,
  ScalePulse,
  TextStagger,
} from '../components/MotionPrimitives';
import { colors, fonts, radii, shadows } from '../theme/tokens';

const DEMO_ROLES: Array<{ key: UserProfile['role']; label: string; desc: string }> = [
  { key: 'student', label: 'Student', desc: 'Arjun • 24BCE1042' },
  { key: 'club_admin', label: 'Club Admin', desc: 'Ananya • IEEE CS' },
  { key: 'gym_admin', label: 'Gym Admin', desc: 'Coach Vikram' },
  { key: 'moderator', label: 'Moderator', desc: 'Meera • 23BCE0419' },
];

export function LoginScreen({
  onAuthenticated,
}: {
  onAuthenticated: (token: string, user: UserProfile) => void;
}) {
  const [email, setEmail] = useState('arjun.sharma2024@vitstudent.ac.in');
  const [name, setName] = useState('');
  const [branch, setBranch] = useState('CSE Core');
  const [otpRequested, setOtpRequested] = useState(false);
  const [isNewUser, setIsNewUser] = useState(false);
  const [otpDigits, setOtpDigits] = useState(['', '', '', '', '', '']);
  const [devOtpHint, setDevOtpHint] = useState<string | null>(null);
  const [selectedDemoRole, setSelectedDemoRole] = useState<UserProfile['role']>('student');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const otpString = otpDigits.join('');

  const handleRequestOtp = async () => {
    setError(null);
    setLoading(true);
    try {
      const res = await apiRequest<{
        existingUser: boolean;
        devOtpHint: string;
        message: string;
      }>('/auth/request-otp', {
        method: 'POST',
        body: { email },
      });
      setOtpRequested(true);
      setIsNewUser(!res.existingUser);
      setDevOtpHint(res.devOtpHint);
      setOtpDigits(res.devOtpHint.split(''));
    } catch (e: any) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOtp = async () => {
    setError(null);
    setLoading(true);
    try {
      const res = await apiRequest<{ token: string; user: UserProfile }>('/auth/verify-otp', {
        method: 'POST',
        body: { email, code: otpString, name, branch },
      });
      onAuthenticated(res.token, res.user);
    } catch (e: any) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  };

  const handleDemoRoleLogin = async (role: UserProfile['role']) => {
    setSelectedDemoRole(role);
    setError(null);
    setLoading(true);
    try {
      const res = await apiRequest<{ token: string; user: UserProfile }>('/auth/demo-login', {
        method: 'POST',
        body: { role },
      });
      onAuthenticated(res.token, res.user);
    } catch (e: any) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  };

  const updateDigit = (index: number, value: string) => {
    const clean = value.replace(/[^0-9]/g, '').slice(-1);
    const next = [...otpDigits];
    next[index] = clean;
    setOtpDigits(next);
  };

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      keyboardShouldPersistTaps="handled"
    >
      {/* Top Brand Header matching Figma 5:4 */}
      <View style={styles.brandRow}>
        <View style={styles.brandBadge}>
          <GraduationCap size={22} color="#FFFFFF" />
        </View>
        <View style={{ flex: 1 }}>
          <TextStagger text="Campus OS" style={styles.brandTitle} staggerMs={170} durationMs={379} distance={14} />
          <Text style={styles.brandSubtitle}>Private .edu-verified university super-app</Text>
        </View>
      </View>

      {/* 3D Floating Campus ID Card matching Figma VerifiedEduPreviewCard 5:14 */}
      <Floating3DCard mode="sway">
        <View style={[styles.previewCard, shadows.hero]}>
          <View style={styles.previewTop}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
              <ShieldCheck size={14} color={colors.accentMint} />
              <Text style={styles.previewOverline}>CAMPUS VERIFICATION</Text>
            </View>
            <View style={styles.eduPill}>
              <Text style={styles.eduPillText}>.EDU / AC.IN ONLY</Text>
            </View>
          </View>
          <Text style={styles.previewName}>Arjun Sharma • CSE '27</Text>
          <Text style={styles.previewModules}>
            FFCS Match • Hackathons • Lost & Found • Confessions • Gym
          </Text>
        </View>
      </Floating3DCard>

      {/* Auth Form Card matching Figma AuthCard 5:21 */}
      <AnimatedEntrance delay={80} duration={450} distance={24}>
        <View style={[styles.authCard, shadows.card]}>
          <Text style={styles.fieldLabel}>UNIVERSITY EMAIL (.EDU / .AC.IN)</Text>
          <TextInput
            value={email}
            onChangeText={(t) => {
              setEmail(t);
              setOtpRequested(false);
            }}
            autoCapitalize="none"
            keyboardType="email-address"
            placeholder="name@university.edu"
            placeholderTextColor={colors.textMuted}
            style={styles.input}
          />
          <View style={styles.domainGuardRow}>
            <Lock size={12} color={colors.textSecondary} />
            <Text style={styles.domainGuardText}>
              Gmail / Yahoo / Outlook are blocked to keep campus feeds student-only.
            </Text>
          </View>

          {otpRequested && isNewUser && (
            <View style={{ gap: 10, marginTop: 6 }}>
              <Text style={styles.fieldLabel}>FULL NAME & BRANCH (NEW STUDENT)</Text>
              <TextInput
                value={name}
                onChangeText={setName}
                placeholder="Your Full Name"
                placeholderTextColor={colors.textMuted}
                style={styles.input}
              />
              <TextInput
                value={branch}
                onChangeText={setBranch}
                placeholder="Branch (e.g., CSE Core)"
                placeholderTextColor={colors.textMuted}
                style={styles.input}
              />
            </View>
          )}

          {otpRequested && (
            <View style={{ marginTop: 6 }}>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                <Text style={styles.fieldLabel}>6-DIGIT VERIFICATION CODE</Text>
                {devOtpHint && (
                  <Text style={styles.otpHint}>Dev OTP: {devOtpHint}</Text>
                )}
              </View>
              <View style={styles.otpRow}>
                {otpDigits.map((d, idx) => (
                  <TextInput
                    key={idx}
                    value={d}
                    onChangeText={(val) => updateDigit(idx, val)}
                    keyboardType="number-pad"
                    maxLength={1}
                    style={[styles.otpBox, d ? styles.otpBoxFilled : null]}
                  />
                ))}
              </View>
            </View>
          )}

          {error && (
            <View style={styles.errorBanner}>
              <Text style={styles.errorBannerText}>{error}</Text>
            </View>
          )}

          {/* Animated CTA matching Figma LoginCTA 5:47 */}
          <ScalePulse minScale={1} maxScale={1.015}>
            <Pressable
              onPress={otpRequested ? handleVerifyOtp : handleRequestOtp}
              disabled={loading}
              style={({ pressed }) => [styles.ctaBtn, pressed && { opacity: 0.92 }]}
            >
              {loading ? (
                <ActivityIndicator color="#FFFFFF" />
              ) : (
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                  <Text style={styles.ctaText}>
                    {otpRequested ? 'Verify & Enter Campus' : 'Send .edu OTP Code'}
                  </Text>
                  <ArrowRight size={17} color="#FFFFFF" />
                </View>
              )}
            </Pressable>
          </ScalePulse>

          {/* Instant Role Demo Switcher */}
          <View style={styles.dividerRow}>
            <View style={styles.dividerLine} />
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
              <Sparkles size={12} color={colors.accentViolet} />
              <Text style={styles.dividerText}>INSTANT ROLE PREVIEW</Text>
            </View>
            <View style={styles.dividerLine} />
          </View>

          <View style={styles.roleGrid}>
            {DEMO_ROLES.map((r) => {
              const active = selectedDemoRole === r.key;
              return (
                <Pressable
                  key={r.key}
                  onPress={() => handleDemoRoleLogin(r.key)}
                  style={[styles.rolePill, active && styles.rolePillActive]}
                >
                  <Text style={[styles.roleTitle, active && styles.roleTitleActive]}>{r.label}</Text>
                  <Text style={styles.roleSub}>{r.desc}</Text>
                </Pressable>
              );
            })}
          </View>
        </View>
      </AnimatedEntrance>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.bgCanvas,
  },
  content: {
    padding: 20,
    paddingTop: 36,
    paddingBottom: 40,
    gap: 18,
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  brandBadge: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: colors.accentViolet,
    alignItems: 'center',
    justifyContent: 'center',
  },
  brandTitle: {
    fontFamily: fonts.bold,
    fontSize: 22,
    color: colors.textPrimary,
  },
  brandSubtitle: {
    fontFamily: fonts.medium,
    fontSize: 12,
    color: colors.textSecondary,
    marginTop: 2,
  },
  previewCard: {
    backgroundColor: colors.bgNavy,
    borderRadius: radii.lg,
    padding: 18,
    gap: 10,
  },
  previewTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  previewOverline: {
    fontFamily: fonts.bold,
    fontSize: 10,
    letterSpacing: 0.8,
    color: colors.accentMint,
  },
  eduPill: {
    backgroundColor: colors.bgNavyElevated,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: radii.pill,
  },
  eduPillText: {
    fontFamily: fonts.monoBold,
    fontSize: 11,
    color: colors.textInverse,
  },
  previewName: {
    fontFamily: fonts.bold,
    fontSize: 21,
    color: colors.textInverse,
  },
  previewModules: {
    fontFamily: fonts.medium,
    fontSize: 12,
    color: colors.textMuted,
  },
  authCard: {
    backgroundColor: colors.bgSurface,
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: colors.borderSubtle,
    padding: 18,
    gap: 12,
  },
  fieldLabel: {
    fontFamily: fonts.bold,
    fontSize: 10,
    letterSpacing: 0.8,
    color: colors.textSecondary,
    marginBottom: 6,
  },
  input: {
    backgroundColor: colors.bgCanvas,
    borderWidth: 1,
    borderColor: colors.borderSubtle,
    borderRadius: radii.sm,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontFamily: fonts.medium,
    fontSize: 14,
    color: colors.textPrimary,
  },
  domainGuardRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  domainGuardText: {
    flex: 1,
    fontFamily: fonts.medium,
    fontSize: 11,
    color: colors.textSecondary,
  },
  otpHint: {
    fontFamily: fonts.monoBold,
    fontSize: 11,
    color: colors.accentMint,
    backgroundColor: colors.accentMintSoft,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 6,
  },
  otpRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 6,
    width: '100%',
  },
  otpBox: {
    flex: 1,
    minWidth: 0,
    width: 0,
    height: 46,
    paddingHorizontal: 0,
    borderRadius: radii.sm,
    borderWidth: 1.5,
    borderColor: colors.borderSubtle,
    backgroundColor: colors.bgCanvas,
    textAlign: 'center',
    fontFamily: fonts.monoBold,
    fontSize: 17,
    color: colors.textPrimary,
  },
  otpBoxFilled: {
    borderColor: colors.accentViolet,
    backgroundColor: colors.accentVioletSoft,
  },
  errorBanner: {
    backgroundColor: colors.accentRoseSoft,
    padding: 10,
    borderRadius: radii.sm,
  },
  errorBannerText: {
    fontFamily: fonts.semiBold,
    fontSize: 12,
    color: colors.accentRose,
  },
  ctaBtn: {
    backgroundColor: colors.accentViolet,
    borderRadius: radii.md,
    paddingVertical: 14,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 4,
  },
  ctaText: {
    fontFamily: fonts.bold,
    fontSize: 15,
    color: colors.textInverse,
  },
  dividerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 6,
  },
  dividerLine: {
    flex: 1,
    height: 1,
    backgroundColor: colors.borderSubtle,
  },
  dividerText: {
    fontFamily: fonts.bold,
    fontSize: 10,
    letterSpacing: 0.7,
    color: colors.textSecondary,
  },
  roleGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  rolePill: {
    width: '48.5%',
    backgroundColor: colors.bgCanvas,
    borderWidth: 1,
    borderColor: colors.borderSubtle,
    borderRadius: radii.sm,
    padding: 10,
  },
  rolePillActive: {
    borderColor: colors.accentViolet,
    backgroundColor: colors.accentVioletSoft,
  },
  roleTitle: {
    fontFamily: fonts.bold,
    fontSize: 13,
    color: colors.textPrimary,
  },
  roleTitleActive: {
    color: colors.accentViolet,
  },
  roleSub: {
    fontFamily: fonts.medium,
    fontSize: 11,
    color: colors.textSecondary,
    marginTop: 2,
  },
});
