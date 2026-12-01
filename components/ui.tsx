import React, { useEffect, useRef } from 'react';
import {
  ActivityIndicator,
  Animated,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
  ViewStyle,
} from 'react-native';
import { Feather, MaterialCommunityIcons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useColors } from '@/hooks/useColors';
import { useChallenge } from '@/context/ChallengeContext';

export const F = {
  r: 'Inter_400Regular',
  m: 'Inter_500Medium',
  s: 'Inter_600SemiBold',
  b: 'Inter_700Bold',
};

export function useTopPad() {
  const insets = useSafeAreaInsets();
  return Platform.OS === 'web' ? 67 : insets.top + 12;
}
export function useBottomPad() {
  const insets = useSafeAreaInsets();
  return (Platform.OS === 'web' ? 84 : 60 + insets.bottom) + 24;
}

export function TreeRow({ size = 14, color }: { size?: number; color?: string }) {
  const c = useColors();
  const col = color ?? c.forest;
  return (
    <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 2 }} accessible={false}>
      <MaterialCommunityIcons name="pine-tree" size={size * 0.8} color={c.teal} />
      <MaterialCommunityIcons name="pine-tree" size={size * 1.15} color={col} />
      <MaterialCommunityIcons name="pine-tree" size={size * 0.8} color={c.terracotta} />
    </View>
  );
}

type BtnProps = {
  label: string;
  onPress: () => void;
  variant?: 'primary' | 'forest' | 'ghost' | 'danger' | 'outline';
  icon?: keyof typeof Feather.glyphMap;
  disabled?: boolean;
  busy?: boolean;
  testID?: string;
  style?: ViewStyle;
};
export function Button({ label, onPress, variant = 'primary', icon, disabled, busy, testID, style }: BtnProps) {
  const c = useColors();
  const bg = {
    primary: c.teal,
    forest: c.forest,
    danger: c.terracotta,
    ghost: 'transparent',
    outline: 'transparent',
  }[variant];
  const fg = variant === 'ghost' || variant === 'outline' ? c.forest : c.onDark;
  return (
    <Pressable
      testID={testID}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: !!disabled || !!busy }}
      disabled={disabled || busy}
      onPress={onPress}
      style={({ pressed }) => [
        styles.btn,
        {
          backgroundColor: bg,
          borderWidth: variant === 'outline' ? 1.5 : 0,
          borderColor: c.border,
          opacity: disabled ? 0.45 : 1,
          transform: [{ scale: pressed ? 0.97 : 1 }],
        },
        style,
      ]}
    >
      {busy ? (
        <ActivityIndicator color={fg} size="small" />
      ) : (
        <>
          {icon ? <Feather name={icon} size={17} color={fg} /> : null}
          <Text style={[styles.btnText, { color: fg }]}>{label}</Text>
        </>
      )}
    </Pressable>
  );
}

export function InlineError({ message, testID }: { message: string | null | undefined; testID?: string }) {
  const c = useColors();
  if (!message) return null;
  return (
    <View
      testID={testID}
      accessibilityRole="alert"
      style={[styles.err, { backgroundColor: c.terracottaSoft, borderColor: c.terracotta }]}
    >
      <Feather name="alert-circle" size={16} color={c.terracotta} />
      <Text style={[styles.errText, { color: '#6B2A1A' }]}>{message}</Text>
    </View>
  );
}

function Pulse({ style }: { style: ViewStyle }) {
  const c = useColors();
  const v = useRef(new Animated.Value(0.45)).current;
  useEffect(() => {
    const a = Animated.loop(
      Animated.sequence([
        Animated.timing(v, { toValue: 1, duration: 700, useNativeDriver: Platform.OS !== 'web' }),
        Animated.timing(v, { toValue: 0.45, duration: 700, useNativeDriver: Platform.OS !== 'web' }),
      ]),
    );
    a.start();
    return () => a.stop();
  }, [v]);
  return <Animated.View style={[{ backgroundColor: c.secondary, opacity: v }, style]} />;
}

/** Wraps content with loading skeleton & load-error-with-retry states. */
export function Gate({ children }: { children: React.ReactNode }) {
  const c = useColors();
  const { loading, error, reload, state } = useChallenge();
  const top = useTopPad();
  if (loading) {
    return (
      <View testID="loading-state" style={{ flex: 1, backgroundColor: c.background, paddingTop: top + 8, paddingHorizontal: 20, gap: 14 }}>
        <Pulse style={{ height: 34, width: '70%', borderRadius: 10 }} />
        <Pulse style={{ height: 96, borderRadius: 22 }} />
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
          {Array.from({ length: 12 }).map((_, i) => (
            <Pulse key={i} style={{ width: '22%', aspectRatio: 1, borderRadius: 16 }} />
          ))}
        </View>
      </View>
    );
  }
  if (error && !state) {
    return <LoadError message={error} onRetry={reload} />;
  }
  return <>{children}</>;
}

function LoadError({ message, onRetry }: { message: string; onRetry: () => Promise<void> }) {
  const c = useColors();
  const [busy, setBusy] = React.useState(false);
  return (
    <View testID="load-error" style={{ flex: 1, backgroundColor: c.background, alignItems: 'center', justifyContent: 'center', padding: 32, gap: 14 }}>
      <MaterialCommunityIcons name="pine-tree" size={44} color={c.terracotta} />
      <Text style={{ fontFamily: F.b, fontSize: 20, color: c.forest, textAlign: 'center' }}>
        Your December couldn't be opened
      </Text>
      <Text style={{ fontFamily: F.r, fontSize: 15, color: c.mutedForeground, textAlign: 'center', lineHeight: 22 }}>
        {message}
        {'\n'}Nothing has been overwritten. Try again.
      </Text>
      <Button
        testID="retry-load"
        label="Retry"
        icon="refresh-cw"
        busy={busy}
        onPress={async () => {
          setBusy(true);
          try {
            await onRetry();
          } finally {
            setBusy(false);
          }
        }}
      />
    </View>
  );
}

export function PersistedError() {
  const { error, state } = useChallenge();
  if (!error || !state) return null;
  return <InlineError testID="persisted-error" message={error} />;
}

export const styles = StyleSheet.create({
  btn: {
    minHeight: 50,
    borderRadius: 16,
    paddingHorizontal: 20,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  btnText: { fontFamily: F.s, fontSize: 15.5, letterSpacing: 0.1 },
  err: {
    flexDirection: 'row',
    gap: 8,
    padding: 12,
    borderRadius: 14,
    borderWidth: 1,
    alignItems: 'flex-start',
  },
  errText: { fontFamily: F.m, fontSize: 13.5, flex: 1, lineHeight: 19 },
});
