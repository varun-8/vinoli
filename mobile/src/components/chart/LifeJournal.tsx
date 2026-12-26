import React, { useMemo, useState } from 'react';
import { KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { BookHeart, Plus, X } from 'lucide-react-native';
import { Text, TextInput } from '../AppText';
import { Card, PressScale, Reveal } from '../ui';
import { DatePickerField } from '../DateTimePickerField';
import { useVinnoli, useVinnoliAppearance } from '../../context/AppContext';
import { GRAHAS } from '../../vedic/constants';
import { periodAt } from '../../vedic/lifeJournal';
import { categoryOf, EVENT_CATEGORIES, EventCategory, EventMood, LifeEvent, MOODS, useLifeEvents } from '../../services/lifeEvents';

const MOOD_COLOR: Record<EventMood, string> = { good: '#22A06B', mixed: '#E8A317', hard: '#E5484D' };
const pad2 = (n: number) => String(n).padStart(2, '0');
const todayIso = () => {
  const d = new Date();
  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
};

/** Life events pinned on the Mahadasha timeline: see how each period actually played out for you. */
export function LifeJournal() {
  const { theme, t, lang, chart, activeInput } = useVinnoli();
  const L = (ta: string, en: string) => (lang === 'ta' ? ta : en);
  const { events, save, remove } = useLifeEvents(activeInput.id);
  const [width, setWidth] = useState(0);
  const [selected, setSelected] = useState<string | null>(null);
  const [editing, setEditing] = useState<Partial<LifeEvent> | null>(null);
  const [nowMs] = useState(() => Date.now());

  const d = chart.dasha;
  const birthMs = Date.parse(chart.utcIso);
  // Show the span of a human life: birth to age 90 (or the end of the dasha that contains it).
  const spanEnd = Math.min(birthMs + 90 * 365.25 * 86400000, Date.parse(d.mahadashas[d.mahadashas.length - 1].endIso));
  const span = spanEnd - birthMs;
  const blocks = useMemo(
    () =>
      d.mahadashas
        .filter((m) => Date.parse(m.startIso) < spanEnd)
        .map((m) => ({ m, from: Math.max(Date.parse(m.startIso), birthMs), to: Math.min(Date.parse(m.endIso), spanEnd) })),
    [d, birthMs, spanEnd]
  );
  const x = (ms: number) => Math.max(0, Math.min(1, (ms - birthMs) / span)) * width;

  const withPeriod = useMemo(
    () => events.map((e) => ({ e, p: periodAt(d, e.date), ms: Date.parse(`${e.date}T12:00:00Z`) })),
    [events, d]
  );
  const sel = withPeriod.find((w) => w.e.id === selected) ?? null;

  // How each Mahadasha played out: counts of good / mixed / hard events.
  const byMaha = useMemo(() => {
    const map = new Map<string, { lordTa: string; lordEn: string; lord: string; start: string; good: number; mixed: number; hard: number }>();
    withPeriod.forEach(({ e, p }) => {
      if (!p) return;
      const k = p.maha.startIso;
      const row = map.get(k) ?? { lordTa: p.maha.lordTa, lordEn: p.maha.lordEn, lord: p.maha.lord, start: p.maha.startIso, good: 0, mixed: 0, hard: 0 };
      row[e.mood]++;
      map.set(k, row);
    });
    return [...map.values()].sort((a, b) => a.start.localeCompare(b.start));
  }, [withPeriod]);

  const periodName = (p: ReturnType<typeof periodAt>) => (p ? `${L(p.maha.lordTa, p.maha.lordEn)}${p.bhukti ? ` – ${L(p.bhukti.lordTa, p.bhukti.lordEn)}` : ''}` : '—');
  const yr = (ms: number) => new Date(ms).getUTCFullYear();

  return (
    <Card style={styles.card}>
      <View style={styles.head}>
        <LinearGradient colors={theme.gradientPrimary} style={styles.headIcon}>
          <BookHeart size={17} color="#FFF" strokeWidth={2.2} />
        </LinearGradient>
        <View style={{ flex: 1 }}>
          <Text style={[styles.title, { color: theme.textPrimary }]}>{t('வாழ்க்கை நிகழ்வுகள்', 'Life journal')}</Text>
          <Text style={[styles.sub, { color: theme.textMuted }]}>{t('தசை காலத்தில் உங்கள் நிகழ்வுகள்', 'Your events on the dasha timeline')}</Text>
        </View>
        <PressScale onPress={() => setEditing({ date: todayIso(), category: 'milestone', mood: 'good', title: '' })} scaleTo={0.92} accessibilityRole="button" accessibilityLabel={t('நிகழ்வு சேர்', 'Add event')}>
          <View style={[styles.addBtn, { backgroundColor: theme.accentBlueSoft }]}>
            <Plus size={15} color={theme.accentBlue} strokeWidth={2.8} />
            <Text style={{ color: theme.accentBlue, fontSize: 12.5, fontWeight: '800' }}>{t('சேர்', 'Add')}</Text>
          </View>
        </PressScale>
      </View>

      {/* Timeline */}
      <View onLayout={(ev) => setWidth(ev.nativeEvent.layout.width)} style={{ height: 112 }}>
        {width > 0 ? (
          <>
            {/* pins */}
            <View style={styles.pinLane}>
              {withPeriod
                .filter((w) => w.ms >= birthMs && w.ms <= spanEnd)
                .map(({ e, ms }, i) => {
                  const on = selected === e.id;
                  const left = Math.max(14, Math.min(width - 14, x(ms)));
                  return (
                    <Pressable
                      key={e.id}
                      onPress={() => setSelected(on ? null : e.id)}
                      hitSlop={6}
                      accessibilityRole="button"
                      accessibilityLabel={e.title}
                      style={[styles.pin, { left: left - 14, top: (i % 2) * 4, borderColor: MOOD_COLOR[e.mood], backgroundColor: theme.bgSurface, transform: [{ scale: on ? 1.2 : 1 }] }]}
                    >
                      <Text style={{ fontSize: 13 }}>{categoryOf(e.category).emoji}</Text>
                    </Pressable>
                  );
                })}
            </View>
            {/* stems */}
            {withPeriod
              .filter((w) => w.ms >= birthMs && w.ms <= spanEnd)
              .map(({ e, ms }) => (
                <View key={`s-${e.id}`} pointerEvents="none" style={[styles.stem, { left: Math.max(14, Math.min(width - 14, x(ms))) - 0.5, backgroundColor: MOOD_COLOR[e.mood] + '88' }]} />
              ))}
            {/* dasha bar */}
            <View style={styles.bar}>
              {blocks.map(({ m, from, to }) => {
                const w = Math.max(0, x(to) - x(from));
                const color = GRAHAS[m.lord].color;
                const now = nowMs >= Date.parse(m.startIso) && nowMs < Date.parse(m.endIso);
                return (
                  <View key={m.startIso} style={[styles.block, { left: x(from), width: Math.max(2, w - 1.5), backgroundColor: color + (now ? 'FF' : 'B8') }]}>
                    {w > 26 ? <Text style={styles.blockTxt}>{GRAHAS[m.lord].taShort}</Text> : null}
                  </View>
                );
              })}
              {nowMs >= birthMs && nowMs <= spanEnd ? <View style={[styles.now, { left: x(nowMs) - 1, backgroundColor: theme.textPrimary }]} /> : null}
            </View>
            {/* year ticks */}
            <View style={styles.ticks}>
              <Text style={[styles.tick, { color: theme.textMuted, left: 0 }]}>{yr(birthMs)}</Text>
              {[20, 40, 60, 80].map((age) => {
                const ms = birthMs + age * 365.25 * 86400000;
                return ms < spanEnd ? (
                  <Text key={age} style={[styles.tick, { color: theme.textMuted, left: x(ms) - 14 }]}>
                    {yr(ms)}
                  </Text>
                ) : null;
              })}
              {nowMs >= birthMs && nowMs <= spanEnd ? (
                <Text style={[styles.tick, { color: theme.textPrimary, fontWeight: '800', left: Math.min(x(nowMs) - 12, width - 28), top: 16 }]}>{t('இப்போது', 'Now')}</Text>
              ) : null}
            </View>
          </>
        ) : null}
      </View>

      {/* Selected event */}
      {sel ? (
        <Reveal key={sel.e.id} distance={6} duration={220}>
          <View style={[styles.detail, { backgroundColor: theme.bgSubtle, borderLeftColor: MOOD_COLOR[sel.e.mood] }]}>
            <View style={styles.detailTop}>
              <Text style={{ fontSize: 22 }}>{categoryOf(sel.e.category).emoji}</Text>
              <View style={{ flex: 1 }}>
                <Text style={[styles.detailTitle, { color: theme.textPrimary }]}>{sel.e.title}</Text>
                <Text style={[styles.detailMeta, { color: theme.textMuted }]}>
                  {sel.e.date} · {L(categoryOf(sel.e.category).ta, categoryOf(sel.e.category).en)}
                </Text>
              </View>
              <Pressable onPress={() => setEditing(sel.e)} hitSlop={8} accessibilityRole="button">
                <Text style={{ color: theme.accentBlue, fontSize: 13, fontWeight: '800' }}>{t('திருத்து', 'Edit')}</Text>
              </Pressable>
            </View>
            <View style={styles.periodRow}>
              {sel.p ? <View style={[styles.dot, { backgroundColor: GRAHAS[sel.p.maha.lord].color }]} /> : null}
              <Text style={[styles.periodTxt, { color: theme.textPrimary }]}>
                {t('நடந்த காலம்', 'During')}: {periodName(sel.p)} {t('தசை', 'dasha')}
              </Text>
            </View>
            {sel.e.note ? <Text style={[styles.note, { color: theme.textMuted }]}>{sel.e.note}</Text> : null}
          </View>
        </Reveal>
      ) : null}

      {/* How each dasha played out */}
      {byMaha.length ? (
        <View style={{ gap: 6 }}>
          <Text style={[styles.cap, { color: theme.textMuted }]}>{t('ஒவ்வொரு தசையும் எப்படி இருந்தது', 'HOW EACH DASHA PLAYED OUT')}</Text>
          {byMaha.map((r) => (
            <View key={r.start} style={[styles.dashaRow, { backgroundColor: theme.bgSubtle }]}>
              <View style={[styles.lordChip, { backgroundColor: GRAHAS[r.lord as keyof typeof GRAHAS].color + '26' }]}>
                <Text style={{ color: GRAHAS[r.lord as keyof typeof GRAHAS].color, fontSize: 14, fontWeight: '900' }}>{GRAHAS[r.lord as keyof typeof GRAHAS].taShort}</Text>
              </View>
              <Text style={[styles.dashaName, { color: theme.textPrimary }]} numberOfLines={1}>
                {L(r.lordTa, r.lordEn)} {t('தசை', 'dasha')}
              </Text>
              <View style={styles.moods}>
                {r.good ? <View style={[styles.moodPill, { backgroundColor: MOOD_COLOR.good + '22' }]}><Text style={[styles.moodTxt, { color: MOOD_COLOR.good }]}>{r.good} {t('நல்லது', 'good')}</Text></View> : null}
                {r.mixed ? <View style={[styles.moodPill, { backgroundColor: MOOD_COLOR.mixed + '22' }]}><Text style={[styles.moodTxt, { color: MOOD_COLOR.mixed }]}>{r.mixed} {t('கலப்பு', 'mixed')}</Text></View> : null}
                {r.hard ? <View style={[styles.moodPill, { backgroundColor: MOOD_COLOR.hard + '22' }]}><Text style={[styles.moodTxt, { color: MOOD_COLOR.hard }]}>{r.hard} {t('கடினம்', 'hard')}</Text></View> : null}
              </View>
            </View>
          ))}
        </View>
      ) : (
        <Text style={[styles.empty, { color: theme.textMuted }]}>
          {t('புதிய வேலை, திருமணம், இடமாற்றம் போன்ற நிகழ்வுகளைச் சேர்த்தால் எந்தத் தசையில் என்ன நடந்தது என்று பார்க்கலாம்.', 'Add events like a new job, a move or a marriage to see which dasha each one fell in, and how that period went for you.')}
        </Text>
      )}

      {/* Event list */}
      {withPeriod.length ? (
        <View style={{ gap: 2 }}>
          {[...withPeriod].reverse().map(({ e, p }) => (
            <Pressable key={e.id} onPress={() => setSelected(e.id)} accessibilityRole="button" style={styles.listRow}>
              <View style={[styles.listDot, { backgroundColor: MOOD_COLOR[e.mood] }]} />
              <Text style={{ fontSize: 15 }}>{categoryOf(e.category).emoji}</Text>
              <Text style={[styles.listTitle, { color: theme.textPrimary }]} numberOfLines={1}>
                {e.title}
              </Text>
              <Text style={[styles.listWhen, { color: theme.textMuted }]} numberOfLines={1}>
                {e.date.slice(0, 4)} · {p ? L(p.maha.lordTa, p.maha.lordEn) : '—'}
              </Text>
            </Pressable>
          ))}
        </View>
      ) : null}

      <EventSheet
        value={editing}
        onClose={() => setEditing(null)}
        onSave={async (e) => {
          await save(e);
          setEditing(null);
          setSelected(e.id ?? null);
        }}
        onDelete={async (id) => {
          await remove(id);
          setEditing(null);
          setSelected(null);
        }}
      />
    </Card>
  );
}

function EventSheet({
  value,
  onClose,
  onSave,
  onDelete,
}: {
  value: Partial<LifeEvent> | null;
  onClose: () => void;
  onSave: (e: Omit<LifeEvent, 'id'> & { id?: string }) => void;
  onDelete: (id: string) => void;
}) {
  const { theme, t, lang } = useVinnoliAppearance();
  const L = (ta: string, en: string) => (lang === 'ta' ? ta : en);
  const [title, setTitle] = useState('');
  const [date, setDate] = useState(todayIso());
  const [category, setCategory] = useState<EventCategory>('milestone');
  const [mood, setMood] = useState<EventMood>('good');
  const [note, setNote] = useState('');
  const [key, setKey] = useState<string | null>(null);

  // load the event into the form each time the sheet opens
  const open = value !== null;
  const sig = value ? `${value.id ?? 'new'}` : null;
  if (open && key !== sig) {
    setKey(sig);
    setTitle(value?.title ?? '');
    setDate(value?.date ?? todayIso());
    setCategory(value?.category ?? 'milestone');
    setMood(value?.mood ?? 'good');
    setNote(value?.note ?? '');
  }
  if (!open && key !== null) setKey(null);

  const canSave = title.trim().length > 0 && /^\d{4}-\d{2}-\d{2}$/.test(date);

  return (
    <Modal visible={open} transparent animationType="slide" onRequestClose={onClose} statusBarTranslucent>
      <KeyboardAvoidingView style={styles.modalWrap} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} accessibilityLabel={t('மூடு', 'Close')} />
        <View style={[styles.sheet, { backgroundColor: theme.bgCanvas }]}>
          <View style={styles.sheetHead}>
            <Text style={[styles.sheetTitle, { color: theme.textPrimary }]}>{value?.id ? t('நிகழ்வைத் திருத்து', 'Edit event') : t('புதிய நிகழ்வு', 'New life event')}</Text>
            <Pressable onPress={onClose} hitSlop={10} accessibilityRole="button" accessibilityLabel={t('மூடு', 'Close')}>
              <X size={22} color={theme.textMuted} />
            </Pressable>
          </View>
          <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ gap: 14, paddingBottom: 12 }} showsVerticalScrollIndicator={false}>
            <TextInput
              value={title}
              onChangeText={setTitle}
              placeholder={t('எ.கா. புதிய வேலை, வீடு மாற்றம்', 'e.g. Joined a new company')}
              placeholderTextColor={theme.textMuted}
              style={[styles.input, { color: theme.textPrimary, borderColor: theme.border, backgroundColor: theme.bgSubtle }]}
            />
            <DatePickerField label={t('தேதி', 'Date')} value={date} onChange={setDate} />
            <View style={{ gap: 8 }}>
              <Text style={[styles.cap, { color: theme.textMuted }]}>{t('வகை', 'TYPE')}</Text>
              <View style={styles.chipWrap}>
                {EVENT_CATEGORIES.map((c) => {
                  const on = c.id === category;
                  return (
                    <Pressable key={c.id} onPress={() => setCategory(c.id)} accessibilityRole="button" accessibilityState={{ selected: on }} style={[styles.chip, { borderColor: on ? theme.accentBlue : theme.border, backgroundColor: on ? theme.accentBlueSoft : 'transparent' }]}>
                      <Text style={{ fontSize: 14 }}>{c.emoji}</Text>
                      <Text style={{ color: on ? theme.accentBlue : theme.textPrimary, fontSize: 12.5, fontWeight: '700' }}>{L(c.ta, c.en)}</Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>
            <View style={{ gap: 8 }}>
              <Text style={[styles.cap, { color: theme.textMuted }]}>{t('எப்படி இருந்தது', 'HOW DID IT FEEL')}</Text>
              <View style={styles.moodRow}>
                {MOODS.map((m) => {
                  const on = m.id === mood;
                  return (
                    <Pressable key={m.id} onPress={() => setMood(m.id)} accessibilityRole="button" accessibilityState={{ selected: on }} style={[styles.moodBtn, { borderColor: on ? MOOD_COLOR[m.id] : theme.border, backgroundColor: on ? MOOD_COLOR[m.id] + '22' : 'transparent' }]}>
                      <View style={[styles.dot, { backgroundColor: MOOD_COLOR[m.id] }]} />
                      <Text style={{ color: on ? MOOD_COLOR[m.id] : theme.textPrimary, fontSize: 13, fontWeight: '800' }}>{L(m.ta, m.en)}</Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>
            <TextInput
              value={note}
              onChangeText={setNote}
              multiline
              placeholder={t('குறிப்பு (விருப்பம்)', 'Note (optional)')}
              placeholderTextColor={theme.textMuted}
              style={[styles.input, { minHeight: 70, textAlignVertical: 'top', color: theme.textPrimary, borderColor: theme.border, backgroundColor: theme.bgSubtle }]}
            />
          </ScrollView>
          <View style={styles.actions}>
            {value?.id ? (
              <Pressable onPress={() => onDelete(value.id!)} accessibilityRole="button" style={[styles.delBtn, { borderColor: theme.rose }]}>
                <Text style={{ color: theme.rose, fontSize: 14, fontWeight: '800' }}>{t('நீக்கு', 'Delete')}</Text>
              </Pressable>
            ) : null}
            <PressScale
              onPress={() => canSave && onSave({ id: value?.id, title: title.trim(), date, category, mood, note: note.trim() || undefined })}
              scaleTo={0.97}
              style={{ flex: 1, opacity: canSave ? 1 : 0.4 }}
              accessibilityRole="button"
            >
              <LinearGradient colors={theme.gradientPrimary} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={styles.saveBtn}>
                <Text style={{ color: '#FFF', fontSize: 15, fontWeight: '800' }}>{t('சேமி', 'Save')}</Text>
              </LinearGradient>
            </PressScale>
          </View>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  card: { padding: 14, gap: 12 },
  head: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  headIcon: { width: 34, height: 34, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  title: { fontSize: 16, fontWeight: '800', letterSpacing: -0.2 },
  sub: { fontSize: 11.5, fontWeight: '500', marginTop: 1 },
  addBtn: { flexDirection: 'row', alignItems: 'center', gap: 4, borderRadius: 99, paddingHorizontal: 12, paddingVertical: 7 },
  pinLane: { height: 34 },
  pin: { position: 'absolute', width: 28, height: 28, borderRadius: 14, borderWidth: 2, alignItems: 'center', justifyContent: 'center' },
  stem: { position: 'absolute', top: 30, width: 1, height: 26 },
  bar: { position: 'absolute', top: 54, left: 0, right: 0, height: 26, borderRadius: 8, overflow: 'hidden' },
  block: { position: 'absolute', top: 0, bottom: 0, alignItems: 'center', justifyContent: 'center' },
  blockTxt: { color: '#FFF', fontSize: 12, fontWeight: '900' },
  now: { position: 'absolute', top: -3, bottom: -3, width: 2, borderRadius: 1 },
  ticks: { position: 'absolute', top: 84, left: 0, right: 0, height: 28 },
  tick: { position: 'absolute', fontSize: 10.5, fontWeight: '700', top: 0, width: 36 },
  detail: { borderRadius: 14, padding: 12, gap: 8, borderLeftWidth: 4 },
  detailTop: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  detailTitle: { fontSize: 15, fontWeight: '800' },
  detailMeta: { fontSize: 12, fontWeight: '600', marginTop: 1 },
  periodRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  periodTxt: { fontSize: 13, fontWeight: '700', flex: 1 },
  dot: { width: 10, height: 10, borderRadius: 5 },
  note: { fontSize: 12.5, lineHeight: 18 },
  cap: { fontSize: 10.5, fontWeight: '800', letterSpacing: 0.9 },
  dashaRow: { flexDirection: 'row', alignItems: 'center', gap: 10, borderRadius: 14, paddingVertical: 8, paddingHorizontal: 10 },
  lordChip: { width: 30, height: 30, borderRadius: 15, alignItems: 'center', justifyContent: 'center' },
  dashaName: { fontSize: 13.5, fontWeight: '800', flex: 1 },
  moods: { flexDirection: 'row', gap: 5 },
  moodPill: { borderRadius: 99, paddingHorizontal: 8, paddingVertical: 3 },
  moodTxt: { fontSize: 11, fontWeight: '800' },
  empty: { fontSize: 12.5, lineHeight: 19 },
  listRow: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 8 },
  listDot: { width: 6, height: 6, borderRadius: 3 },
  listTitle: { flex: 1, fontSize: 13.5, fontWeight: '700' },
  listWhen: { fontSize: 11.5, fontWeight: '600', maxWidth: 130 },
  modalWrap: { flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(0,0,0,0.5)' },
  sheet: { borderTopLeftRadius: 28, borderTopRightRadius: 28, padding: 18, gap: 14, maxHeight: '88%' },
  sheetHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  sheetTitle: { fontSize: 19, fontWeight: '800', letterSpacing: -0.3 },
  input: { borderWidth: 1, borderRadius: 14, paddingHorizontal: 14, paddingVertical: 10, minHeight: 46, fontSize: 15, fontWeight: '600' },
  chipWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: { flexDirection: 'row', alignItems: 'center', gap: 6, borderWidth: 1, borderRadius: 99, paddingHorizontal: 11, paddingVertical: 7 },
  moodRow: { flexDirection: 'row', gap: 8 },
  moodBtn: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, borderWidth: 1, borderRadius: 14, paddingVertical: 10 },
  actions: { flexDirection: 'row', gap: 10, alignItems: 'center' },
  delBtn: { borderWidth: 1, borderRadius: 14, paddingHorizontal: 18, height: 48, alignItems: 'center', justifyContent: 'center' },
  saveBtn: { height: 48, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
});
