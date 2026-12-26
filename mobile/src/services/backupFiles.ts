import { Platform } from 'react-native';
import { File, Paths } from 'expo-file-system';
import { getDocumentAsync } from 'expo-document-picker';
import { isAvailableAsync, shareAsync } from 'expo-sharing';
import { MAX_BACKUP_BYTES } from './encryptedBackup';

export async function saveEncryptedFile(contents: string) {
  const day = new Date().toISOString().slice(0, 10);
  const name = `Vinnoli-${day}-encrypted.json`;
  if (Platform.OS === 'web') {
    const url = URL.createObjectURL(new Blob([contents], { type: 'application/json' }));
    const link = document.createElement('a');
    link.href = url;
    link.download = name;
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    return;
  }
  if (!await isAvailableAsync()) throw new Error('File sharing is unavailable');
  const file = new File(Paths.cache, name);
  file.create({ overwrite: true });
  file.write(contents);
  await shareAsync(file.uri, { mimeType: 'application/json', UTI: 'public.json' });
}

export async function selectBackupFile() {
  const result = await getDocumentAsync({ type: '*/*', copyToCacheDirectory: true, base64: false });
  if (result.canceled) return null;
  const asset = result.assets[0];
  if (asset.size !== undefined && asset.size > MAX_BACKUP_BYTES) throw new Error('Backup is too large');
  if (Platform.OS === 'web' && asset.file) {
    return { name: asset.name, contents: await asset.file.text() };
  }
  const file = new File(asset.uri);
  if (file.size > MAX_BACKUP_BYTES) throw new Error('Backup is too large');
  return { name: asset.name, contents: await file.text() };
}
