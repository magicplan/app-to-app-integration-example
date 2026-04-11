import React from 'react';
import {
  Pressable,
  StyleProp,
  StyleSheet,
  Text,
  TextStyle,
  View,
  ViewStyle,
} from 'react-native';
import { fonts, palette, radii, shadow, spacing } from '../theme';

type CardProps = {
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
};

export function Card({children, style}: CardProps) {
  return <View style={[styles.card, style]}>{children}</View>;
}

type BadgeProps = {
  label: string;
  tone?: 'neutral' | 'success' | 'warning' | 'danger' | 'accent';
  style?: StyleProp<ViewStyle>;
};

export function Badge({label, tone = 'neutral', style}: BadgeProps) {
  return (
    <View style={[styles.badge, badgeToneStyles[tone], style]}>
      <Text style={[styles.badgeText, badgeTextToneStyles[tone]]}>{label}</Text>
    </View>
  );
}

type ActionButtonProps = {
  label: string;
  caption?: string;
  onPress?: () => void;
  disabled?: boolean;
  tone?: 'primary' | 'secondary';
  style?: StyleProp<ViewStyle>;
};

export function ActionButton({
  label,
  caption,
  onPress,
  disabled,
  tone = 'primary',
  style,
}: ActionButtonProps) {
  return (
    <Pressable
      accessibilityRole="button"
      disabled={disabled}
      onPress={onPress}
      style={({pressed}) => [
        styles.actionButton,
        tone === 'secondary' ? styles.secondaryButton : styles.primaryButton,
        disabled && styles.actionButtonDisabled,
        pressed && !disabled ? styles.actionButtonPressed : null,
        style,
      ]}>
      <Text
        style={[
          styles.actionButtonLabel,
          tone === 'secondary' ? styles.secondaryButtonLabel : null,
        ]}>
        {label}
      </Text>
      {caption ? (
        <Text
          style={[
            styles.actionButtonCaption,
            tone === 'secondary' ? styles.secondaryButtonCaption : null,
          ]}>
          {caption}
        </Text>
      ) : null}
    </Pressable>
  );
}

type DetailRowProps = {
  label: string;
  value: string;
  style?: StyleProp<ViewStyle>;
  valueStyle?: StyleProp<TextStyle>;
};

export function DetailRow({label, value, style, valueStyle}: DetailRowProps) {
  return (
    <View style={[styles.detailRow, style]}>
      <Text style={styles.detailLabel}>{label}</Text>
      <Text style={[styles.detailValue, valueStyle]}>{value}</Text>
    </View>
  );
}

type SectionTitleProps = {
  title: string;
  caption?: string;
};

export function SectionTitle({title, caption}: SectionTitleProps) {
  return (
    <View style={styles.sectionTitle}>
      <Text style={styles.sectionTitleText}>{title}</Text>
      {caption ? <Text style={styles.sectionCaption}>{caption}</Text> : null}
    </View>
  );
}

const badgeToneStyles = StyleSheet.create({
  neutral: {
    backgroundColor: palette.mist,
  },
  success: {
    backgroundColor: '#D9F1E0',
  },
  warning: {
    backgroundColor: '#FCE7C9',
  },
  danger: {
    backgroundColor: '#F8D9D1',
  },
  accent: {
    backgroundColor: '#F2DECF',
  },
});

const badgeTextToneStyles = StyleSheet.create({
  neutral: {
    color: palette.ink,
  },
  success: {
    color: palette.success,
  },
  warning: {
    color: '#8B5A12',
  },
  danger: {
    color: palette.danger,
  },
  accent: {
    color: palette.clayDeep,
  },
});

const styles = StyleSheet.create({
  card: {
    backgroundColor: palette.surface,
    borderRadius: radii.md,
    padding: spacing.lg,
    borderWidth: 1,
    borderColor: palette.border,
    ...shadow,
  },
  badge: {
    alignSelf: 'flex-start',
    borderRadius: radii.pill,
    paddingHorizontal: spacing.sm,
    paddingVertical: 6,
  },
  badgeText: {
    fontFamily: fonts.bodyBold,
    fontSize: 12,
  },
  actionButton: {
    borderRadius: radii.md,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    gap: 4,
  },
  primaryButton: {
    backgroundColor: palette.clay,
  },
  secondaryButton: {
    backgroundColor: palette.spruce,
  },
  actionButtonDisabled: {
    backgroundColor: '#D9D1C6',
  },
  actionButtonPressed: {
    opacity: 0.86,
  },
  actionButtonLabel: {
    color: 'white',
    fontFamily: fonts.heading,
    fontSize: 16,
  },
  secondaryButtonLabel: {
    color: palette.cloud,
  },
  actionButtonCaption: {
    color: '#FCEFE4',
    fontFamily: fonts.body,
    fontSize: 12,
    lineHeight: 17,
  },
  secondaryButtonCaption: {
    color: '#D1E2DA',
  },
  detailRow: {
    gap: 4,
  },
  detailLabel: {
    color: palette.smoke,
    fontFamily: fonts.bodyBold,
    fontSize: 12,
    letterSpacing: 0.4,
    textTransform: 'uppercase',
  },
  detailValue: {
    color: palette.ink,
    fontFamily: fonts.body,
    fontSize: 15,
    lineHeight: 20,
  },
  sectionTitle: {
    gap: 4,
  },
  sectionTitleText: {
    color: palette.ink,
    fontFamily: fonts.heading,
    fontSize: 22,
  },
  sectionCaption: {
    color: palette.smoke,
    fontFamily: fonts.body,
    fontSize: 14,
    lineHeight: 20,
  },
});
