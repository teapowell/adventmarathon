import React, { useEffect, useRef } from 'react';
import { Animated, Platform, Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { Feather, MaterialCommunityIcons } from '@expo/vector-icons';
import { router } from 'expo-router';
import * as Haptics from 'expo-haptics';
import { useColors } from '@/hooks/useColors';
import { useChallenge } from '@/context/ChallengeContext';
import { formatKm } from '@/lib/challenge';
import { F, Gate, PersistedError, TreeRow, useBottomPad, useTopPad } from '@/components/ui';

const d = (k: string) => new Date(k + 'T12:00:00');
const WD = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export default function Home() {
  return (
    <Gate>
      <HomeInner />
    </Gate>
  );
}

function HomeInner() {
  const c = useColors();
  const { state, stats, today } = useChallenge();
  const top = useTopPad();
  const bottom = useBottomPad();
  const { width } = useWindowDimensions();
  const contentW = Math.min(width, 560) - 40;
  const gap = 10;
  const tileW = Math.floor((contentW - gap * 3) / 4);

  const { settings, entries, daysOff } = state;
  const ended = today > settings.endDate;
  const notStarted = today < settings.startDate;
  const remainingDays = stats.eligibleDates.length;

  let aimLabel = 'Aim for';
  let aimFigure: string | null = stats.dailyKm != null ? formatKm(stats.dailyKm) : null;
  let aimNote = '';
  if (stats.completed) {
    aimLabel = 'Target reached';
    aimFigure = null;
    aimNote = `You have run the full ${formatKm(settings.targetKm)} km. Anything more is pure December joy.`;
  } else if (stats.dailyKm == null) {
    aimLabel = 'No running days left';
    aimNote = ended
      ? `The challenge window has closed with ${formatKm(stats.remainingKm)} km still to go. You can still log missed past days, or extend the end date in Settings.`
      : `Every remaining date is a rest day or already logged. Free up a rest day in Settings, or log a missed past day, to cover the last ${formatKm(stats.remainingKm)} km.`;
  } else {
    aimNote = `per running day across ${remainingDays} remaining ${remainingDays === 1 ? 'day' : 'days'}${notStarted ? ' (challenge not started yet)' : ''}`;
  }

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: c.background }}
      contentContainerStyle={{ paddingTop: top, paddingBottom: bottom, paddingHorizontal: 20, alignItems: 'center' }}
      showsVerticalScrollIndicator={false}
      testID="home-scroll"
    >
      <View style={{ width: contentW, gap: 18 }}>
        <View style={s.header}>
          <View style={{ flex: 1 }}>
            <Text style={[s.eyebrow, { color: c.teal }]}>
              {MON[d(settings.startDate).getMonth()]} {d(settings.startDate).getDate()} – {MON[d(settings.endDate).getMonth()]} {d(settings.endDate).getDate()}
            </Text>
            <Text style={[s.title, { color: c.forestDeep }]} accessibilityRole="header">
              Advent{'\n'}Marathon
            </Text>
          </View>
          <TreeRow size={30} />
        </View>

        <PersistedError />

        <View testID="aim-card" style={[s.aim, { backgroundColor: c.forest }]}>
          <View style={{ flex: 1, gap: 4 }}>
            <Text style={[s.aimLabel, { color: c.tealSoft }]}>{aimLabel}</Text>
            {aimFigure ? (
              <Text style={[s.aimFig, { color: c.lime }]} testID="daily-km" accessibilityLabel={`Aim for ${aimFigure} kilometres per running day`}>
                {aimFigure}
                <Text style={[s.aimUnit, { color: c.lime }]}> km</Text>
              </Text>
            ) : null}
            <Text style={[s.aimNote, { color: c.onDark }]}>{aimNote}</Text>
          </View>
          <MaterialCommunityIcons
            name={stats.completed ? 'star-four-points' : 'run-fast'}
            size={34}
            color={stats.completed ? c.lime : c.tealSoft}
          />
        </View>

        <View style={[s.grid, { gap }]} testID="calendar-grid">
          {stats.dates.map((date, i) => {
            const km = entries[date];
            const logged = km != null && km > 0;
            const rest = daysOff.includes(date);
            const isToday = date === today;
            const future = date > today;
            return (
              <Tile
                key={date}
                index={i}
                date={date}
                width={tileW}
                km={logged ? km : null}
                rest={rest}
                isToday={isToday}
                future={future}
                plannedKm={stats.eligibleDates.includes(date) ? stats.dailyKm : null}
              />
            );
          })}
        </View>

        <View style={s.legend}>
          <Legend color={c.forest} label="Run logged" />
          <Legend color={c.teal} label="Today" ring />
          <Legend color={c.terracotta} label="Rest day" />
          <Legend color={c.card} label="Upcoming" />
        </View>

        <Progress />
      </View>
    </ScrollView>
  );
}

function Legend({ color, label, ring }: { color: string; label: string; ring?: boolean }) {
  const c = useColors();
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
      <View
        style={{
          width: 12,
          height: 12,
          borderRadius: 4,
          backgroundColor: ring ? 'transparent' : color,
          borderWidth: ring ? 2 : 1,
          borderColor: ring ? color : c.border,
        }}
      />
      <Text style={{ fontFamily: F.m, fontSize: 12, color: c.mutedForeground }}>{label}</Text>
    </View>
  );
}

function Tile(p: { index: number; date: string; width: number; km: number | null; plannedKm: number | null; rest: boolean; isToday: boolean; future: boolean }) {
  const c = useColors();
  const native = Platform.OS !== 'web';
  const appear = useRef(new Animated.Value(0)).current;
  const press = useRef(new Animated.Value(1)).current;
  useEffect(() => {
    Animated.timing(appear, { toValue: 1, duration: 380, delay: p.index * 22, useNativeDriver: native }).start();
  }, [appear, p.index, native]);

  const dt = d(p.date);
  let bg = c.card;
  let fg: string = c.forest;
  let sub: string = c.mutedForeground;
  if (p.km != null) {
    bg = c.forest;
    fg = c.onDark;
    sub = c.tealSoft;
  } else if (p.rest) {
    bg = c.terracotta;
    fg = c.onDark;
    sub = c.terracottaSoft;
  } else if (!p.future) {
    bg = c.secondary;
  }
  const status = p.km != null ? `${formatKm(p.km)} km logged` : p.rest ? 'rest day' : p.plannedKm != null ? `${formatKm(p.plannedKm)} km to run` : 'not logged';

  return (
    <Animated.View
      style={{
        width: p.width,
        opacity: appear,
        transform: [
          { translateY: appear.interpolate({ inputRange: [0, 1], outputRange: [10, 0] }) },
          { scale: press },
        ],
      }}
    >
      <Pressable
        testID={`tile-${p.date}`}
        accessibilityRole="button"
        accessibilityLabel={`${WD[dt.getDay()]} ${dt.getDate()} ${MON[dt.getMonth()]}, ${status}${p.isToday ? ', today' : ''}`}
        onPressIn={() => Animated.spring(press, { toValue: 0.93, useNativeDriver: native, speed: 40 }).start()}
        onPressOut={() => Animated.spring(press, { toValue: 1, useNativeDriver: native, speed: 20, bounciness: 8 }).start()}
        onPress={() => {
          if (Platform.OS !== 'web') Haptics.selectionAsync().catch(() => {});
          router.push({ pathname: '/day/[date]', params: { date: p.date } });
        }}
        style={[
          s.tile,
          {
            height: p.width * 1.02,
            backgroundColor: bg,
            borderColor: p.isToday ? c.teal : 'transparent',
            borderWidth: p.isToday ? 2.5 : 0,
            shadowColor: c.forestDeep,
          },
        ]}
      >
        <View style={s.tileTop}>
          <Text style={[s.tileDay, { color: fg }]}>{dt.getDate()}</Text>
          {p.rest ? (
            <Feather name="moon" size={13} color={sub} />
          ) : p.km != null ? (
            <MaterialCommunityIcons name="pine-tree" size={14} color={c.lime} />
          ) : p.future ? (
            <Feather name="lock" size={11} color={c.border} />
          ) : null}
        </View>
        {p.km != null || p.plannedKm != null ? (
          <View style={{ gap: 1 }}>
            <Text
              testID={`${p.km != null ? 'logged' : 'planned'}-km-${p.date}`}
              style={[s.tileKm, { color: p.km != null ? c.lime : c.forest }]}
              numberOfLines={1}
              adjustsFontSizeToFit
            >
              {formatKm(p.km ?? p.plannedKm!)}
              <Text style={s.tileUnit}> km</Text>
            </Text>
            <Text style={[s.tileSub, { color: sub }]}>{p.km != null ? 'Logged' : 'To run'}</Text>
          </View>
        ) : (
          <Text style={[s.tileSub, { color: sub }]} numberOfLines={1}>
            {p.rest ? 'Rest' : 'Not logged'}
          </Text>
        )}
      </Pressable>
    </Animated.View>
  );
}

function Progress() {
  const c = useColors();
  const { stats, state } = useChallenge();
  const pct = Math.max(0, Math.min(100, stats.percent));
  const w = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.spring(w, { toValue: pct, useNativeDriver: false, speed: 6, bounciness: 4 }).start();
  }, [pct, w]);
  return (
    <View testID="progress-tracker" style={[s.prog, { backgroundColor: c.card, borderColor: c.border }]}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end' }}>
        <View>
          <Text style={[s.progLabel, { color: c.mutedForeground }]}>Run so far</Text>
          <Text style={[s.progBig, { color: c.forestDeep }]} testID="total-km">
            {formatKm(stats.totalKm)}
            <Text style={[s.progOf, { color: c.mutedForeground }]}> / {formatKm(state.settings.targetKm)} km</Text>
          </Text>
        </View>
        <View style={[s.pctPill, { backgroundColor: c.forest }]}>
          <Text style={[s.pctText, { color: c.lime }]} testID="percent">{Math.round(pct * 10) / 10}%</Text>
        </View>
      </View>
      <View
        style={[s.track, { backgroundColor: c.secondary }]}
        accessibilityRole="progressbar"
        accessibilityValue={{ min: 0, max: 100, now: Math.round(pct) }}
      >
        <Animated.View
          style={[
            s.fill,
            {
              backgroundColor: c.teal,
              width: w.interpolate({ inputRange: [0, 100], outputRange: ['0%', '100%'] }),
            },
          ]}
        >
          <View style={[s.fillTip, { backgroundColor: c.lime }]} />
        </Animated.View>
      </View>
      <View style={{ flexDirection: 'row', gap: 12 }}>
        <Stat label="Left to run" value={`${formatKm(stats.remainingKm)} km`} accent={stats.completed ? c.teal : c.terracotta} testID="remaining-km" />
        <Stat label="Days run" value={`${stats.completedDays}`} accent={c.forest} />
      </View>
    </View>
  );
}

function Stat({ label, value, accent, testID }: { label: string; value: string; accent: string; testID?: string }) {
  const c = useColors();
  return (
    <View style={[s.stat, { backgroundColor: c.background }]} testID={testID}>
      <View style={{ width: 4, alignSelf: 'stretch', borderRadius: 2, backgroundColor: accent }} />
      <View>
        <Text style={[s.progLabel, { color: c.mutedForeground }]}>{label}</Text>
        <Text style={{ fontFamily: F.b, fontSize: 18, color: c.forestDeep }}>{value}</Text>
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'flex-end', paddingTop: 8 },
  eyebrow: { fontFamily: F.s, fontSize: 12.5, letterSpacing: 1.6, textTransform: 'uppercase', marginBottom: 6 },
  title: { fontFamily: F.b, fontSize: 34, lineHeight: 38, letterSpacing: -1 },
  aim: { borderRadius: 24, padding: 20, flexDirection: 'row', gap: 12, alignItems: 'flex-start' },
  aimLabel: { fontFamily: F.s, fontSize: 13, letterSpacing: 1, textTransform: 'uppercase' },
  aimFig: { fontFamily: F.b, fontSize: 44, letterSpacing: -1.5, lineHeight: 50 },
  aimUnit: { fontFamily: F.s, fontSize: 18, letterSpacing: 0 },
  aimNote: { fontFamily: F.r, fontSize: 14, lineHeight: 20, opacity: 0.9 },
  grid: { flexDirection: 'row', flexWrap: 'wrap' },
  tile: {
    borderRadius: 18,
    padding: 10,
    justifyContent: 'space-between',
    shadowOpacity: 0.12,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 3 },
    elevation: 2,
  },
  tileTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' },
  tileDay: { fontFamily: F.b, fontSize: 20, letterSpacing: -0.5 },
  tileKm: { fontFamily: F.b, fontSize: 15 },
  tileUnit: { fontFamily: F.m, fontSize: 10 },
  tileSub: { fontFamily: F.m, fontSize: 11.5 },
  legend: { flexDirection: 'row', flexWrap: 'wrap', gap: 14, justifyContent: 'center' },
  prog: { borderRadius: 24, padding: 20, gap: 16, borderWidth: 1 },
  progLabel: { fontFamily: F.m, fontSize: 12.5, letterSpacing: 0.3 },
  progBig: { fontFamily: F.b, fontSize: 32, letterSpacing: -1 },
  progOf: { fontFamily: F.s, fontSize: 15, letterSpacing: 0 },
  pctPill: { borderRadius: 999, paddingHorizontal: 14, paddingVertical: 8 },
  pctText: { fontFamily: F.b, fontSize: 17 },
  track: { height: 16, borderRadius: 999, overflow: 'hidden' },
  fill: { height: '100%', borderRadius: 999, justifyContent: 'center', alignItems: 'flex-end', paddingRight: 4 },
  fillTip: { width: 8, height: 8, borderRadius: 4 },
  stat: { flex: 1, flexDirection: 'row', gap: 10, padding: 12, borderRadius: 16 },
});
