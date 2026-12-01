import React from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { Feather, MaterialCommunityIcons } from '@expo/vector-icons';
import { useColors } from '@/hooks/useColors';
import { useChallenge } from '@/context/ChallengeContext';
import { formatKm } from '@/lib/challenge';
import { F, Gate, PersistedError, TreeRow, useBottomPad, useTopPad } from '@/components/ui';

export default function Milestones() {
  return (
    <Gate>
      <Inner />
    </Gate>
  );
}

function Inner() {
  const c = useColors();
  const { stats } = useChallenge();
  const top = useTopPad();
  const bottom = useBottomPad();
  const list = [
    { key: 'first', title: 'First steps', desc: 'Log your first run', km: 0, done: stats.completedDays > 0, icon: 'shoe-print' as const },
    { key: '10', title: '10 km', desc: 'Double figures', km: 10, done: stats.totalKm >= 10, icon: 'pine-tree' as const },
    { key: 'half', title: 'Half marathon', desc: '21.1 km behind you', km: 21.1, done: stats.totalKm >= 21.1, icon: 'pine-tree-box' as const },
    { key: '30', title: '30 km', desc: 'The long final stretch', km: 30, done: stats.totalKm >= 30, icon: 'forest' as const },
    { key: 'full', title: 'Marathon', desc: 'The full 42.20 km', km: 42.2, done: stats.totalKm >= 42.2, icon: 'star-four-points' as const },
  ];
  const earned = list.filter((m) => m.done).length;

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: c.background }}
      contentContainerStyle={{ paddingTop: top, paddingBottom: bottom, paddingHorizontal: 20, gap: 16, maxWidth: 600, width: '100%', alignSelf: 'center' }}
    >
      <View style={{ paddingTop: 8, flexDirection: 'row', alignItems: 'flex-end' }}>
        <View style={{ flex: 1, gap: 4 }}>
          <Text style={[s.eyebrow, { color: c.teal }]}>{earned} of {list.length} earned</Text>
          <Text style={[s.title, { color: c.forestDeep }]} accessibilityRole="header">Milestones</Text>
        </View>
        <TreeRow size={24} />
      </View>
      <PersistedError />
      <View style={{ gap: 0 }}>
        {list.map((m, i) => {
          const pct = m.km > 0 ? Math.min(1, stats.totalKm / m.km) : m.done ? 1 : 0;
          const last = i === list.length - 1;
          return (
            <View key={m.key} style={{ flexDirection: 'row', gap: 14 }} testID={`milestone-${m.key}`} accessibilityLabel={`${m.title}, ${m.done ? 'earned' : 'not yet earned'}`}>
              <View style={{ alignItems: 'center', width: 52 }}>
                <View style={[s.badge, { backgroundColor: m.done ? c.forest : c.card, borderColor: m.done ? c.forest : c.border }]}>
                  <MaterialCommunityIcons name={m.icon} size={24} color={m.done ? c.lime : c.mutedForeground} />
                </View>
                {!last ? <View style={[s.line, { backgroundColor: m.done ? c.teal : c.border }]} /> : null}
              </View>
              <View style={[s.card, { backgroundColor: m.done ? c.card : 'transparent', borderColor: c.border }]}>
                <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
                  <Text style={[s.mTitle, { color: c.forestDeep }]}>{m.title}</Text>
                  {m.done ? <Feather name="check-circle" size={18} color={c.teal} /> : null}
                </View>
                <Text style={[s.desc, { color: c.mutedForeground }]}>{m.desc}</Text>
                {!m.done && m.km > 0 ? (
                  <View style={{ gap: 6, marginTop: 6 }}>
                    <View style={[s.track, { backgroundColor: c.secondary }]}>
                      <View style={[s.fill, { backgroundColor: c.teal, width: `${pct * 100}%` }]} />
                    </View>
                    <Text style={[s.desc, { color: c.forest }]}>{formatKm(Math.max(0, m.km - stats.totalKm))} km to go</Text>
                  </View>
                ) : null}
              </View>
            </View>
          );
        })}
      </View>
    </ScrollView>
  );
}

const s = StyleSheet.create({
  eyebrow: { fontFamily: F.s, fontSize: 12.5, letterSpacing: 1.6, textTransform: 'uppercase' },
  title: { fontFamily: F.b, fontSize: 34, letterSpacing: -1 },
  badge: { width: 52, height: 52, borderRadius: 18, borderWidth: 1.5, alignItems: 'center', justifyContent: 'center' },
  line: { width: 3, flex: 1, borderRadius: 2, marginVertical: 4, minHeight: 20 },
  card: { flex: 1, borderRadius: 20, padding: 16, borderWidth: 1, marginBottom: 14, gap: 2 },
  mTitle: { fontFamily: F.b, fontSize: 17 },
  desc: { fontFamily: F.m, fontSize: 13.5 },
  track: { height: 8, borderRadius: 4, overflow: 'hidden' },
  fill: { height: '100%', borderRadius: 4 },
});
