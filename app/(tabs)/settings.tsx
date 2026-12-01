import React, { useEffect, useState } from 'react';
import { Platform, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { useColors } from '@/hooks/useColors';
import { useChallenge } from '@/context/ChallengeContext';
import { formatKm, validateSettings } from '@/lib/challenge';
import { Button, F, Gate, InlineError, PersistedError, useBottomPad, useTopPad } from '@/components/ui';
import { KeyboardAwareScrollViewCompat } from '@/components/KeyboardAwareScrollViewCompat';

const msg = (e: unknown) => (e instanceof Error ? e.message : 'Something went wrong. Please try again.');
const pretty = (k: string) =>
  new Date(k + 'T12:00:00').toLocaleDateString(undefined, { weekday: 'short', day: 'numeric', month: 'short' });

export default function Settings() {
  return (
    <Gate>
      <SettingsInner />
    </Gate>
  );
}

function Section({ title, hint, children }: { title: string; hint?: string; children: React.ReactNode }) {
  const c = useColors();
  return (
    <View style={[s.section, { backgroundColor: c.card, borderColor: c.border }]}>
      <View style={{ gap: 4 }}>
        <Text style={[s.secTitle, { color: c.forestDeep }]} accessibilityRole="header">{title}</Text>
        {hint ? <Text style={[s.hint, { color: c.mutedForeground }]}>{hint}</Text> : null}
      </View>
      {children}
    </View>
  );
}

function Field(p: { label: string; value: string; onChange: (v: string) => void; testID: string; suffix?: string; numeric?: boolean; placeholder?: string }) {
  const c = useColors();
  return (
    <View style={{ gap: 6, flex: 1 }}>
      <Text style={[s.label, { color: c.forest }]}>{p.label}</Text>
      <View style={[s.field, { backgroundColor: c.background, borderColor: c.border }]}>
        <TextInput
          testID={p.testID}
          accessibilityLabel={p.label}
          value={p.value}
          onChangeText={p.onChange}
          placeholder={p.placeholder}
          placeholderTextColor={c.mutedForeground}
          keyboardType={p.numeric ? 'decimal-pad' : 'numbers-and-punctuation'}
          autoCapitalize="none"
          autoCorrect={false}
          style={[s.input, { color: c.forestDeep }]}
        />
        {p.suffix ? <Text style={[s.label, { color: c.mutedForeground }]}>{p.suffix}</Text> : null}
      </View>
    </View>
  );
}

function SettingsInner() {
  const c = useColors();
  const { state, stats, saving, updateSettings, toggleDayOff, resetProgress } = useChallenge();
  const top = useTopPad();
  const bottom = useBottomPad();
  const st = state.settings;

  const [target, setTarget] = useState(String(st.targetKm));
  const [start, setStart] = useState(st.startDate);
  const [end, setEnd] = useState(st.endDate);
  const [setErr, setSetErr] = useState<string | null>(null);
  const [setOk, setSetOk] = useState(false);
  const [restErr, setRestErr] = useState<string | null>(null);
  const [resetStep, setResetStep] = useState(0);
  const [resetErr, setResetErr] = useState<string | null>(null);
  const [resetOk, setResetOk] = useState(false);

  useEffect(() => {
    setTarget(String(st.targetKm));
    setStart(st.startDate);
    setEnd(st.endDate);
  }, [st.targetKm, st.startDate, st.endDate]);

  const dirty = target !== String(st.targetKm) || start !== st.startDate || end !== st.endDate;

  const saveSettings = async () => {
    setSetErr(null);
    setSetOk(false);
    try {
      const t = target.trim().replace(',', '.');
      if (!/^\d+(\.\d{1,2})?$/.test(t)) throw new Error('Target must be a number with up to two decimal places.');
      const next = { targetKm: Number(t), startDate: start.trim(), endDate: end.trim() };
      validateSettings(next);
      await updateSettings(next);
      setSetOk(true);
      if (Platform.OS !== 'web') Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
    } catch (e) {
      setSetErr(msg(e));
    }
  };

  const toggle = async (d: string) => {
    setRestErr(null);
    try {
      await toggleDayOff(d);
      if (Platform.OS !== 'web') Haptics.selectionAsync().catch(() => {});
    } catch (e) {
      setRestErr(msg(e));
    }
  };

  const doReset = async () => {
    setResetErr(null);
    try {
      await resetProgress();
      setResetStep(0);
      setResetOk(true);
    } catch (e) {
      setResetErr(msg(e));
    }
  };

  const loggedCount = Object.keys(state.entries).length;
  const restSorted = [...state.daysOff].sort();

  return (
    <KeyboardAwareScrollViewCompat
      style={{ flex: 1, backgroundColor: c.background }}
      contentContainerStyle={{ paddingTop: top, paddingBottom: bottom, paddingHorizontal: 20, gap: 16, maxWidth: 600, width: '100%', alignSelf: 'center' }}
      keyboardShouldPersistTaps="handled"
      bottomOffset={24}
    >
      <View style={{ paddingTop: 8, gap: 4 }}>
        <Text style={[s.eyebrow, { color: c.teal }]}>Your challenge</Text>
        <Text style={[s.title, { color: c.forestDeep }]} accessibilityRole="header">Settings</Text>
      </View>
      <PersistedError />

      <Section title="Target and dates" hint="Dates use YYYY-MM-DD. Runs outside a new range are kept safely and return if you widen it again.">
        <Field label="Marathon target" value={target} onChange={(v) => { setTarget(v); setSetOk(false); }} testID="target-input" suffix="km" numeric />
        <View style={{ flexDirection: 'row', gap: 12 }}>
          <Field label="Start date" value={start} onChange={(v) => { setStart(v); setSetOk(false); }} testID="start-input" placeholder="2025-12-01" />
          <Field label="End date" value={end} onChange={(v) => { setEnd(v); setSetOk(false); }} testID="end-input" placeholder="2025-12-24" />
        </View>
        <InlineError testID="settings-error" message={setErr} />
        {setOk ? <Text style={[s.ok, { color: c.teal }]}>Saved. Your daily aim has been recalculated.</Text> : null}
        <View style={{ flexDirection: 'row', gap: 10 }}>
          <Button
            testID="restore-defaults"
            label="Dec 1–24, 42.2"
            variant="outline"
            style={{ flex: 1 }}
            onPress={() => {
              const y = new Date().getFullYear();
              setTarget('42.2');
              setStart(`${y}-12-01`);
              setEnd(`${y}-12-24`);
              setSetOk(false);
            }}
          />
          <Button testID="save-settings" label="Save" icon="check" onPress={saveSettings} busy={saving} disabled={!dirty} style={{ flex: 1 }} />
        </View>
      </Section>

      <Section title="Rest days" hint="Tap a date to rest or un-rest it. Rest days are left out of your daily aim. Days with a logged run must have the run deleted first.">
        <View style={s.chips}>
          {stats.dates.map((d) => {
            const on = state.daysOff.includes(d);
            const logged = state.entries[d] != null;
            const day = new Date(d + 'T12:00:00').getDate();
            return (
              <Pressable
                key={d}
                testID={`rest-chip-${d}`}
                accessibilityRole="switch"
                accessibilityState={{ checked: on }}
                accessibilityLabel={`Rest day ${pretty(d)}${logged ? ', has a run logged' : ''}`}
                disabled={saving}
                onPress={() => toggle(d)}
                style={({ pressed }) => [
                  s.chip,
                  {
                    backgroundColor: on ? c.terracotta : logged ? c.forest : c.background,
                    borderColor: on ? c.terracotta : c.border,
                    transform: [{ scale: pressed ? 0.92 : 1 }],
                  },
                ]}
              >
                <Text style={[s.chipText, { color: on || logged ? c.onDark : c.forest }]}>{day}</Text>
                {on ? <Feather name="moon" size={10} color={c.terracottaSoft} /> : logged ? <View style={[s.dot, { backgroundColor: c.lime }]} /> : null}
              </Pressable>
            );
          })}
        </View>
        <InlineError testID="rest-error" message={restErr} />
        {restSorted.length ? (
          <View style={{ gap: 8 }}>
            {restSorted.map((d) => (
              <View key={d} style={[s.restItem, { backgroundColor: c.background }]}>
                <Feather name="moon" size={15} color={c.terracotta} />
                <Text style={[s.restText, { color: c.forestDeep }]}>{pretty(d)}</Text>
                {(d < st.startDate || d > st.endDate) ? <Text style={[s.hint, { color: c.mutedForeground }]}>outside range</Text> : null}
                <Pressable
                  testID={`remove-rest-${d}`}
                  accessibilityRole="button"
                  accessibilityLabel={`Remove rest day ${pretty(d)}`}
                  onPress={() => toggle(d)}
                  hitSlop={10}
                  style={[s.remove, { backgroundColor: c.secondary }]}
                >
                  <Feather name="x" size={14} color={c.forest} />
                </Pressable>
              </View>
            ))}
          </View>
        ) : (
          <Text style={[s.hint, { color: c.mutedForeground }]}>No rest days yet. Every day counts toward your aim.</Text>
        )}
      </Section>

      <Section title="Reset progress" hint={`Clears every logged run (${loggedCount} ${loggedCount === 1 ? 'entry' : 'entries'}). Your target, dates and rest days stay exactly as they are.`}>
        <InlineError testID="reset-error" message={resetErr} />
        {resetOk ? <Text style={[s.ok, { color: c.teal }]}>Progress cleared. A fresh start.</Text> : null}
        {resetStep === 0 ? (
          <Button testID="reset-progress" label="Reset all runs" variant="outline" icon="rotate-ccw" onPress={() => { setResetStep(1); setResetOk(false); }} disabled={loggedCount === 0} />
        ) : (
          <View style={[s.confirm, { backgroundColor: c.terracottaSoft }]} testID="reset-confirm">
            <Text style={[s.confirmText, { color: '#6B2A1A' }]}>
              Delete all {loggedCount} logged {loggedCount === 1 ? 'run' : 'runs'}, including any outside the current dates? This cannot be undone. Settings and rest days are kept.
            </Text>
            <View style={{ flexDirection: 'row', gap: 10 }}>
              <Button testID="cancel-reset" label="Cancel" variant="outline" onPress={() => setResetStep(0)} style={{ flex: 1 }} />
              <Button testID="confirm-reset" label="Reset" variant="danger" busy={saving} onPress={doReset} style={{ flex: 1 }} />
            </View>
          </View>
        )}
      </Section>

      <Text style={[s.footer, { color: c.mutedForeground }]}>
        Target {formatKm(st.targetKm)} km · {stats.dates.length} days · stored only on this device
      </Text>
    </KeyboardAwareScrollViewCompat>
  );
}

const s = StyleSheet.create({
  eyebrow: { fontFamily: F.s, fontSize: 12.5, letterSpacing: 1.6, textTransform: 'uppercase' },
  title: { fontFamily: F.b, fontSize: 34, letterSpacing: -1 },
  section: { borderRadius: 24, padding: 18, gap: 14, borderWidth: 1 },
  secTitle: { fontFamily: F.b, fontSize: 18 },
  hint: { fontFamily: F.r, fontSize: 13, lineHeight: 19 },
  label: { fontFamily: F.s, fontSize: 13 },
  field: { flexDirection: 'row', alignItems: 'center', borderRadius: 14, borderWidth: 1, paddingHorizontal: 14 },
  input: { flex: 1, fontFamily: F.s, fontSize: 16, paddingVertical: 12 },
  ok: { fontFamily: F.s, fontSize: 13.5 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: { width: 44, height: 44, borderRadius: 13, borderWidth: 1, alignItems: 'center', justifyContent: 'center', gap: 1 },
  chipText: { fontFamily: F.b, fontSize: 15 },
  dot: { width: 5, height: 5, borderRadius: 3 },
  restItem: { flexDirection: 'row', alignItems: 'center', gap: 10, padding: 12, borderRadius: 14 },
  restText: { fontFamily: F.s, fontSize: 14.5, flex: 1 },
  remove: { width: 28, height: 28, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  confirm: { padding: 14, borderRadius: 18, gap: 12 },
  confirmText: { fontFamily: F.m, fontSize: 14, lineHeight: 20 },
  footer: { fontFamily: F.m, fontSize: 12, textAlign: 'center', marginTop: 4 },
});
