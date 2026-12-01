import React, { useState } from 'react';
import { Platform, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { Feather, MaterialCommunityIcons } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import * as Haptics from 'expo-haptics';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useColors } from '@/hooks/useColors';
import { useChallenge } from '@/context/ChallengeContext';
import { formatKm, parseKm } from '@/lib/challenge';
import { Button, F, Gate, InlineError } from '@/components/ui';
import { KeyboardAwareScrollViewCompat } from '@/components/KeyboardAwareScrollViewCompat';

const msg = (e: unknown) => (e instanceof Error ? e.message : 'Something went wrong. Please try again.');

export default function DayScreen() {
  return (
    <Gate>
      <DayInner />
    </Gate>
  );
}

function DayInner() {
  const c = useColors();
  const insets = useSafeAreaInsets();
  const { date: raw } = useLocalSearchParams<{ date: string }>();
  const date = String(raw ?? '');
  const { state, today, saving, saveDistance, deleteDistance, toggleDayOff } = useChallenge();
  const existing = state.entries[date];
  const hasEntry = existing != null && existing > 0;
  const rest = state.daysOff.includes(date);
  const future = date > today;
  const inRange = date >= state.settings.startDate && date <= state.settings.endDate;
  const [value, setValue] = useState<string>(hasEntry ? formatKm(existing) : '');
  const [error, setError] = useState<string | null>(null);
  const [confirmDel, setConfirmDel] = useState(false);
  const valid = /^\d{4}-\d{2}-\d{2}$/.test(date);
  const dt = new Date(date + 'T12:00:00');
  const pretty = valid
    ? dt.toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'long' })
    : 'Unknown date';
  const close = () => (router.canGoBack() ? router.back() : router.replace('/'));
  const buzz = () => {
    if (Platform.OS !== 'web') Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
  };

  const onSave = async () => {
    setError(null);
    try {
      const km = parseKm(value);
      await saveDistance(date, km);
      buzz();
      close();
    } catch (e) {
      setError(msg(e));
    }
  };
  const onDelete = async () => {
    setError(null);
    try {
      await deleteDistance(date);
      buzz();
      close();
    } catch (e) {
      setError(msg(e));
      setConfirmDel(false);
    }
  };
  const onRest = async () => {
    setError(null);
    try {
      await toggleDayOff(date);
      if (Platform.OS !== 'web') Haptics.selectionAsync().catch(() => {});
    } catch (e) {
      setError(msg(e));
    }
  };

  const top = Platform.OS === 'web' ? 24 : Math.max(insets.top, 16);

  return (
    <KeyboardAwareScrollViewCompat
      style={{ flex: 1, backgroundColor: c.card }}
      contentContainerStyle={{ padding: 22, paddingTop: top, paddingBottom: insets.bottom + 40, gap: 20 }}
      keyboardShouldPersistTaps="handled"
      bottomOffset={24}
    >
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <View style={[s.handle, { backgroundColor: c.border }]} />
        <Pressable testID="close-day" accessibilityRole="button" accessibilityLabel="Close" onPress={close} hitSlop={12} style={[s.close, { backgroundColor: c.secondary }]}>
          <Feather name="x" size={18} color={c.forest} />
        </Pressable>
      </View>

      <View style={{ gap: 6 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          <MaterialCommunityIcons name="pine-tree" size={18} color={c.teal} />
          <Text style={[s.eyebrow, { color: c.teal }]}>
            {future ? 'Upcoming' : date === today ? 'Today' : 'Past day'}
            {!inRange ? ' · outside challenge' : ''}
          </Text>
        </View>
        <Text style={[s.title, { color: c.forestDeep }]} accessibilityRole="header">{pretty}</Text>
        {hasEntry ? (
          <Text style={[s.sub, { color: c.mutedForeground }]}>
            Logged: <Text style={{ fontFamily: F.b, color: c.forest }}>{formatKm(existing)} km</Text>
          </Text>
        ) : rest ? (
          <Text style={[s.sub, { color: c.terracotta }]}>Marked as a rest day</Text>
        ) : null}
      </View>

      {future ? (
        <View style={[s.note, { backgroundColor: c.background }]} testID="future-note">
          <Feather name="clock" size={18} color={c.teal} />
          <Text style={[s.noteText, { color: c.forest }]}>
            This day hasn't arrived yet, so runs can't be logged. You can plan ahead by marking it as a rest day.
          </Text>
        </View>
      ) : (
        <View style={{ gap: 10 }}>
          <Text style={[s.label, { color: c.forest }]}>Distance run</Text>
          <View style={[s.inputWrap, { backgroundColor: c.forest }]}>
            <TextInput
              testID="distance-input"
              accessibilityLabel="Distance in kilometres"
              value={value}
              onChangeText={(t) => {
                setValue(t.replace(',', '.'));
                if (error) setError(null);
              }}
              placeholder="0.00"
              placeholderTextColor={c.tealSoft}
              keyboardType="decimal-pad"
              returnKeyType="done"
              onSubmitEditing={onSave}
              autoFocus={!hasEntry && Platform.OS !== 'web'}
              maxLength={7}
              style={[s.input, { color: c.lime }]}
            />
            <Text style={[s.unit, { color: c.tealSoft }]}>km</Text>
          </View>
          <Text style={[s.hint, { color: c.mutedForeground }]}>
            Up to two decimal places, e.g. 3.25.{rest ? ' Saving a run clears the rest day.' : ''}
          </Text>
        </View>
      )}

      <InlineError testID="day-error" message={error} />

      <View style={{ gap: 10 }}>
        {!future ? (
          <Button
            testID="save-distance"
            label={hasEntry ? 'Update run' : 'Save run'}
            icon="check"
            onPress={onSave}
            busy={saving}
            disabled={!value.trim()}
          />
        ) : null}

        {hasEntry ? (
          confirmDel ? (
            <View style={[s.confirm, { backgroundColor: c.terracottaSoft }]}>
              <Text style={[s.noteText, { color: '#6B2A1A' }]}>Remove the {formatKm(existing)} km logged on this day?</Text>
              <View style={{ flexDirection: 'row', gap: 10 }}>
                <Button testID="cancel-delete" label="Keep" variant="outline" onPress={() => setConfirmDel(false)} style={{ flex: 1 }} />
                <Button testID="confirm-delete" label="Delete" variant="danger" icon="trash-2" busy={saving} onPress={onDelete} style={{ flex: 1 }} />
              </View>
            </View>
          ) : (
            <Button testID="delete-distance" label="Delete this run" variant="ghost" icon="trash-2" onPress={() => setConfirmDel(true)} />
          )
        ) : null}

        <Pressable
          testID="toggle-rest"
          accessibilityRole="switch"
          accessibilityState={{ checked: rest, disabled: saving }}
          accessibilityLabel="Rest day"
          disabled={saving}
          onPress={onRest}
          style={[s.restRow, { borderColor: c.border, backgroundColor: rest ? c.terracottaSoft : 'transparent' }]}
        >
          <Feather name="moon" size={18} color={c.terracotta} />
          <View style={{ flex: 1 }}>
            <Text style={[s.restTitle, { color: c.forestDeep }]}>Rest day</Text>
            <Text style={[s.hint, { color: c.mutedForeground }]}>
              {hasEntry ? 'Delete the run first to make this a rest day.' : 'Excluded from your daily target.'}
            </Text>
          </View>
          <View style={[s.switch, { backgroundColor: rest ? c.terracotta : c.secondary }]}>
            <View style={[s.knob, { backgroundColor: c.onDark, transform: [{ translateX: rest ? 18 : 0 }] }]} />
          </View>
        </Pressable>
      </View>
    </KeyboardAwareScrollViewCompat>
  );
}

const s = StyleSheet.create({
  handle: { width: 40, height: 5, borderRadius: 3, marginLeft: 'auto', marginRight: 'auto', opacity: Platform.OS === 'ios' ? 1 : 0 },
  close: { position: 'absolute', right: 0, width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
  eyebrow: { fontFamily: F.s, fontSize: 12.5, letterSpacing: 1.4, textTransform: 'uppercase' },
  title: { fontFamily: F.b, fontSize: 28, letterSpacing: -0.8, lineHeight: 34 },
  sub: { fontFamily: F.m, fontSize: 15 },
  label: { fontFamily: F.s, fontSize: 14 },
  inputWrap: { borderRadius: 22, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 22, paddingVertical: 10 },
  input: { flex: 1, fontFamily: F.b, fontSize: 48, letterSpacing: -1.5, paddingVertical: 6 },
  unit: { fontFamily: F.s, fontSize: 20 },
  hint: { fontFamily: F.r, fontSize: 13, lineHeight: 18 },
  note: { flexDirection: 'row', gap: 12, padding: 16, borderRadius: 18, alignItems: 'flex-start' },
  noteText: { fontFamily: F.m, fontSize: 14.5, lineHeight: 21, flex: 1 },
  confirm: { padding: 14, borderRadius: 18, gap: 12 },
  restRow: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 16, borderRadius: 18, borderWidth: 1.5, marginTop: 6 },
  restTitle: { fontFamily: F.s, fontSize: 15.5 },
  switch: { width: 44, height: 26, borderRadius: 13, padding: 3 },
  knob: { width: 20, height: 20, borderRadius: 10 },
});
