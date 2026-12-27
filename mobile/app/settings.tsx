import { pageStyles } from '../src/components/pageStyles';
import React, { useEffect, useState } from 'react';
import { Image, Platform, LayoutAnimation, Pressable, ScrollView, StyleSheet, Switch, View } from 'react-native';
import { Text, TextInput } from '../src/components/AppText';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Constants from 'expo-constants';
import { Href, useRouter } from 'expo-router';
import { Bell, Bot, CalendarDays, Calculator, DatabaseBackup, Check, ChevronDown, ChevronRight, Info, LockKeyhole, MapPin, Palette, Users } from 'lucide-react-native';
import { RELATION_LABELS, useVinnoli } from '../src/context/AppContext';
import { NavHeader, Reveal, Segmented } from '../src/components/ui';
import { AYANAMSA_OPTIONS } from '../src/services/ayanamsa';
import { AiConfig, AiProvider, isAiEnabled, isAiReady, PROVIDER_DEFAULTS, useAiConfig } from '../src/services/aiConfig';
import { AppLockSetting } from '../src/components/AppLock';
import { CloudBackupSettings } from '../src/components/CloudBackupSettings';
import { requestShieldPermission, scheduleShieldAlerts, SHIELD_TIMES, useShieldSettings } from '../src/services/dailyShieldNotify';
import { ensureResourcesInstalled, getResourceStatus, InstalledResourceState } from '../src/services/resources';
import { calendarWidgetAvailable, refreshCalendarWidget } from '../src/widgets/CalendarWidgetSync';

type IconType = React.ComponentType<{ size?: number; color?: string; strokeWidth?: number }>;

/** One collapsible section: a quiet header with the current value, and its content below when open. */
function Section({ icon: Icon, tint, title, summary, open, onToggle, children }: { icon: IconType; tint: string; title: string; summary?: string; open: boolean; onToggle: () => void; children: React.ReactNode }) {
  const { theme } = useVinnoli();
  return (
    <View style={[styles.section, { borderColor: open ? theme.accentBlue : theme.border, backgroundColor: theme.bgSurface }]}>
      <Pressable onPress={onToggle} accessibilityRole="button" accessibilityState={{ expanded: open }} style={({ pressed }) => [styles.head, pressed && { backgroundColor: theme.bgSubtle }]}>
        <View style={[styles.badge, { backgroundColor: tint + '1F' }]}>
          <Icon size={19} color={tint} strokeWidth={2} />
        </View>
        <Text style={[styles.headTitle, { color: theme.textPrimary }]}>{title}</Text>
        {summary ? (
          <Text style={[styles.headSum, { color: theme.textMuted }]} numberOfLines={1}>
            {summary}
          </Text>
        ) : null}
        <View style={{ transform: [{ rotate: open ? '180deg' : '0deg' }] }}>
          <ChevronDown size={18} color={theme.textMuted} />
        </View>
      </Pressable>
      {open ? <View style={[styles.body, { borderTopColor: theme.border }]}>{children}</View> : null}
    </View>
  );
}

function Line({ label, value, onPress, right }: { label: string; value?: string; onPress?: () => void; right?: React.ReactNode }) {
  const { theme } = useVinnoli();
  const inner = (
    <View style={styles.line}>
      <View style={{ flex: 1 }}>
        <Text style={[styles.lineLabel, { color: theme.textPrimary }]}>{label}</Text>
        {value ? <Text style={[styles.lineValue, { color: theme.textMuted }]}>{value}</Text> : null}
      </View>
      {right ?? (onPress ? <ChevronRight size={18} color={theme.textMuted} /> : null)}
    </View>
  );
  return onPress ? (
    <Pressable onPress={onPress} accessibilityRole="button">
      {inner}
    </Pressable>
  ) : (
    inner
  );
}

function Field({ label, hint, ...p }: { label: string; hint?: string } & React.ComponentProps<typeof TextInput>) {
  const { theme } = useVinnoli();
  return (
    <View style={{ gap: 6 }}>
      <Text style={[styles.fieldLabel, { color: theme.textMuted }]}>{label}</Text>
      <TextInput
        autoCapitalize="none"
        autoCorrect={false}
        placeholderTextColor={theme.textMuted}
        {...p}
        style={[styles.input, { color: theme.textPrimary, borderColor: theme.border, backgroundColor: theme.bgSubtle }]}
      />
      {hint ? <Text style={[styles.hint, { color: theme.textMuted }]}>{hint}</Text> : null}
    </View>
  );
}

function CalendarWidgetSettings() {
  const { theme, t, location } = useVinnoli();
  const [status, setStatus] = useState<'idle' | 'refreshing' | 'saved' | 'error'>('idle');

  async function refresh() {
    setStatus('refreshing');
    try {
      await refreshCalendarWidget(location);
      setStatus('saved');
    } catch {
      setStatus('error');
    }
  }

  if (!calendarWidgetAvailable) {
    return <Text style={{ color: theme.textMuted }}>{t(
      'முகப்புத் திரை விட்ஜெட்டைப் பயன்படுத்த, விண்ணொளியின் தனிச் செயலியை நிறுவவும்.',
      'Install the standalone Vinnoli app to use the home-screen widget.',
    )}</Text>;
  }

  return (
    <>
      <Text style={{ color: theme.textMuted }}>{t(
        'சாதன முகப்புத் திரையின் விட்ஜெட் பட்டியலில் தமிழ் நாட்காட்டியைச் சேர்க்கவும்.',
        'Add Tamil Calendar from your device’s home-screen widget picker.',
      )}</Text>
      {Platform.OS === 'android' && <Text style={{ color: theme.textMuted }}>{t(
        'நாட்காட்டியைப் புதுப்பிக்க விண்ணொளியைத் திறக்கவும்.', 'Open Vinnoli to refresh the widget.',
      )}</Text>}
      <Line label={status === 'refreshing' ? t('புதுப்பிக்கிறது…', 'Refreshing…') : t('விட்ஜெட்டைப் புதுப்பி', 'Refresh widget')}
        onPress={status === 'refreshing' ? undefined : refresh} />
      {status === 'saved' && <Text accessibilityLiveRegion="polite" style={{ color: theme.green }}>{t(
        'விட்ஜெட் தரவு புதுப்பிக்கப்பட்டது.', 'Widget data updated.',
      )}</Text>}
      {status === 'error' && <Text accessibilityLiveRegion="polite" style={{ color: theme.rose }}>{t(
        'புதுப்பிக்க முடியவில்லை. மீண்டும் முயலவும். சிக்கல் தொடர்ந்தால் செயலியைப் புதுப்பிக்கவும்.',
        'Refresh failed. Try again. If it persists, update Vinnoli to the latest installed build.',
      )}</Text>}
    </>
  );
}

/** AI assistant: provider, key (kept in the device keystore), model and optional endpoint. */
function AiSettings() {
  const { theme, t } = useVinnoli();
  const router = useRouter();
  const { config, loaded, save } = useAiConfig();
  const [draft, setDraft] = useState<AiConfig>(config);
  const [showKey, setShowKey] = useState(false);
  const [saved, setSaved] = useState(false);
  useEffect(() => {
    if (loaded) setDraft(config);
  }, [loaded, config]);

  const def = PROVIDER_DEFAULTS[draft.provider];
  const set = (patch: Partial<AiConfig>) => {
    setSaved(false);
    setDraft((d) => ({ ...d, ...patch }));
  };
  const keyless = draft.provider === 'custom';

  return (
    <View style={{ gap: 16 }}>
      <Segmented<AiProvider>
        value={draft.provider}
        onChange={(p) => set({ provider: p })}
        options={[
          { id: 'anthropic', label: 'Claude' },
          { id: 'openai', label: 'OpenAI' },
          { id: 'custom', label: t('சர்வர்', 'Custom') },
        ]}
      />
      {draft.provider !== 'anthropic' ? (
        <Field
          label={draft.provider === 'custom' ? t('சர்வர் முகவரி', 'Endpoint URL') : t('முகவரி (விருப்பம்)', 'Endpoint URL (optional)')}
          value={draft.endpoint}
          onChangeText={(v) => set({ endpoint: v })}
          placeholder={draft.provider === 'custom' ? 'https://your-server/v1' : def.endpoint}
          keyboardType="url"
          hint={t('OpenAI முறையிலான /chat/completions முகவரி', 'An OpenAI-compatible base URL (ends before /chat/completions)')}
        />
      ) : null}
      <View style={{ gap: 6 }}>
        <Field
          label={keyless ? t('API key (விருப்பம்)', 'API key (optional)') : 'API key'}
          value={draft.apiKey}
          onChangeText={(v) => set({ apiKey: v })}
          placeholder={draft.provider === 'anthropic' ? 'sk-ant-…' : 'sk-…'}
          secureTextEntry={!showKey}
        />
        <Pressable onPress={() => setShowKey((s) => !s)} hitSlop={8} accessibilityRole="button">
          <Text style={{ color: theme.accentBlue, fontSize: 12.5, fontWeight: '700' }}>{showKey ? t('மறை', 'Hide key') : t('key-ஐக் காட்டு', 'Show key')}</Text>
        </Pressable>
      </View>
      <Field label={t('மாடல்', 'Model')} value={draft.model} onChangeText={(v) => set({ model: v })} placeholder={def.model || 'model-name'} />
      <Text style={[styles.hint, { color: theme.textMuted }]}>
        {Platform.OS === 'web'
          ? t('உலாவியில் விசை இந்த அமர்வுக்கு மட்டும் இருக்கும். கேள்வியும் தேவையான ஜாதகத் தகவலும் தேர்ந்த சேவைக்குச் செல்லும்.', 'On the web, the key stays in this tab for the session. Your question and relevant chart facts go to the chosen service.')
          : t('விசை சாதனத்தின் பாதுகாப்பான சேமிப்பில் இருக்கும். கேள்வியும் தேவையான ஜாதகத் தகவலும் தேர்ந்த சேவைக்குச் செல்லும்.', 'The key is stored securely on this device. Your question and relevant chart facts go to the chosen service.')}
      </Text>
      <View style={[styles.testRow, { borderColor: theme.border }]}>
        <View style={{ flex: 1 }}>
          <Text style={[styles.lineLabel, { color: theme.textPrimary }]}>{t('சோதனை முறை', 'Testing mode')}</Text>
          <Text style={[styles.hint, { color: theme.textMuted }]}>{t('API key இல்லாமலே AI திரையைப் பார்க்கலாம்; மாதிரி பதில்கள் மட்டும் வரும், எதுவும் அனுப்பப்படாது.', 'See the in-app AI without a key. Replies are built-in samples and nothing is sent anywhere.')}</Text>
        </View>
        <Switch value={config.testMode} onValueChange={(v) => void save({ ...config, testMode: v })} trackColor={{ true: theme.textPrimary, false: theme.bgSubtle }} />
      </View>
      <View style={styles.btnRow}>
        <Pressable
          onPress={async () => {
            await save({ ...draft, apiKey: draft.apiKey.trim() });
            setSaved(true);
          }}
          accessibilityRole="button"
          style={[styles.btn, { backgroundColor: theme.textPrimary }]}
        >
          <Text style={[styles.btnText, { color: theme.bgCanvas }]}>{saved ? t('சேமிக்கப்பட்டது ✓', 'Saved ✓') : t('சேமி', 'Save')}</Text>
        </Pressable>
        <Pressable
          onPress={() => router.push('/ai-chat' as Href)}
          disabled={!isAiEnabled(config)}
          accessibilityRole="button"
          style={[styles.btn, { borderWidth: 1, borderColor: theme.border, opacity: isAiEnabled(config) ? 1 : 0.4 }]}
        >
          <Text style={[styles.btnText, { color: theme.textPrimary }]}>{t('AI-யிடம் கேள்', 'Try chat')}</Text>
        </Pressable>
      </View>
      {draft.apiKey ? (
        <Pressable
          onPress={async () => {
            const cleared = { ...draft, apiKey: '' };
            setDraft(cleared);
            await save(cleared);
            setSaved(false);
          }}
          hitSlop={8}
          accessibilityRole="button"
        >
          <Text style={{ color: theme.rose, fontSize: 13, fontWeight: '700' }}>{t('key-ஐ நீக்கு', 'Remove saved key')}</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

/** Morning alert for Chandrashtamam and Tara Bala: only sent on days that matter. */
function ShieldSettings() {
  const { theme, t, lang, chart, location } = useVinnoli();
  const { settings, update } = useShieldSettings();
  const [note, setNote] = useState('');
  const fmt = (h: number, m: number) => `${h % 12 || 12}:${String(m).padStart(2, '0')} ${h < 12 ? 'AM' : 'PM'}`;

  const toggle = async (on: boolean) => {
    setNote('');
    if (on) {
      const p = await requestShieldPermission();
      if (p !== 'granted') {
        setNote(
          p === 'denied'
            ? t('அறிவிப்பு அனுமதி மறுக்கப்பட்டது. தொலைபேசி அமைப்புகளில் இயக்கவும்.', 'Notification permission was denied. Turn it on in your phone settings.')
            : t('இந்தப் பதிப்பில் அறிவிப்புகள் இல்லை. புதிய பதிப்பை நிறுவவும்.', 'This build has no notification support yet. Install the newest build.')
        );
        return;
      }
    }
    update({ enabled: on });
    void scheduleShieldAlerts(chart, location.timezone, lang === 'ta' ? 'ta' : 'en', { ...settings, enabled: on });
  };
  const pick = (hour: number, minute: number) => {
    update({ hour, minute });
    void scheduleShieldAlerts(chart, location.timezone, lang === 'ta' ? 'ta' : 'en', { ...settings, hour, minute });
  };

  return (
    <View style={{ gap: 12 }}>
      <Line
        label={t('காலை எச்சரிக்கை', 'Morning alert')}
        value={t('சந்திராஷ்டமம் அல்லது தாரா பலன் முக்கியமான நாட்களில் மட்டும்', 'Only on days when Chandrashtamam or Tara Bala matters')}
        right={<Switch value={settings.enabled} onValueChange={toggle} trackColor={{ true: theme.textPrimary, false: theme.bgSubtle }} />}
      />
      {settings.enabled ? (
        <View style={{ gap: 8 }}>
          <Text style={[styles.lineValue, { color: theme.textMuted }]}>{t('எச்சரிக்கை நேரம்', 'Alert time')}</Text>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
            {SHIELD_TIMES.map((x) => {
              const on = x.hour === settings.hour && x.minute === settings.minute;
              return (
                <Pressable
                  key={`${x.hour}:${x.minute}`}
                  onPress={() => pick(x.hour, x.minute)}
                  accessibilityRole="button"
                  accessibilityState={{ selected: on }}
                  style={{ borderWidth: 1, borderColor: on ? theme.textPrimary : theme.border, backgroundColor: on ? theme.textPrimary : 'transparent', borderRadius: 99, paddingHorizontal: 13, paddingVertical: 7 }}
                >
                  <Text style={{ color: on ? theme.bgCanvas : theme.textPrimary, fontSize: 12.5, fontWeight: '700' }}>{fmt(x.hour, x.minute)}</Text>
                </Pressable>
              );
            })}
          </View>
        </View>
      ) : null}
      {note ? <Text style={{ color: theme.rose, fontSize: 12.5, fontWeight: '600', lineHeight: 18 }}>{note}</Text> : null}
    </View>
  );
}

/** Export everything as text (share sheet or clipboard) and restore it later or on another phone. */
/** App settings: quiet, collapsible sections. */
export default function SettingsScreen() {
  const { theme, t, lang, setLang, dark, toggleDark, location, openLocationPicker, activeInput, chart, savedProfiles, ayanamsa, setAyanamsa } = useVinnoli();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const rel = RELATION_LABELS[activeInput.relation] || RELATION_LABELS.other;
  const L = (ta: string, en: string) => (lang === 'ta' ? ta : en);
  const { config } = useAiConfig();
  const { settings: shieldSettings } = useShieldSettings();
  const [openId, setOpenId] = useState<string | null>(null);
  const toggle = (id: string) => {
    LayoutAnimation.configureNext(LayoutAnimation.create(200, 'easeInEaseOut', 'opacity'));
    setOpenId((cur) => (cur === id ? null : id));
  };

  const [resState, setResState] = useState<InstalledResourceState | null>(null);
  const [syncingRes, setSyncingRes] = useState(false);
  useEffect(() => {
    void getResourceStatus().then(setResState).catch(() => {});
  }, []);
  const refreshResources = async () => {
    if (syncingRes) return;
    setSyncingRes(true);
    await ensureResourcesInstalled(undefined, true);
    setResState(await getResourceStatus());
    setSyncingRes(false);
  };

  const ayan = AYANAMSA_OPTIONS.find((o) => o.id === ayanamsa) ?? AYANAMSA_OPTIONS[0];

  return (
    <View style={[styles.root, { backgroundColor: theme.bgCanvas, paddingTop: insets.top }]}>
      <NavHeader title={t('அமைப்புகள்', 'Settings')} />

      <ScrollView contentContainerStyle={[pageStyles.column, styles.container, { paddingBottom: Math.max(insets.bottom, 12) + 32 }]} showsVerticalScrollIndicator={false}>
        <Reveal>
          <Pressable onPress={() => router.push('/jathagam-detail' as Href)} accessibilityRole="button" style={[styles.profile, { borderColor: theme.border, backgroundColor: theme.bgSurface }]}>
            <View style={[styles.avatar, { backgroundColor: theme.textPrimary }]}>
              <Text style={[styles.initial, { color: theme.bgCanvas }]}>{(activeInput.name || '?').trim().charAt(0).toUpperCase()}</Text>
            </View>
            <View style={{ flex: 1 }}>
              <Text style={[styles.pName, { color: theme.textPrimary }]} numberOfLines={1}>
                {activeInput.name}
              </Text>
              <Text style={[styles.pMeta, { color: theme.textMuted }]} numberOfLines={1}>
                {L(rel.ta, rel.en)} · {L(chart.moonSign.ta, chart.moonSign.en)} · {L(chart.ascendant.ta, chart.ascendant.en)}
              </Text>
            </View>
            <ChevronRight size={18} color={theme.textMuted} />
          </Pressable>
        </Reveal>

        <Reveal delay={40} style={{ gap: 10 }}>
          <Text style={[styles.caption, { color: theme.textMuted }]}>{t('தனிப்பயன்', 'PERSONALISE')}</Text>
          <Section icon={Palette} tint={theme.accentBlue} title={t('தோற்றம்', 'Appearance')} summary={`${dark ? t('இருள்', 'Dark') : t('ஒளி', 'Light')} · ${lang === 'ta' ? 'தமிழ்' : 'English'}`} open={openId === 'look'} onToggle={() => toggle('look')}>
            <Line label={t('இருள் தோற்றம்', 'Dark mode')} right={<Switch value={dark} onValueChange={toggleDark} trackColor={{ true: theme.textPrimary, false: theme.bgSubtle }} />} />
            <View style={{ gap: 8, paddingTop: 4 }}>
              <Text style={[styles.lineLabel, { color: theme.textPrimary }]}>{t('மொழி', 'Language')}</Text>
              <Segmented<'ta' | 'en'>
                value={lang}
                onChange={setLang}
                options={[
                  { id: 'ta', label: 'தமிழ்' },
                  { id: 'en', label: 'English' },
                ]}
              />
            </View>
          </Section>

          <Section icon={MapPin} tint={theme.rose} title={t('இடம்', 'Location')} summary={location.label.split(',')[0]} open={openId === 'loc'} onToggle={() => toggle('loc')}>
            <Line label={location.label} value={location.timezone} onPress={openLocationPicker} />
            <Text style={[styles.hint, { color: theme.textMuted }]}>{t('பஞ்சாங்கம், நாட்காட்டி, முகூர்த்தம் இந்த இடத்தைப் பயன்படுத்தும்.', 'Panchangam, calendar and muhurtham use this location.')}</Text>
          </Section>

          <Text style={[styles.caption, { color: theme.textMuted }]}>{t('ஜோதிடம்', 'ASTROLOGY')}</Text>
          <Section icon={Users} tint={theme.amber} title={t('ஜாதகங்கள்', 'Charts')} summary={t(`${savedProfiles.length} சேமிப்பு`, `${savedProfiles.length} saved`)} open={openId === 'charts'} onToggle={() => toggle('charts')}>
            <Line label={t('என் ஜாதகங்கள்', 'My charts')} onPress={() => router.push('/(tabs)/jathagam' as Href)} />
            <Line label={t('புதிய ஜாதகம்', 'Add a new chart')} onPress={() => router.push('/newchart' as Href)} />
          </Section>

          <Section icon={Calculator} tint={theme.green} title={t('கணக்கீடு', 'Calculation')} summary={ayan.en} open={openId === 'calc'} onToggle={() => toggle('calc')}>
            {AYANAMSA_OPTIONS.map((o) => {
              const on = ayanamsa === o.id;
              return (
                <Pressable key={o.id} onPress={() => setAyanamsa(o.id)} accessibilityRole="radio" accessibilityState={{ selected: on }} style={styles.line}>
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.lineLabel, { color: theme.textPrimary }]}>
                      {t(o.ta, o.en)}
                      {o.tamilNadu ? <Text style={{ color: theme.green, fontSize: 12 }}>{`  ${t('பரிந்துரை', 'recommended')}`}</Text> : null}
                    </Text>
                    <Text style={[styles.lineValue, { color: theme.textMuted }]}>{t(o.descTa, o.descEn)}</Text>
                  </View>
                  {on ? <Check size={20} color={theme.textPrimary} strokeWidth={2.6} /> : null}
                </Pressable>
              );
            })}
            <Text style={[styles.hint, { color: theme.textMuted }]}>
              {t('ஜாதகம், பொருத்தத்திற்கு மட்டும். நாட்காட்டி & பஞ்சாங்கம் எப்போதும் லஹிரி.', 'Applies to Jathagam and Porutham. Calendar and almanac always use Lahiri.')}
            </Text>
          </Section>

          <Text style={[styles.caption, { color: theme.textMuted }]}>{t('உதவி & அறிவிப்பு', 'ASSISTANT & ALERTS')}</Text>
          <Section icon={Bell} tint={theme.amber} title={t('தினசரி கவசம்', 'Daily shield')} summary={shieldSettings.enabled ? t('இயக்கத்தில்', 'On') : t('அணைப்பு', 'Off')} open={openId === 'shield'} onToggle={() => toggle('shield')}>
            <ShieldSettings />
          </Section>

          <Section icon={Bot} tint={theme.accentBlue} title={t('AI உதவியாளர்', 'AI assistant')} summary={isAiReady(config) ? PROVIDER_DEFAULTS[config.provider].label : config.testMode ? t('சோதனை', 'Test mode') : t('அமைக்கவில்லை', 'Not set')} open={openId === 'ai'} onToggle={() => toggle('ai')}>
            <AiSettings />
          </Section>

          <Text style={[styles.caption, { color: theme.textMuted }]}>{t('தரவு', 'DATA')}</Text>
          {Platform.OS !== 'web' && (
            <Section icon={LockKeyhole} tint={theme.accentBlue} title={t('தனியுரிமை', 'Privacy')}
              summary={t('செயலி பூட்டு', 'App lock')} open={openId === 'privacy'} onToggle={() => toggle('privacy')}>
              <AppLockSetting />
            </Section>
          )}
          {Platform.OS !== 'web' && (
            <Section icon={CalendarDays} tint={theme.indigo} title={t('நாட்காட்டி விட்ஜெட்', 'Calendar widget')}
              summary={t('முகப்புத் திரை', 'Home screen')} open={openId === 'widget'} onToggle={() => toggle('widget')}>
              <CalendarWidgetSettings />
            </Section>
          )}
          <Section icon={DatabaseBackup} tint={theme.green} title={t('காப்புப்பிரதி', 'Backup')} summary={t('மறைகுறியாக்கப்பட்ட கோப்பு', 'Encrypted file')} open={openId === 'backup'} onToggle={() => toggle('backup')}>
            <CloudBackupSettings />
          </Section>

          <Section icon={Info} tint={theme.textMuted} title={t('பற்றி', 'About')} summary={`v${Constants.expoConfig?.version ?? '1.0.0'}`} open={openId === 'about'} onToggle={() => toggle('about')}>
            <View style={styles.about}>
              <Image source={require('../assets/images/icon.png')} style={styles.logo} />
              <View style={{ flex: 1 }}>
                <Text style={[styles.lineLabel, { color: theme.textPrimary, fontSize: 17 }]}>Vinnoli</Text>
                <Text style={[styles.lineValue, { color: theme.textMuted }]}>{t('தமிழ் ஜோதிடம் & பஞ்சாங்கம்', 'Vedic astrology & almanac')}</Text>
              </View>
            </View>
            <Line
              label={t('கூடுதல் வளங்கள்', 'Downloaded resources')}
              value={syncingRes ? t('பதிவிறக்குகிறது…', 'Downloading…') : resState ? `v${resState.version} · ${Math.round(resState.totalBytes / 1024)} KB` : t('தட்டி ஒத்திசைக்கவும்', 'Tap to sync')}
              onPress={refreshResources}
            />
            <Text style={[styles.hint, { color: theme.textMuted }]}>
              {t('கணிப்புகள் வழிகாட்டுதலுக்காக மட்டுமே; முக்கிய முடிவுகளுக்கு அனுபவமுள்ள ஜோதிடரை அணுகவும். உங்கள் தரவு இந்தச் சாதனத்திலேயே இருக்கும்.', 'Predictions are for guidance only; consult an experienced astrologer for major decisions. Your data stays on this device.')}
            </Text>
          </Section>
        </Reveal>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  container: { padding: 16, gap: 16 },
  profile: { flexDirection: 'row', alignItems: 'center', gap: 14, borderWidth: 1, borderRadius: 22, padding: 16 },
  avatar: { width: 48, height: 48, borderRadius: 24, alignItems: 'center', justifyContent: 'center' },
  initial: { fontSize: 21, fontWeight: '800' },
  pName: { fontSize: 18, fontWeight: '800', letterSpacing: -0.3 },
  pMeta: { fontSize: 12.5, fontWeight: '500', marginTop: 2 },
  section: { borderWidth: 1, borderRadius: 22, overflow: 'hidden' },
  head: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 14, minHeight: 64 },
  badge: { width: 36, height: 36, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  caption: { fontSize: 11, fontWeight: '800', letterSpacing: 1, marginTop: 8, marginLeft: 4 },
  headTitle: { fontSize: 16, fontWeight: '700' },
  headSum: { flex: 1, textAlign: 'right', fontSize: 13, fontWeight: '500' },
  body: { borderTopWidth: StyleSheet.hairlineWidth, padding: 16, gap: 14 },
  line: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 44 },
  lineLabel: { fontSize: 15, fontWeight: '700' },
  lineValue: { fontSize: 12.5, lineHeight: 18, marginTop: 1 },
  hint: { fontSize: 12, lineHeight: 18 },
  fieldLabel: { fontSize: 12.5, fontWeight: '700' },
  input: { borderWidth: 1, borderRadius: 14, paddingHorizontal: 14, minHeight: 50, fontSize: 15, fontWeight: '600' },
  testRow: { flexDirection: 'row', alignItems: 'center', gap: 12, borderWidth: 1, borderRadius: 16, padding: 14 },
  btnRow: { flexDirection: 'row', gap: 10 },
  btn: { flex: 1, minHeight: 50, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  btnText: { fontSize: 15, fontWeight: '800' },
  about: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  logo: { width: 48, height: 48, borderRadius: 14 },
});
