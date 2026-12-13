import { Platform, Share } from 'react-native';

/**
 * Hands a text file to the user: a download in the browser (the iPhone web
 * app opens the share sheet to save it in Files), the share sheet in the app.
 */
export async function saveTextFile(filename: string, content: string, mime: string) {
  if (Platform.OS === 'web') {
    const blob = new Blob([content], { type: `${mime};charset=utf-8` });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    return;
  }
  await Share.share({ title: filename, message: content });
}
