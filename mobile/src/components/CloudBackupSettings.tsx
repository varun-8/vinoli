import React, { useRef, useState } from 'react';
import { Platform, Pressable, StyleSheet, View } from 'react-native';
import { CloudDownload, CloudUpload, LockKeyhole } from 'lucide-react-native';
import { reloadAppAsync } from 'expo';
import { useVinnoliAppearance } from '../context/AppContext';
import { buildBackup, parseBackup, restoreBackup, type ParseResult } from '../services/backup';
import { Text, TextInput } from './AppText';
import { ConfirmSheet } from './ConfirmSheet';
import { Segmented } from './ui';

export function CloudBackupSettings() {
  const { theme, t } = useVinnoliAppearance();
  const [mode, setMode] = useState<'save' | 'restore'>('save');
  const [passphrase, setPassphrase] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [file, setFile] = useState<{ name: string; contents: string } | null>(null);
  const [legacy, setLegacy] = useState<string | null>(null);
  const [preview, setPreview] = useState<Extract<ParseResult, { ok: true }> | null>(null);
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState<{ text: string; error: boolean } | null>(null);
  const working = useRef(false);

  async function run(operation: () => Promise<void>, error: string) {
    if (working.current) return;
    working.current = true;
    setBusy(true);
    setNote(null);
    try {
      await operation();
    } catch {
      setNote({ text: error, error: true });
    } finally {
      working.current = false;
      setBusy(false);
    }
  }

  const changeMode = (value: 'save' | 'restore') => {
    if (busy) return;
    setMode(value);
    setNote(null);
    setPassphrase('');
    setConfirmPassword('');
    setFile(null);
    setLegacy(null);
  };

  const exportBackup = () => {
    if (Array.from(passphrase).length < 12 || !passphrase.trim() || passphrase !== confirmPassword) {
      setNote({ text: t('ஒரே கடவுச்சொல்லை இருமுறை உள்ளிடவும். குறைந்தது 12 எழுத்துகள் தேவை.', 'Enter the same passphrase twice. Use at least 12 characters.'), error: true });
      return;
    }
    void run(async () => {
      const [{ encryptBackup }, { saveEncryptedFile }] = await Promise.all([
        import('../services/encryptedBackup'), import('../services/backupFiles'),
      ]);
      const encrypted = await encryptBackup(JSON.stringify(await buildBackup()), passphrase);
      await saveEncryptedFile(encrypted);
      setPassphrase('');
      setConfirmPassword('');
      setNote({ text: t('உங்கள் மேகச் சேமிப்பில் கோப்பு உள்ளதா எனச் சரிபார்க்கவும்.', 'Check that the encrypted file is in your chosen cloud folder.'), error: false });
    }, t('காப்புப்பிரதியை உருவாக்க முடியவில்லை.', 'Could not create the encrypted backup.'));
  };

  const pickFile = () => run(async () => {
    const { selectBackupFile } = await import('../services/backupFiles');
    const selected = await selectBackupFile();
    if (!selected) return;
    setFile(selected);
    setLegacy(null);
  }, t('கோப்பை வாசிக்க முடியவில்லை.', 'Could not read the backup file.'));

  const previewBackup = () => run(async () => {
    if (!legacy?.trim() && (!file || !passphrase)) {
      setNote({ text: t('கோப்பையும் கடவுச்சொல்லையும் உள்ளிடவும்.', 'Choose a file and enter its passphrase.'), error: true });
      return;
    }
    const plaintext = file ? await (await import('../services/encryptedBackup')).decryptBackup(file.contents, passphrase) : legacy ?? '';
    const parsed = parseBackup(plaintext);
    if (!parsed.ok) throw new Error(parsed.reason);
    setPreview(parsed);
    setPassphrase('');
  }, t('கோப்பைத் திறக்க முடியவில்லை. கோப்பையும் கடவுச்சொல்லையும் சரிபார்க்கவும்.', 'Could not open the backup. Check the file and passphrase.'));

  const applyBackup = () => {
    if (!preview) return;
    const backup = preview.backup;
    setPreview(null);
    void run(async () => {
      await restoreBackup(backup);
      setFile(null);
      setLegacy(null);
      setNote({ text: t('மீட்டெடுக்கப்பட்டது.', 'Backup restored.'), error: false });
      try {
        if (Platform.OS === 'web') window.location.reload();
        else await reloadAppAsync();
      } catch {
        setNote({ text: t('மீட்டெடுக்கப்பட்டது. செயலியை மீண்டும் திறக்கவும்.', 'Backup restored. Reopen the app to load it.'), error: false });
      }
    }, t('மீட்டெடுப்பு நிறைவடையவில்லை.', 'Restore did not complete.'));
  };

  const inputColors = { color: theme.textPrimary, borderColor: theme.border, backgroundColor: theme.bgSubtle };
  return (
    <View style={styles.content}>
      <View style={[styles.notice, { backgroundColor: theme.accentBlueSoft }]}>
        <LockKeyhole size={21} color={theme.accentBlue} />
        <View style={{ flex: 1, gap: 3 }}>
          <Text style={[styles.heading, { color: theme.textPrimary }]}>{t('மறைகுறியாக்கப்பட்ட காப்புப்பிரதி', 'Encrypted cloud backup')}</Text>
          <Text style={{ color: theme.textMuted }}>
            {t('ஜாதகங்கள், உரையாடல்கள் மற்றும் அமைப்புகளைப் பாதுகாக்கலாம். AI விசைகள் சேர்க்கப்படாது.', 'Protect saved charts, chats, and settings. AI keys stay on this device.')}
          </Text>
        </View>
      </View>
      <Segmented<'save' | 'restore'> value={mode} onChange={changeMode}
        options={[{ id: 'save', label: t('காப்பெடு', 'Back up') }, { id: 'restore', label: t('மீட்டெடு', 'Restore') }]} />
      {mode === 'save' && <Text style={{ color: theme.textMuted }}>{Platform.OS === 'web'
        ? t('கோப்பைப் பதிவிறக்கி உங்கள் மேகச் சேமிப்பில் பதிவேற்றவும்.', 'Download the file, then upload it to your cloud drive.')
        : t('பகிர்வுப் பட்டியலில் Drive அல்லது Files மூலம் மேகக் கோப்புறையைத் தேர்ந்தெடுக்கவும்.', 'Choose Drive or a cloud folder in Files from the share sheet.')}</Text>}
      {mode === 'restore' && (
        <Pressable accessibilityRole="button" disabled={busy} onPress={pickFile} style={[styles.button, { backgroundColor: theme.bgSubtle }]}>
          <CloudDownload size={19} color={theme.accentBlue} />
          <Text style={[styles.buttonLabel, { color: theme.textPrimary }]}>{file?.name ?? t('காப்புக் கோப்பைத் தேர்வு செய்', 'Choose backup file')}</Text>
        </Pressable>
      )}
      {legacy === null && (mode === 'save' || !!file) && (
        <TextInput value={passphrase} onChangeText={setPassphrase} secureTextEntry autoCapitalize="none" autoCorrect={false}
          editable={!busy} maxLength={256} placeholder={t('கடவுச்சொல்', 'Passphrase')} accessibilityLabel={t('காப்புப்பிரதி கடவுச்சொல்', 'Backup passphrase')}
          placeholderTextColor={theme.textMuted} style={[styles.field, inputColors]} />
      )}
      {mode === 'save' ? (
        <>
          <TextInput value={confirmPassword} onChangeText={setConfirmPassword} secureTextEntry autoCapitalize="none" autoCorrect={false}
            editable={!busy} maxLength={256} placeholder={t('கடவுச்சொல்லை மீண்டும் உள்ளிடு', 'Confirm passphrase')}
            accessibilityLabel={t('கடவுச்சொல்லை உறுதிசெய்', 'Confirm passphrase')} placeholderTextColor={theme.textMuted} style={[styles.field, inputColors]} />
          <Text style={{ color: theme.textMuted }}>{t('கடவுச்சொல்லைப் பாதுகாப்பாக வைத்திருங்கள். அதை மீட்டெடுக்க முடியாது.', 'Keep your passphrase safe. Vinnoli cannot recover it.')}</Text>
        </>
      ) : !file && (
        legacy === null ? <Pressable accessibilityRole="button" disabled={busy} onPress={() => setLegacy('')} style={styles.legacy}>
          <Text style={{ color: theme.accentBlue }}>{t('பழைய உரைக் காப்பை ஒட்டு', 'Paste an older text backup')}</Text>
        </Pressable> : <TextInput value={legacy} onChangeText={setLegacy} multiline editable={!busy} autoCorrect={false}
          accessibilityLabel={t('பழைய உரைக் காப்பு', 'Older text backup')}
          placeholder={t('பழைய JSON காப்பை ஒட்டு', 'Paste the older JSON backup')} placeholderTextColor={theme.textMuted} style={[styles.field, inputColors]} />
      )}
      {(mode === 'save' || file || legacy?.trim()) && (
        <Pressable accessibilityRole="button" accessibilityState={{ busy, disabled: busy }} disabled={busy}
          onPress={mode === 'save' ? exportBackup : previewBackup} style={[styles.button, { backgroundColor: theme.textPrimary }]}>
          {mode === 'save' ? <CloudUpload size={19} color={theme.bgCanvas} /> : <LockKeyhole size={19} color={theme.bgCanvas} />}
          <Text style={[styles.buttonLabel, { color: theme.bgCanvas }]}>{busy ? t('செயலாக்குகிறது…', 'Working…')
            : mode === 'save' ? t('மறைகுறியாக்கி சேமி', 'Encrypt and save') : t('காப்பைத் திற', 'Open backup')}</Text>
        </Pressable>
      )}
      {note && <Text accessibilityLiveRegion="polite" style={{ color: note.error ? theme.rose : theme.green }}>{note.text}</Text>}
      <ConfirmSheet visible={!!preview} icon={CloudDownload} title={t('காப்பை மீட்டெடுக்கவா?', 'Restore this backup?')}
        message={preview ? t(`${preview.profiles} ஜாதகங்கள் உட்பட ${preview.keys} உருப்படிகள் மாற்றப்படும்.`,
          `This will replace matching data on this device with ${preview.keys} items, including ${preview.profiles} saved charts.`) : ''}
        confirmLabel={t('மீட்டெடு', 'Restore')} cancelLabel={t('வேண்டாம்', 'Cancel')}
        onCancel={() => setPreview(null)} onConfirm={applyBackup} />
    </View>
  );
}

const styles = StyleSheet.create({
  content: { gap: 12 },
  heading: { fontSize: 16, fontWeight: '800' },
  notice: { flexDirection: 'row', alignItems: 'flex-start', gap: 12, padding: 14, borderRadius: 16 },
  field: { minHeight: 48, borderRadius: 14, borderWidth: StyleSheet.hairlineWidth, paddingHorizontal: 14, paddingVertical: 10, fontSize: 15 },
  button: { minHeight: 48, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 9, padding: 12, borderRadius: 14 },
  buttonLabel: { flexShrink: 1, fontSize: 15, fontWeight: '700' },
  legacy: { minHeight: 44, justifyContent: 'center' },
});
