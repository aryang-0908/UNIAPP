import React, { useState } from 'react';
import { Modal, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { ShieldAlert, X } from 'lucide-react-native';
import { apiRequest } from '../api/client';
import { colors, fonts, radii } from '../theme/tokens';

const REASONS = [
  'Obscene / NSFW Content',
  'Harassment / Bullying',
  'Doxxing / Privacy Violation',
  'Impersonation',
  'Spam',
];

export function ReportModal({
  visible,
  target,
  onClose,
  onReported,
}: {
  visible: boolean;
  target: { targetType: 'confession' | 'lost_found' | 'message' | 'user'; targetId: number; label: string } | null;
  onClose: () => void;
  onReported?: (res: { autoShielded: boolean; reportCount: number }) => void;
}) {
  const [reason, setReason] = useState(REASONS[1]);
  const [details, setDetails] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  const submit = async () => {
    if (!target) return;
    setSubmitting(true);
    setFeedback(null);
    try {
      const res = await apiRequest<{ autoShielded: boolean; reportCount: number }>('/reports', {
        method: 'POST',
        body: {
          targetType: target.targetType,
          targetId: target.targetId,
          reason,
          details,
        },
      });
      onReported?.(res);
      setDetails('');
      onClose();
    } catch (e: any) {
      setFeedback(e.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <View style={styles.sheet}>
          <View style={styles.header}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              <View style={styles.iconBox}>
                <ShieldAlert size={18} color={colors.accentRose} />
              </View>
              <View>
                <Text style={styles.title}>1-Tap Safety Report</Text>
                <Text style={styles.subtitle} numberOfLines={1}>
                  {target?.label || 'Campus Decorum Review'}
                </Text>
              </View>
            </View>
            <Pressable onPress={onClose} style={{ padding: 4 }}>
              <X size={20} color={colors.textSecondary} />
            </Pressable>
          </View>

          <Text style={styles.sectionLabel}>SELECT VIOLATION CATEGORY</Text>
          <View style={{ gap: 8 }}>
            {REASONS.map((r) => {
              const selected = reason === r;
              return (
                <Pressable
                  key={r}
                  onPress={() => setReason(r)}
                  style={[styles.reasonBtn, selected && styles.reasonBtnActive]}
                >
                  <Text style={[styles.reasonText, selected && styles.reasonTextActive]}>{r}</Text>
                </Pressable>
              );
            })}
          </View>

          <Text style={[styles.sectionLabel, { marginTop: 12 }]}>ADDITIONAL CONTEXT (OPTIONAL)</Text>
          <TextInput
            value={details}
            onChangeText={setDetails}
            placeholder="Help campus moderators review quickly..."
            placeholderTextColor={colors.textMuted}
            multiline
            style={styles.input}
          />

          <Text style={styles.shieldNote}>
            Auto-Shield: Content receiving 3+ unique reports is automatically hidden pending moderator review.
          </Text>

          {feedback && <Text style={styles.errorText}>{feedback}</Text>}

          <View style={styles.actions}>
            <Pressable onPress={onClose} style={styles.cancelBtn}>
              <Text style={styles.cancelText}>Cancel</Text>
            </Pressable>
            <Pressable onPress={submit} disabled={submitting} style={styles.submitBtn}>
              <Text style={styles.submitText}>{submitting ? 'Submitting...' : 'Submit Report'}</Text>
            </Pressable>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.55)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  sheet: {
    width: '100%',
    maxWidth: 400,
    backgroundColor: colors.bgSurface,
    borderRadius: radii.lg,
    padding: 20,
    borderWidth: 1,
    borderColor: colors.borderSubtle,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 14,
  },
  iconBox: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: colors.accentRoseSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    fontFamily: fonts.bold,
    fontSize: 16,
    color: colors.textPrimary,
  },
  subtitle: {
    fontFamily: fonts.medium,
    fontSize: 12,
    color: colors.textSecondary,
    maxWidth: 230,
  },
  sectionLabel: {
    fontFamily: fonts.bold,
    fontSize: 10,
    letterSpacing: 0.8,
    color: colors.textSecondary,
    marginBottom: 8,
  },
  reasonBtn: {
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: radii.sm,
    borderWidth: 1,
    borderColor: colors.borderSubtle,
    backgroundColor: colors.bgCanvas,
  },
  reasonBtnActive: {
    borderColor: colors.accentRose,
    backgroundColor: colors.accentRoseSoft,
  },
  reasonText: {
    fontFamily: fonts.medium,
    fontSize: 13,
    color: colors.textPrimary,
  },
  reasonTextActive: {
    fontFamily: fonts.bold,
    color: colors.accentRose,
  },
  input: {
    borderWidth: 1,
    borderColor: colors.borderSubtle,
    borderRadius: radii.sm,
    backgroundColor: colors.bgCanvas,
    padding: 10,
    minHeight: 68,
    fontFamily: fonts.regular,
    fontSize: 13,
    color: colors.textPrimary,
    textAlignVertical: 'top',
  },
  shieldNote: {
    marginTop: 10,
    fontFamily: fonts.medium,
    fontSize: 11,
    color: colors.textSecondary,
    lineHeight: 16,
  },
  errorText: {
    marginTop: 8,
    fontFamily: fonts.semiBold,
    fontSize: 12,
    color: colors.accentRose,
  },
  actions: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 16,
  },
  cancelBtn: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.borderSubtle,
    alignItems: 'center',
  },
  cancelText: {
    fontFamily: fonts.semiBold,
    fontSize: 13,
    color: colors.textSecondary,
  },
  submitBtn: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: radii.md,
    backgroundColor: colors.accentRose,
    alignItems: 'center',
  },
  submitText: {
    fontFamily: fonts.bold,
    fontSize: 13,
    color: colors.textInverse,
  },
});
