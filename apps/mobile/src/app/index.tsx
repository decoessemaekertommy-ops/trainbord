import type { Session } from '@supabase/supabase-js';
import { font, radius } from '@trainbord/tokens';
import { useCallback, useEffect, useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, RefreshControl, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { supabase } from '@/lib/supabase';
import { Button, c, Field, kindColor, type } from '@/lib/ui';

export default function Home() {
  const [session, setSession] = useState<Session | null | undefined>(undefined);
  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setSession(data.session));
    const { data } = supabase.auth.onAuthStateChange((_e, s) => setSession(s));
    return () => data.subscription.unsubscribe();
  }, []);
  if (session === undefined) return null;
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: c.ground }}>
      {session ? <Today userId={session.user.id} /> : <SignIn />}
    </SafeAreaView>
  );
}

function SignIn() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const submit = async () => {
    setBusy(true); setError('');
    const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
    setBusy(false);
    if (error) setError(error.code === 'email_not_confirmed' ? 'Confirm your e-mail address first. The link is in your inbox.' : 'That e-mail address and password do not match.');
  };
  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1, justifyContent: 'center', padding: 24 }}>
      <Text style={[type.display, { fontSize: font.size['4xl'], marginBottom: 8 }]}>Trainbord</Text>
      <Text style={[type.muted, { fontSize: font.size.md, marginBottom: 32 }]}>Sign in to see today&apos;s training.</Text>
      <Field label="E-mail address" value={email} onChangeText={setEmail} autoCapitalize="none" autoComplete="email" keyboardType="email-address" />
      <Field label="Password" value={password} onChangeText={setPassword} secureTextEntry autoComplete="current-password" />
      {!!error && <Text accessibilityRole="alert" style={[type.text, { color: c.danger, marginBottom: 16 }]}>{error}</Text>}
      <Button title="Sign in" onPress={submit} busy={busy} />
    </KeyboardAvoidingView>
  );
}

type Workout = { id: string; title: string; kind: 'strength' | 'run' | 'hybrid' | 'conditioning' | 'mobility' | 'other'; status: string; scheduled_at: string | null; workout_exercises: { count: number }[] };

function Today({ userId }: { userId: string }) {
  const [name, setName] = useState('');
  const [items, setItems] = useState<Workout[] | null>(null);
  const [error, setError] = useState(false);

  const load = useCallback(async () => {
    const start = new Date(); start.setHours(0, 0, 0, 0);
    const end = new Date(start); end.setDate(end.getDate() + 7);
    const [me, list] = await Promise.all([
      supabase.from('athletes').select('id, first_name').eq('user_id', userId).single(),
      supabase.from('workouts').select('id, title, kind, status, scheduled_at, workout_exercises(count), athletes!inner(user_id)')
        .eq('athletes.user_id', userId).gte('scheduled_at', start.toISOString()).lt('scheduled_at', end.toISOString())
        .order('scheduled_at'),
    ]);
    setError(!!(me.error || list.error));
    setName(me.data?.first_name ?? '');
    setItems((list.data as Workout[] | null) ?? []);
  }, [userId]);
  useEffect(() => { load(); }, [load]);

  const day = (iso: string) => new Date(iso).toLocaleDateString('en-GB', { weekday: 'short' });
  const time = (iso: string) => new Date(iso).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });
  const isToday = (iso: string) => new Date(iso).toDateString() === new Date().toDateString();
  const today = items?.filter((w) => w.scheduled_at && isToday(w.scheduled_at)) ?? [];
  const later = items?.filter((w) => w.scheduled_at && !isToday(w.scheduled_at)) ?? [];

  return (
    <ScrollView contentContainerStyle={{ padding: 20, paddingBottom: 48 }} refreshControl={<RefreshControl tintColor={c.muted} refreshing={false} onRefresh={load} />}>
      <Text style={type.muted}>{new Date().toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' })}</Text>
      <Text style={[type.display, { fontSize: font.size['3xl'], marginTop: 4 }]}>{name ? `Today, ${name}` : 'Today'}</Text>

      {error && <Text accessibilityRole="alert" style={[type.text, { color: c.danger, marginTop: 16 }]}>Your training could not be loaded. Pull down to try again.</Text>}

      {items && !today.length && (
        <View style={{ marginTop: 24, borderRadius: radius.lg, borderWidth: 1, borderStyle: 'dashed', borderColor: c.line, padding: 20 }}>
          <Text style={type.strong}>Rest day</Text>
          <Text style={[type.muted, { marginTop: 4 }]}>Nothing planned for today.</Text>
        </View>
      )}
      {today.map((w) => <Card key={w.id} w={w} when={time(w.scheduled_at!)} big />)}

      {!!later.length && <Text style={[type.strong, { marginTop: 32, marginBottom: 4 }]}>Coming up</Text>}
      {later.map((w) => <Card key={w.id} w={w} when={`${day(w.scheduled_at!)} ${time(w.scheduled_at!)}`} />)}

      <Pressable accessibilityRole="button" onPress={() => supabase.auth.signOut()} style={{ marginTop: 40, minHeight: 44, justifyContent: 'center' }}>
        <Text style={[type.muted, { textDecorationLine: 'underline' }]}>Sign out</Text>
      </Pressable>
    </ScrollView>
  );
}

function Card({ w, when, big }: { w: Workout; when: string; big?: boolean }) {
  const n = w.workout_exercises[0]?.count ?? 0;
  return (
    <View style={{ marginTop: 12, borderRadius: radius.lg, backgroundColor: c.surface, padding: big ? 20 : 16, borderTopWidth: 3, borderTopColor: kindColor(w.kind) }}>
      <Text style={type.muted}>{when}{w.status === 'completed' ? ' · done' : ''}</Text>
      <Text style={[type.display, { fontSize: big ? font.size['2xl'] : font.size.xl, marginTop: 4 }]}>{w.title}</Text>
      {n > 0 && <Text style={[type.muted, { marginTop: 4 }]}>{n} {n === 1 ? 'exercise' : 'exercises'}</Text>}
    </View>
  );
}
