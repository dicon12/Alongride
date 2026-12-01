import React, { useState } from 'react';
import {
  View, Text, Pressable, TextInput, ScrollView, ActivityIndicator, StyleSheet,
} from 'react-native';
import { colors, mono, boardRadius, radius, shadow } from './theme';
import { formatTime } from './api';

const focusRing = { outlineColor: colors.indigo, outlineWidth: 3, outlineStyle: 'solid', outlineOffset: 2 };

export function Screen({ children, scroll = true, style }) {
  if (!scroll) {
    return <View style={[{ flex: 1, backgroundColor: colors.paper, padding: 20, gap: 16 }, style]}>{children}</View>;
  }
  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: colors.paper }}
      contentContainerStyle={[{ padding: 20, paddingBottom: 48, gap: 16, width: '100%', maxWidth: 640, alignSelf: 'center' }, style]}
      keyboardShouldPersistTaps="handled"
    >
      {children}
    </ScrollView>
  );
}

export function Button({ title, onPress, variant = 'primary', loading, disabled, style, accessibilityLabel }) {
  const [focused, setFocused] = useState(false);
  const v = {
    primary: { bg: colors.ochre, fg: colors.ink, border: colors.ochreDark },
    secondary: { bg: colors.ink, fg: colors.paper, border: colors.ink },
    ghost: { bg: 'transparent', fg: colors.ink, border: colors.line },
  }[variant];
  const off = disabled || loading;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel || title}
      accessibilityState={{ disabled: !!off, busy: !!loading }}
      onPress={off ? undefined : onPress}
      onFocus={() => setFocused(true)}
      onBlur={() => setFocused(false)}
      style={({ pressed }) => [{
        minHeight: 52, minWidth: 48, paddingHorizontal: 24, borderRadius: 999,
        alignItems: 'center', justifyContent: 'center', flexDirection: 'row', gap: 8,
        backgroundColor: v.bg, borderWidth: 1.5, borderColor: v.border,
        opacity: off ? 0.55 : 1, transform: [{ scale: pressed ? 0.98 : 1 }],
      }, variant === 'primary' && shadow, focused && focusRing, style]}
    >
      {loading && <ActivityIndicator color={v.fg} />}
      <Text style={{ color: v.fg, fontWeight: '800', fontSize: 16, letterSpacing: 0.2 }}>{title}</Text>
    </Pressable>
  );
}

export const Field = React.forwardRef(function Field({ label, error, style, ...props }, ref) {
  const [focused, setFocused] = useState(false);
  return (
    <View style={{ gap: 6 }}>
      <Text style={s.label}>{label}</Text>
      <TextInput
        accessibilityLabel={label}
        placeholderTextColor="#7b8478"
        ref={ref}
        {...props}
        onFocus={(e) => { setFocused(true); props.onFocus && props.onFocus(e); }}
        onBlur={(e) => { setFocused(false); props.onBlur && props.onBlur(e); }}
        style={[s.input, focused && { borderColor: colors.indigo, borderWidth: 2, outlineStyle: 'none' }, style]}
      />
      {error ? <ErrorText>{error}</ErrorText> : null}
    </View>
  );
});

export function ChipPicker({ label, options, value, onChange }) {
  return (
    <View style={{ gap: 8 }}>
      <Text style={s.label}>{label}</Text>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }} accessibilityRole="radiogroup">
        {options.map((o) => {
          const sel = o === value;
          return (
            <Pressable
              key={o}
              accessibilityRole="radio"
              accessibilityLabel={`${label}: ${o}`}
              accessibilityState={{ selected: sel }}
              onPress={() => onChange(sel ? '' : o)}
              style={({ focused }) => [{
                minHeight: 44, paddingHorizontal: 16, borderRadius: 999, justifyContent: 'center',
                borderWidth: 1.5, borderColor: sel ? colors.ink : colors.line,
                backgroundColor: sel ? colors.ink : colors.white,
              }, focused && focusRing]}
            >
              <Text style={{ color: sel ? colors.paper : colors.charcoal, fontWeight: sel ? '800' : '600' }}>{sel ? '✓ ' : ''}{o}</Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

export function Card({ children, style }) {
  return (
    <View style={[{ backgroundColor: colors.white, borderRadius: radius.card, padding: 16, gap: 6, borderWidth: 1, borderColor: colors.line }, shadow, style]}>
      {children}
    </View>
  );
}

export function ErrorText({ children }) {
  if (!children) return null;
  return <View style={{ borderLeftWidth: 4, borderLeftColor: colors.alert, backgroundColor: '#F7E6E3', borderRadius: 8, padding: 12 }}>
      <Text accessibilityRole="alert" style={{ color: colors.alert, fontSize: 14, fontWeight: '600' }}>{children}</Text>
    </View>;
}

export function Badge({ text }) {
  return (
    <View style={{ backgroundColor: colors.trust, borderRadius: 999, paddingHorizontal: 8, paddingVertical: 3 }}>
      <Text style={{ color: colors.white, fontSize: 10, fontWeight: '800', letterSpacing: 0.8 }}>{text}</Text>
    </View>
  );
}

// Reserved slot for a map. Swap the body for a real map (e.g. react-native-maps
// natively, an embedded map on web) when a maps provider/key is chosen.
export function MapPlaceholder({ origin, destination, height = 180 }) {
  const label = origin && destination ? `${origin} to ${destination}` : 'Route';
  return (
    <View
      accessible
      accessibilityLabel={`Map placeholder: ${label}. Map coming soon.`}
      style={{
        height, borderRadius: 10, borderWidth: 1.5, borderColor: colors.line, borderStyle: 'dashed',
        backgroundColor: '#EBE6D6', alignItems: 'center', justifyContent: 'center', gap: 4, padding: 12,
      }}
    >
      <Text style={{ color: colors.ink, fontFamily: mono, fontWeight: '700', letterSpacing: 1 }}>MAP</Text>
      <Text style={{ color: colors.charcoal, textAlign: 'center' }}>{label}</Text>
      <Text style={{ color: colors.charcoal, opacity: 0.65, fontSize: 12 }}>Route map coming soon</Text>
    </View>
  );
}

// rides: [{id, origin, destination, time, seatsLeft, womenOnly}]
export function DepartureBoard({ rides, status = 'live', onPressRide, emptyText = 'No departures' }) {
  return (
    <View style={s.board}>
      <View style={s.boardHead}>
        <Text style={s.boardTitle}>NEXT DEPARTURES</Text>
        <Text style={s.boardStatus} accessibilityLabel={`Status: ${status}`}>● {status.toUpperCase()}</Text>
      </View>
      {rides.length === 0 && <Text style={[s.rowText, { padding: 14, opacity: 0.7 }]}>{emptyText}</Text>}
      {rides.map((r, i) => {
        const label = `${r.origin} to ${r.destination}, departs ${formatTime(r.time)}, ${r.seatsLeft ?? 'unknown'} seats left${r.womenOnly ? ', women only' : ''}`;
        const inner = (
          <View style={{ flex: 1, gap: 4 }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
              <Text style={s.rowRoute} numberOfLines={1}>{r.origin} → {r.destination}</Text>
              <View style={{ alignItems: 'flex-end', gap: 3 }}>
                <Text style={s.rowTime}>{formatTime(r.time)}</Text>
                <Text style={s.rowSeats}>{r.seatsLeft ?? '?'} seat{r.seatsLeft === 1 ? '' : 's'} left</Text>
              </View>
            </View>
            {r.womenOnly ? <View style={{ alignSelf: 'flex-start' }}><Badge text="WOMEN ONLY" /></View> : null}
          </View>
        );
        const rowStyle = [s.row, i > 0 && { borderTopWidth: 1, borderTopColor: 'rgba(245,242,232,0.12)' }];
        return onPressRide ? (
          <Pressable
            key={r.id ?? i}
            accessibilityRole="button"
            accessibilityLabel={label}
            onPress={() => onPressRide(r)}
            style={({ pressed, focused }) => [rowStyle, pressed && { backgroundColor: 'rgba(255,255,255,0.07)' },
              focused && { outlineColor: colors.ochreLight, outlineWidth: 2, outlineStyle: 'solid', outlineOffset: -2 }]}
          >
            {inner}
          </Pressable>
        ) : (
          <View key={r.id ?? i} accessible accessibilityLabel={label} style={rowStyle}>{inner}</View>
        );
      })}
    </View>
  );
}

const s = StyleSheet.create({
  label: { fontSize: 13, fontWeight: '700', color: colors.indigo, letterSpacing: 0.4, textTransform: 'uppercase' },
  input: {
    minHeight: 52, borderWidth: 1.5, borderColor: colors.line, borderRadius: radius.input,
    paddingHorizontal: 16, fontSize: 16, color: colors.charcoal, backgroundColor: colors.white,
  },
  board: { backgroundColor: colors.ink, borderRadius: boardRadius, overflow: 'hidden', borderTopWidth: 4, borderTopColor: colors.ochre, ...shadow },
  boardHead: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 14,
    borderBottomWidth: 1, borderBottomColor: 'rgba(245,242,232,0.2)',
  },
  boardTitle: { color: colors.ochre, fontFamily: mono, fontWeight: '700', letterSpacing: 1.5, fontSize: 13 },
  boardStatus: { color: colors.ochre, fontFamily: mono, fontSize: 12 },
  row: { flexDirection: 'row', paddingHorizontal: 16, paddingVertical: 14, minHeight: 60 },
  rowRoute: { color: colors.paper, fontFamily: mono, fontSize: 14, fontWeight: '600', flex: 1 },
  rowText: { color: colors.paper, fontFamily: mono },
  rowTime: { color: colors.ochre, fontFamily: mono, fontSize: 18, fontWeight: '700' },
  rowSeats: { color: colors.paper, fontFamily: mono, fontSize: 11, opacity: 0.75 },
});
