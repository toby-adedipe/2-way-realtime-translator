export async function copyToClipboard(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    return false;
  }
}

export function downloadTranscript(
  sourceText: string,
  translationText: string,
  sourceLanguage: 'en' | 'zh' | null
): void {
  const sourceLang = sourceLanguage === 'zh' ? 'Mandarin' : 'English';
  const targetLang = sourceLanguage === 'zh' ? 'English' : 'Mandarin';

  const now = new Date();
  const dateStr = now.toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  });

  const content = `Conversation Transcript
${dateStr}

─── ${sourceLang} ───
${sourceText || '(empty)'}

─── ${targetLang} ───
${translationText || '(empty)'}
`;

  const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `transcript-${now.toISOString().slice(0, 10)}.txt`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
