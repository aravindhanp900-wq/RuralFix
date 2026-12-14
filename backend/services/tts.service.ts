function splitTextIntoChunks(text: string, maxLen = 180): string[] {
  const words = text.split(/\s+/);
  const chunks: string[] = [];
  let current = '';

  for (const word of words) {
    if ((current + ' ' + word).trim().length <= maxLen) {
      current = (current + ' ' + word).trim();
    } else {
      if (current) chunks.push(current);
      current = word;
    }
  }
  if (current) chunks.push(current);
  return chunks.length > 0 ? chunks : [text];
}

async function fetchChunkAudio(chunk: string, targetLang: string): Promise<Buffer | null> {
  try {
    const url = `https://translate.google.com/translate_tts?ie=UTF-8&tl=${targetLang}&client=tw-ob&q=${encodeURIComponent(chunk)}`;
    const res = await fetch(url, {
      headers: {
        'User-Agent':
          'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
        Referer: 'https://translate.google.com/',
      },
    });
    if (!res.ok) return null;
    const arrayBuffer = await res.arrayBuffer();
    return Buffer.from(arrayBuffer);
  } catch (err) {
    console.error('Error fetching TTS chunk:', err);
    return null;
  }
}

export async function synthesizeSpeechBuffer(text: string, lang = 'ta'): Promise<Buffer | null> {
  const targetLang = lang === 'ta' ? 'ta' : 'en';
  const chunks = splitTextIntoChunks(text.trim(), 180);
  const audioBuffers = await Promise.all(chunks.map((chunk) => fetchChunkAudio(chunk, targetLang)));
  const validBuffers = audioBuffers.filter((b): b is Buffer => b !== null);
  if (validBuffers.length === 0) return null;
  return Buffer.concat(validBuffers);
}
