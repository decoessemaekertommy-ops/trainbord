// The athlete app is dark only (training happens in gyms and outside at night); colours come from @trainbord/tokens.
import { discipline, font, palette, radius } from '@trainbord/tokens';
import type { ComponentProps } from 'react';
import { ActivityIndicator, Pressable, Text, TextInput } from 'react-native';

export const c = palette.dark;
export const kindColor = (kind: keyof typeof discipline) => c[discipline[kind]];

export const type = {
  display: { fontFamily: 'BarlowCondensed_800ExtraBold', color: c.ink },
  text: { fontFamily: 'Barlow_400Regular', fontSize: font.size.md, color: c.ink },
  strong: { fontFamily: 'Barlow_600SemiBold', fontSize: font.size.md, color: c.ink },
  muted: { fontFamily: 'Barlow_400Regular', fontSize: font.size.sm, color: c.muted },
} as const;

export function Button({ title, onPress, busy }: { title: string; onPress: () => void; busy?: boolean }) {
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      disabled={busy}
      style={({ pressed }) => ({
        minHeight: 48, borderRadius: radius.md, backgroundColor: pressed ? c.emberInk : c.ember,
        alignItems: 'center', justifyContent: 'center', transform: [{ scale: pressed ? 0.98 : 1 }],
      })}>
      {busy ? <ActivityIndicator color="#fff" /> : <Text style={[type.strong, { color: '#fff' }]}>{title}</Text>}
    </Pressable>
  );
}

export function Field({ label, ...props }: { label: string } & ComponentProps<typeof TextInput>) {
  return (
    <>
      <Text style={[type.strong, { fontSize: font.size.sm, marginBottom: 6 }]}>{label}</Text>
      <TextInput
        accessibilityLabel={label}
        placeholderTextColor={c.muted}
        style={[type.text, { minHeight: 48, borderRadius: radius.md, borderWidth: 1, borderColor: c.line, backgroundColor: c.raised, paddingHorizontal: 14, marginBottom: 16 }]}
        {...props}
      />
    </>
  );
}
