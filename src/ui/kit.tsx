import Icons from '@expo/vector-icons/MaterialCommunityIcons';
import { type ComponentProps, type ReactNode, useEffect, useState } from 'react';
import {
  ActivityIndicator, Animated, KeyboardAvoidingView, Modal, Platform, Pressable, RefreshControl, ScrollView, type StyleProp, StyleSheet, Switch,
  Text, TextInput, type TextInputProps, type TextStyle, View, type ViewStyle,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { color, font, radius, shadow, space, type Tone, tones } from './theme';

export type IconName = ComponentProps<typeof Icons>['name'];
export function Icon({ name, size = 20, tint = color.slate }: { name: IconName; size?: number; tint?: string }) {
  return <Icons name={name} size={size} color={tint} />;
}

const variants = StyleSheet.create({
  hero: { fontFamily: font.displayBold, fontSize: 26, lineHeight: 34 },
  title: { fontFamily: font.display, fontSize: 20, lineHeight: 28 },
  heading: { fontFamily: font.display, fontSize: 16, lineHeight: 24 },
  body: { fontFamily: font.body, fontSize: 15, lineHeight: 22 },
  strong: { fontFamily: font.strong, fontSize: 15, lineHeight: 22 },
  small: { fontFamily: font.body, fontSize: 13, lineHeight: 19 },
  label: { fontFamily: font.medium, fontSize: 12, lineHeight: 16 },
  figure: { fontFamily: font.displayBold, fontSize: 22, lineHeight: 30, fontVariant: ['tabular-nums'] },
});

interface TProps {
  children: ReactNode;
  v?: keyof typeof variants;
  c?: string;
  center?: boolean;
  lines?: number;
  style?: StyleProp<TextStyle>;
}
export function T({ children, v = 'body', c = color.ink, center, lines, style }: TProps) {
  return (
    <Text numberOfLines={lines} maxFontSizeMultiplier={1.4} style={[variants[v], { color: c }, center && { textAlign: 'center' }, style]}>
      {children}
    </Text>
  );
}

export function Row({ children, gap = space.s, style, wrap, top }: { children: ReactNode; gap?: number; style?: StyleProp<ViewStyle>; wrap?: boolean; top?: boolean }) {
  return <View style={[{ flexDirection: 'row', alignItems: top ? 'flex-start' : 'center', gap }, wrap && { flexWrap: 'wrap' }, style]}>{children}</View>;
}
export function Col({ children, gap = 0, style, grow }: { children: ReactNode; gap?: number; style?: StyleProp<ViewStyle>; grow?: boolean }) {
  return <View style={[{ gap }, grow && { flex: 1, minWidth: 0 }, style]}>{children}</View>;
}

export function Card({ children, onPress, pad = space.l, style, label }: { children: ReactNode; onPress?: () => void; pad?: number; style?: StyleProp<ViewStyle>; label?: string }) {
  const box = [styles.card, { padding: pad }, style];
  if (!onPress) return <View style={box}>{children}</View>;
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={onPress} style={({ pressed }) => [box, pressed && { transform: [{ scale: 0.985 }] }]}>
      {children}
    </Pressable>
  );
}

type Kind = 'primary' | 'secondary' | 'danger' | 'quiet' | 'dark';
export function Button({ title, onPress, kind = 'primary', icon, busy, disabled, grow, small }: {
  title: string; onPress: () => void; kind?: Kind; icon?: IconName; busy?: boolean; disabled?: boolean; grow?: boolean; small?: boolean;
}) {
  const off = disabled || busy;
  const look = {
    primary: { bg: color.saffron, fg: color.white, line: color.saffron },
    dark: { bg: color.indigo, fg: color.white, line: color.indigo },
    secondary: { bg: color.white, fg: color.royal, line: '#C6CDEB' },
    danger: { bg: color.white, fg: color.red, line: '#F2C4C1' },
    quiet: { bg: 'transparent', fg: color.royal, line: 'transparent' },
  }[kind];
  const grey = off && (kind === 'primary' || kind === 'dark');
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: !!off, busy: !!busy }}
      disabled={off}
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        small && { minHeight: 40, paddingHorizontal: 14 },
        { backgroundColor: grey ? '#D9DCE6' : look.bg, borderColor: grey ? '#D9DCE6' : look.line },
        grow && { flex: 1 },
        off && !grey && { opacity: 0.45 },
        pressed && { opacity: 0.88, transform: [{ scale: 0.98 }] },
      ]}
    >
      {busy ? <ActivityIndicator size="small" color={grey ? color.slate : look.fg} /> : icon ? <Icon name={icon} size={small ? 17 : 19} tint={grey ? color.slate : look.fg} /> : null}
      <Text numberOfLines={1} maxFontSizeMultiplier={1.2} style={{ fontFamily: font.strong, fontSize: small ? 14 : 15, color: grey ? color.slate : look.fg, flexShrink: 1 }}>
        {title}
      </Text>
    </Pressable>
  );
}

export function IconButton({ name, label, onPress, tint = color.ink, bg = 'transparent', size = 22 }: { name: IconName; label: string; onPress: () => void; tint?: string; bg?: string; size?: number }) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} hitSlop={6} onPress={onPress} style={({ pressed }) => [styles.iconButton, { backgroundColor: bg }, pressed && { opacity: 0.6 }]}>
      <Icon name={name} size={size} tint={tint} />
    </Pressable>
  );
}

export function Chip({ label, on, onPress, icon, onDark }: { label: string; on?: boolean; onPress: () => void; icon?: IconName; onDark?: boolean }) {
  const bg = onDark ? (on ? color.white : 'rgba(255,255,255,0.14)') : on ? color.indigo : color.white;
  const fg = onDark ? (on ? color.indigo : color.white) : on ? color.white : color.ink;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected: !!on }}
      onPress={onPress}
      style={({ pressed }) => [styles.chip, { backgroundColor: bg, borderColor: onDark ? 'transparent' : on ? color.indigo : color.line }, pressed && { opacity: 0.75 }]}
    >
      {icon ? <Icon name={icon} size={16} tint={fg} /> : null}
      <Text numberOfLines={1} maxFontSizeMultiplier={1.3} style={{ fontFamily: font.medium, fontSize: 13, color: fg }}>{label}</Text>
    </Pressable>
  );
}
/** A row of choices that scrolls sideways instead of squeezing. */
export function Chips<V extends string | number | null>({ options, value, onChange, onDark, inset = space.l }: {
  options: { value: V; label: string; icon?: IconName }[]; value: V; onChange: (v: V) => void; onDark?: boolean; inset?: number;
}) {
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ flexGrow: 0, marginHorizontal: -inset }} contentContainerStyle={{ gap: space.s, paddingHorizontal: inset }}>
      {options.map((o) => <Chip key={String(o.value)} label={o.label} icon={o.icon} on={o.value === value} onPress={() => onChange(o.value)} onDark={onDark} />)}
    </ScrollView>
  );
}

export function Pill({ label, tone = 'neutral', icon }: { label: string; tone?: Tone; icon?: IconName }) {
  const t = tones[tone];
  return (
    <View style={[styles.pill, { backgroundColor: t.bg }]}>
      {icon ? <Icon name={icon} size={13} tint={t.fg} /> : null}
      <Text numberOfLines={1} maxFontSizeMultiplier={1.3} style={{ fontFamily: font.strong, fontSize: 12, color: t.fg, flexShrink: 1 }}>{label}</Text>
    </View>
  );
}

interface FieldProps extends Omit<TextInputProps, 'style' | 'onChangeText' | 'onChange'> {
  label: string;
  value: string;
  onChange: (text: string) => void;
  prefix?: string;
  icon?: IconName;
  hint?: string;
  error?: string | null;
  grow?: boolean;
}
export function Field({ label, value, onChange, prefix, icon, hint, error, grow, multiline, ...rest }: FieldProps) {
  const [focus, setFocus] = useState(false);
  return (
    <View style={[{ gap: 6 }, grow && { flex: 1, minWidth: 0 }]}>
      <T v="label" c={color.slate}>{label}</T>
      <View style={[styles.field, multiline && { minHeight: 92, alignItems: 'flex-start', paddingVertical: 12 }, { borderColor: error ? color.red : focus ? color.royal : color.line }]}>
        {icon ? <Icon name={icon} size={19} /> : null}
        {prefix ? <T c={color.slate}>{prefix}</T> : null}
        <TextInput
          accessibilityLabel={label}
          value={value}
          onChangeText={onChange}
          onFocus={() => setFocus(true)}
          onBlur={() => setFocus(false)}
          placeholderTextColor="#8A90A2"
          maxFontSizeMultiplier={1.3}
          multiline={multiline}
          textAlignVertical={multiline ? 'top' : 'center'}
          style={[styles.input, multiline && { minHeight: 68 }]}
          {...rest}
        />
      </View>
      {error || hint ? <T v="label" c={error ? color.red : color.slate}>{error ?? hint}</T> : null}
    </View>
  );
}

export function Stepper({ label, value, onChange, min = 1, max, hint }: { label: string; value: number; onChange: (n: number) => void; min?: number; max: number; hint?: string }) {
  const button = (name: IconName, next: number, text: string) => (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${text} ${label.toLowerCase()}`}
      disabled={next < min || next > max}
      hitSlop={6}
      onPress={() => onChange(next)}
      style={({ pressed }) => [styles.step, (next < min || next > max) && { opacity: 0.35 }, pressed && { backgroundColor: color.indigoTint }]}
    >
      <Icon name={name} size={18} tint={color.royal} />
    </Pressable>
  );
  return (
    <Row style={{ minHeight: 52 }}>
      <Col grow><T v="strong">{label}</T>{hint ? <T v="small" c={color.slate}>{hint}</T> : null}</Col>
      {button('minus', value - 1, 'Fewer')}
      <T v="heading" center style={{ minWidth: 28 }}>{value}</T>
      {button('plus', value + 1, 'More')}
    </Row>
  );
}

export function Toggle({ label, hint, value, onChange, disabled }: { label: string; hint?: string; value: boolean; onChange: (v: boolean) => void; disabled?: boolean }) {
  return (
    <Row gap={space.m} style={{ minHeight: 52 }}>
      <Col grow><T v="strong">{label}</T>{hint ? <T v="small" c={color.slate}>{hint}</T> : null}</Col>
      <Switch accessibilityLabel={label} value={value} onValueChange={onChange} disabled={disabled} trackColor={{ true: color.green, false: '#C9CEDB' }} thumbColor={color.white} {...(Platform.OS === 'web' ? { activeThumbColor: color.white } : {})} />
    </Row>
  );
}

export function Check({ label, name, value, onChange }: { label: string; /** Read aloud when the label is beside the box. */ name?: string; value: boolean; onChange: (v: boolean) => void }) {
  return (
    <Pressable accessibilityRole="checkbox" accessibilityLabel={name ?? label} accessibilityState={{ checked: value }} onPress={() => onChange(!value)} style={{ flexDirection: 'row', alignItems: 'center', gap: space.m, minHeight: 44 }}>
      <Icon name={value ? 'checkbox-marked' : 'checkbox-blank-outline'} size={24} tint={value ? color.royal : color.slate} />
      {label ? <T style={{ flex: 1 }}>{label}</T> : null}
    </Pressable>
  );
}

export function InfoRow({ label, value, tint, bold }: { label: string; value: string; tint?: string; bold?: boolean }) {
  return (
    <Row top style={{ paddingVertical: 5 }} gap={space.l}>
      <T v={bold ? 'strong' : 'body'} c={bold ? color.ink : color.slate} style={{ flex: 1 }}>{label}</T>
      <T v="strong" c={tint ?? color.ink} style={{ flexShrink: 1, textAlign: 'right', fontVariant: ['tabular-nums'] }}>{value}</T>
    </Row>
  );
}
export const Divider = () => <View style={{ height: StyleSheet.hairlineWidth, backgroundColor: '#CBD0DE', marginVertical: space.s }} />;

export function Section({ title, action, onAction, children }: { title: string; action?: string; onAction?: () => void; children?: ReactNode }) {
  return (
    <View style={{ gap: space.m }}>
      <Row>
        <T v="heading" style={{ flex: 1 }}>{title}</T>
        {action && onAction ? <Pressable accessibilityRole="button" hitSlop={10} onPress={onAction}><T v="strong" c={color.royal} style={{ fontSize: 14 }}>{action}</T></Pressable> : null}
      </Row>
      {children}
    </View>
  );
}

export function Notice({ tone, children, icon, onPress, action }: { tone: Tone; children: ReactNode; icon?: IconName; onPress?: () => void; action?: string }) {
  const t = tones[tone];
  const body = (
    <Row gap={space.m} style={{ backgroundColor: t.bg, borderRadius: radius.m, padding: space.m }}>
      {icon ? <Icon name={icon} tint={t.fg} /> : null}
      <T v="small" c={tone === 'neutral' ? color.ink : t.fg} style={{ flex: 1 }}>{children}</T>
      {action ? <T v="strong" c={t.fg} style={{ fontSize: 14 }}>{action}</T> : null}
    </Row>
  );
  return onPress ? <Pressable accessibilityRole="button" onPress={onPress}>{body}</Pressable> : body;
}

export function Empty({ icon, title, text, action, onAction }: { icon: IconName; title: string; text: string; action?: string; onAction?: () => void }) {
  return (
    <View style={{ alignItems: 'center', paddingVertical: 48, paddingHorizontal: space.xl, gap: space.s }}>
      <View style={{ width: 72, height: 72, borderRadius: 36, backgroundColor: color.indigoTint, alignItems: 'center', justifyContent: 'center', marginBottom: space.s }}>
        <Icon name={icon} size={32} tint={color.royal} />
      </View>
      <T v="heading" center>{title}</T>
      <T center c={color.slate}>{text}</T>
      {action && onAction ? <View style={{ marginTop: space.m }}><Button title={action} kind="secondary" onPress={onAction} /></View> : null}
    </View>
  );
}
export function Loading({ text }: { text?: string }) {
  return (
    <View style={{ paddingVertical: 56, alignItems: 'center', gap: space.m }}>
      <ActivityIndicator size="large" color={color.royal} />
      {text ? <T c={color.slate} center>{text}</T> : null}
    </View>
  );
}

/** Grey shapes in the place of content that is on its way, so the page does not jump when it arrives. */
export function Skeleton({ rows = 3, picture }: { rows?: number; picture?: boolean }) {
  const [pulse] = useState(() => new Animated.Value(0.5));
  useEffect(() => {
    const step = (toValue: number) => Animated.timing(pulse, { toValue, duration: 700, useNativeDriver: Platform.OS !== 'web' });
    const loop = Animated.loop(Animated.sequence([step(1), step(0.5)]));
    loop.start();
    return () => loop.stop();
  }, [pulse]);
  const bar = (width: `${number}%`, height = 12) => <View style={{ width, height, borderRadius: 6, backgroundColor: '#E1E5F0' }} />;
  return (
    <Animated.View accessibilityLabel="Loading" style={{ gap: space.m, opacity: pulse }}>
      {Array.from({ length: rows }, (_, i) => (
        <View key={i} style={[styles.card, { overflow: 'hidden' }]}>
          {picture ? <View style={{ height: 150, backgroundColor: '#E1E5F0' }} /> : null}
          <View style={{ padding: space.l, gap: space.m }}>{bar('62%', 15)}{bar('88%')}{bar('40%')}</View>
        </View>
      ))}
    </Animated.View>
  );
}

/** Loading, failure with retry, empty, or the content: the four states of every list and page. */
export function Loaded<D>({ query, empty, children, picture, rows }: {
  /** Shape of the grey placeholder: with pictures, and how many. */
  picture?: boolean; rows?: number;
  query: { data: D | undefined; error: unknown; isPending: boolean; refetch: () => unknown };
  empty?: { when: (d: D) => boolean; icon: IconName; title: string; text: string };
  children: (data: D) => ReactNode;
}) {
  if (query.data !== undefined) {
    if (empty?.when(query.data)) return <Empty icon={empty.icon} title={empty.title} text={empty.text} />;
    return <>{children(query.data)}</>;
  }
  if (query.isPending) return <Skeleton picture={picture} rows={rows} />;
  const text = query.error instanceof Error ? query.error.message : 'Please try again.';
  return <Empty icon="cloud-off-outline" title="Could not load this" text={text} action="Try again" onAction={() => query.refetch()} />;
}

/** The button under a list that the server gives in pages. */
export function ShowMore({ list }: { list: { more: (() => void) | null; loadingMore: boolean } }) {
  return list.more ? <Button kind="secondary" title="Show more" busy={list.loadingMore} onPress={list.more} /> : null;
}

export function TopBar({ title, subtitle, onBack, right }: { title: string; subtitle?: string; onBack?: () => void; right?: ReactNode }) {
  const inset = useSafeAreaInsets();
  return (
    <View style={{ paddingTop: inset.top, backgroundColor: color.white, borderBottomWidth: 1, borderBottomColor: color.line }}>
      <Row style={{ minHeight: 56, paddingLeft: onBack ? 4 : space.l, paddingRight: space.s }} gap={4}>
        {onBack ? <IconButton name="arrow-left" label="Back" onPress={onBack} /> : null}
        <Col grow>
          <T v="heading" lines={1}>{title}</T>
          {subtitle ? <T v="label" c={color.slate} lines={1}>{subtitle}</T> : null}
        </Col>
        {right}
      </Row>
    </View>
  );
}

/** A scrolling page: optional header, pull to refresh, and a footer that stays above the keyboard. */
export function Page({ header, footer, children, onRefresh, pad = space.l, gap = space.l }: {
  header?: ReactNode; footer?: ReactNode; children: ReactNode; onRefresh?: () => Promise<unknown>; pad?: number; gap?: number;
}) {
  const [refreshing, setRefreshing] = useState(false);
  const refresh = () => {
    setRefreshing(true);
    onRefresh?.().finally(() => setRefreshing(false));
  };
  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={{ flex: 1, backgroundColor: color.paper }}>
      {header}
      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={{ padding: pad, gap, paddingBottom: 32, width: '100%', maxWidth: 760, alignSelf: 'center' }}
        keyboardShouldPersistTaps="handled"
        refreshControl={onRefresh ? <RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor={color.royal} colors={[color.royal]} /> : undefined}
      >
        {children}
      </ScrollView>
      {footer ? <Footer>{footer}</Footer> : null}
    </KeyboardAvoidingView>
  );
}
export function Footer({ children }: { children: ReactNode }) {
  const inset = useSafeAreaInsets();
  return (
    <View style={[styles.footer, { paddingBottom: space.m + inset.bottom }]}>
      <View style={{ width: '100%', maxWidth: 728, alignSelf: 'center' }}>{children}</View>
    </View>
  );
}

/** Bottom sheet for forms and confirmations. */
export function Sheet({ open, title, onClose, children, footer }: { open: boolean; title: string; onClose: () => void; children: ReactNode; footer?: ReactNode }) {
  const inset = useSafeAreaInsets();
  return (
    <Modal visible={open} transparent animationType="slide" onRequestClose={onClose} statusBarTranslucent navigationBarTranslucent>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={{ flex: 1, justifyContent: 'flex-end' }}>
        <Pressable accessibilityLabel="Close" onPress={onClose} style={[StyleSheet.absoluteFill, { backgroundColor: 'rgba(16,26,71,0.5)' }]} />
        <View style={[styles.sheet, { paddingBottom: inset.bottom + space.l }]}>
          <View style={styles.grip} />
          <Row style={{ paddingLeft: space.l, paddingRight: space.s }}>
            <T v="title" style={{ flex: 1 }} lines={2}>{title}</T>
            <IconButton name="close" label="Close" onPress={onClose} />
          </Row>
          <ScrollView style={{ flexGrow: 0 }} contentContainerStyle={{ padding: space.l, gap: space.l }} keyboardShouldPersistTaps="handled">
            {children}
          </ScrollView>
          {footer ? <View style={{ paddingHorizontal: space.l }}>{footer}</View> : null}
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

export function MenuRow({ icon, title, text, onPress, tint = color.royal, badge }: { icon: IconName; title: string; text?: string; onPress: () => void; tint?: string; badge?: number }) {
  return (
    <Pressable accessibilityRole="button" onPress={onPress} style={({ pressed }) => [styles.menuRow, pressed && { backgroundColor: color.paper }]}>
      <View style={[styles.menuIcon, { backgroundColor: tint === color.red ? color.redTint : color.indigoTint }]}><Icon name={icon} tint={tint} /></View>
      <Col grow>
        <T v="strong" c={tint === color.red ? color.red : color.ink}>{title}</T>
        {text ? <T v="small" c={color.slate}>{text}</T> : null}
      </Col>
      {badge ? <View style={styles.badge}><Text style={{ color: color.white, fontFamily: font.strong, fontSize: 11 }}>{badge}</Text></View> : null}
      <Icon name="chevron-right" size={22} tint="#A3A9BB" />
    </Pressable>
  );
}
/** Rows grouped in one card, split by hairlines. */
export function Menu({ children }: { children: ReactNode[] | ReactNode }) {
  const rows = (Array.isArray(children) ? children.flat() : [children]).filter(Boolean);
  return (
    <View style={[styles.card, { overflow: 'hidden' }]}>
      {rows.map((row, i) => <View key={i} style={i ? { borderTopWidth: 1, borderTopColor: color.line } : undefined}>{row}</View>)}
    </View>
  );
}

export function Kpi({ label, value, icon, tint = color.royal, note }: { label: string; value: string; icon: IconName; tint?: string; note?: string }) {
  return (
    <View style={[styles.card, { flex: 1, minWidth: 0, padding: 14, gap: 2 }]}>
      <Row gap={6}><Icon name={icon} size={16} tint={tint} /><T v="label" c={color.slate} lines={1} style={{ flexShrink: 1 }}>{label}</T></Row>
      <Text numberOfLines={1} adjustsFontSizeToFit maxFontSizeMultiplier={1.2} style={[variants.figure, { color: color.ink }]}>{value}</Text>
      {note ? <T v="label" c={color.slate}>{note}</T> : null}
    </View>
  );
}
export function Meter({ value, tint = color.royal }: { value: number; tint?: string }) {
  const pct = Math.max(0, Math.min(1, Number.isFinite(value) ? value : 0));
  return (
    <View style={{ height: 8, borderRadius: 4, backgroundColor: color.greyTint, overflow: 'hidden' }}>
      <View style={{ width: `${pct * 100}%`, height: 8, borderRadius: 4, backgroundColor: tint }} />
    </View>
  );
}
/** One series of daily figures. Tap a bar to read it. */
export function Bars({ data, format, tint = color.royal }: { data: { label: string; value: number }[]; format: (n: number) => string; tint?: string }) {
  const [picked, setPicked] = useState<number | null>(null);
  const top = Math.max(1, ...data.map((d) => d.value));
  const at = picked !== null ? data[picked] : undefined;
  const every = Math.ceil(data.length / 7);
  return (
    <View style={{ gap: space.s }}>
      <T v="small" c={color.slate}>{at ? `${at.label}: ${format(at.value)}` : `Highest day: ${format(Math.max(0, ...data.map((d) => d.value)))}`}</T>
      <View style={{ flexDirection: 'row', height: 120, alignItems: 'flex-end', gap: 4, borderBottomWidth: 1, borderBottomColor: color.line }}>
        {data.map((d, i) => (
          <Pressable key={i} accessibilityRole="button" accessibilityLabel={`${d.label}: ${format(d.value)}`} onPress={() => setPicked(i === picked ? null : i)} style={{ flex: 1, height: '100%', justifyContent: 'flex-end' }}>
            <View style={{ height: d.value ? `${Math.max(3, (d.value / top) * 100)}%` : 2, backgroundColor: d.value ? tint : color.line, opacity: picked === null || picked === i ? 1 : 0.35, borderTopLeftRadius: 4, borderTopRightRadius: 4 }} />
          </Pressable>
        ))}
      </View>
      <View style={{ flexDirection: 'row', gap: 4 }}>
        {data.map((d, i) => (
          <View key={i} style={{ flex: 1, alignItems: 'center' }}>
            {i % every === 0 ? <View style={{ width: 48, flexShrink: 0 }}><Text maxFontSizeMultiplier={1.1} style={{ fontFamily: font.body, fontSize: 11, color: color.slate, textAlign: 'center' }}>{d.label}</Text></View> : null}
          </View>
        ))}
      </View>
    </View>
  );
}

/** Steps from left to right, with the current one marked. */
export function Timeline({ steps }: { steps: { label: string; state: 'done' | 'now' | 'next' | 'bad' }[] }) {
  return (
    <View style={{ flexDirection: 'row' }}>
      {steps.map((s, i) => {
        const tint = s.state === 'bad' ? color.red : s.state === 'next' ? '#C9CEDB' : s.state === 'now' ? color.royal : color.green;
        return (
          <View key={s.label} style={{ flex: 1, alignItems: 'center', gap: 6 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', alignSelf: 'stretch' }}>
              <View style={{ flex: 1, height: 2, backgroundColor: i === 0 ? 'transparent' : s.state === 'next' ? color.line : tint }} />
              <Icon name={s.state === 'done' ? 'check-circle' : s.state === 'bad' ? 'close-circle' : s.state === 'now' ? 'circle-slice-8' : 'circle-outline'} size={22} tint={tint} />
              <View style={{ flex: 1, height: 2, backgroundColor: i === steps.length - 1 ? 'transparent' : s.state === 'done' ? color.green : color.line }} />
            </View>
            <T v="label" center c={s.state === 'next' ? color.slate : color.ink}>{s.label}</T>
          </View>
        );
      })}
    </View>
  );
}

export function Stars({ value, size = 16, onChange }: { value: number; size?: number; onChange?: (n: number) => void }) {
  return (
    <Row gap={onChange ? 8 : 2}>
      {[1, 2, 3, 4, 5].map((n) => {
        const icon = <Icon name={value >= n ? 'star' : value >= n - 0.5 ? 'star-half-full' : 'star-outline'} size={size} tint={color.gold} />;
        return onChange ? (
          <Pressable key={n} accessibilityRole="button" accessibilityLabel={`${n} star${n > 1 ? 's' : ''}`} onPress={() => onChange(n)}>{icon}</Pressable>
        ) : <View key={n}>{icon}</View>;
      })}
    </Row>
  );
}

const styles = StyleSheet.create({
  card: { backgroundColor: color.white, borderRadius: radius.l, borderWidth: 1, borderColor: '#E9ECF5', ...shadow },
  button: { minHeight: 50, borderRadius: radius.m, borderWidth: 1, paddingHorizontal: 18, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 },
  iconButton: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
  chip: { minHeight: 38, borderRadius: radius.full, borderWidth: 1, paddingHorizontal: 14, flexDirection: 'row', alignItems: 'center', gap: 6 },
  pill: { alignSelf: 'flex-start', flexDirection: 'row', alignItems: 'center', gap: 4, borderRadius: radius.full, paddingHorizontal: 10, paddingVertical: 4, maxWidth: '100%' },
  field: { minHeight: 50, flexDirection: 'row', alignItems: 'center', gap: space.s, borderWidth: 1.5, borderRadius: radius.m, backgroundColor: color.white, paddingHorizontal: 14 },
  input: { flex: 1, minWidth: 0, fontFamily: font.body, fontSize: 16, color: color.ink, padding: 0, ...(Platform.OS === 'web' ? ({ outlineStyle: 'none' } as object) : {}) },
  step: { width: 38, height: 38, borderRadius: 19, borderWidth: 1.5, borderColor: '#C6CDEB', alignItems: 'center', justifyContent: 'center' },
  footer: { backgroundColor: color.white, borderTopWidth: 1, borderTopColor: color.line, paddingHorizontal: space.l, paddingTop: space.m },
  sheet: { backgroundColor: color.paper, borderTopLeftRadius: radius.xl, borderTopRightRadius: radius.xl, maxHeight: '90%', width: '100%', maxWidth: 640, alignSelf: 'center' },
  grip: { alignSelf: 'center', width: 40, height: 4, borderRadius: 2, backgroundColor: '#C9CEDB', marginVertical: 10 },
  menuRow: { flexDirection: 'row', alignItems: 'center', gap: space.m, padding: 14, backgroundColor: color.white },
  menuIcon: { width: 40, height: 40, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  badge: { minWidth: 22, height: 22, borderRadius: 11, paddingHorizontal: 6, backgroundColor: color.saffron, alignItems: 'center', justifyContent: 'center' },
});
