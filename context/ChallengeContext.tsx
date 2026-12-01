import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { AppState } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  calculateStats, createInitialState, dateKey, decodeState, validateSettings,
  withDistance, withoutDistance, withToggledDayOff,
  type ChallengeSettings, type ChallengeState,
} from '@/lib/challenge';

const STORAGE_KEY = '@december-marathon/challenge/v1';

interface ChallengeContextValue {
  state: ChallengeState;
  stats: ReturnType<typeof calculateStats>;
  today: string;
  loading: boolean;
  error: string | null;
  saving: boolean;
  reload: () => Promise<void>;
  saveDistance: (date: string, km: number) => Promise<void>;
  deleteDistance: (date: string) => Promise<void>;
  toggleDayOff: (date: string) => Promise<void>;
  updateSettings: (settings: ChallengeSettings) => Promise<void>;
  resetProgress: () => Promise<void>;
}

const ChallengeContext = createContext<ChallengeContextValue | null>(null);

export function ChallengeProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<ChallengeState>(() => createInitialState());
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [today, setToday] = useState(() => dateKey());
  const stateRef = useRef(state);
  const ready = useRef(false);
  const queue = useRef<Promise<void>>(Promise.resolve());
  const pending = useRef(0);

  const reload = useCallback(async () => {
    ready.current = false;
    setLoading(true);
    setError(null);
    try {
      const raw = await AsyncStorage.getItem(STORAGE_KEY);
      const loaded = raw === null ? createInitialState() : decodeState(raw);
      stateRef.current = loaded;
      setState(loaded);
      ready.current = true;
    } catch {
      setError('Your saved challenge could not be loaded. Nothing has been overwritten. Please retry.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { void reload(); }, [reload]);
  useEffect(() => {
    const refresh = () => setToday(dateKey());
    const interval = setInterval(refresh, 30000);
    const subscription = AppState.addEventListener('change', status => { if (status === 'active') refresh(); });
    return () => { clearInterval(interval); subscription.remove(); };
  }, []);

  const mutate = useCallback((transform: (previous: ChallengeState) => ChallengeState): Promise<void> => {
    if (!ready.current) return Promise.reject(new Error('Please load your saved challenge before making changes.'));
    pending.current += 1;
    setSaving(true);
    const operation = queue.current.then(async () => {
      const next = transform(stateRef.current);
      try {
        await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      } catch {
        throw new Error('Could not save on this device. Your previous data is unchanged. Please try again.');
      }
      stateRef.current = next;
      setState(next);
    });
    queue.current = operation.catch(() => {});
    return operation.finally(() => {
      pending.current -= 1;
      if (pending.current === 0) setSaving(false);
    });
  }, []);

  const saveDistance = useCallback((date: string, km: number) => mutate(previous => withDistance(previous, date, km)), [mutate]);
  const deleteDistance = useCallback((date: string) => mutate(previous => withoutDistance(previous, date)), [mutate]);
  const toggleDayOff = useCallback((date: string) => mutate(previous => withToggledDayOff(previous, date)), [mutate]);
  const updateSettings = useCallback((settings: ChallengeSettings) => mutate(previous => {
    validateSettings(settings);
    return { ...previous, settings: { ...settings } };
  }), [mutate]);
  const resetProgress = useCallback(() => mutate(previous => ({ ...previous, entries: {} })), [mutate]);
  const stats = useMemo(() => calculateStats(state, today), [state, today]);
  const value = useMemo(() => ({
    state, stats, today, loading, error, saving, reload, saveDistance,
    deleteDistance, toggleDayOff, updateSettings, resetProgress,
  }), [state, stats, today, loading, error, saving, reload, saveDistance, deleteDistance, toggleDayOff, updateSettings, resetProgress]);

  return <ChallengeContext.Provider value={value}>{children}</ChallengeContext.Provider>;
}

export function useChallenge(): ChallengeContextValue {
  const context = useContext(ChallengeContext);
  if (!context) throw new Error('useChallenge must be used inside ChallengeProvider.');
  return context;
}
