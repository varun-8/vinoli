import { Platform } from 'react-native';

export async function exportMuhurthamCalendar(contents: string) {
  const name = 'Vinnoli-Muhurtham.ics';
  const mimeType = 'text/calendar';
  if (Platform.OS === 'web') {
    const url = URL.createObjectURL(new Blob([contents], { type: mimeType }));
    const link = document.createElement('a');
    link.href = url;
    link.download = name;
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    return;
  }
  const [{ File, Paths }, { isAvailableAsync, shareAsync }] = await Promise.all([
    import('expo-file-system'), import('expo-sharing'),
  ]);
  if (!await isAvailableAsync()) throw new Error('File sharing unavailable');
  const file = new File(Paths.cache, name);
  file.create({ overwrite: true });
  file.write(contents);
  await shareAsync(file.uri, { mimeType, UTI: 'com.apple.ical.ics' });
}
