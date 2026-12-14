import type { Language } from '../types';

interface RecognitionAlternative {
  transcript: string;
}

interface RecognitionResult {
  isFinal: boolean;
  length: number;
  [index: number]: RecognitionAlternative;
}

interface RecognitionResults {
  length: number;
  [index: number]: RecognitionResult;
}

interface RecognitionResultEvent extends Event {
  resultIndex: number;
  results: RecognitionResults;
}

interface RecognitionErrorEvent extends Event {
  error: string;
}

interface SpeechRecognitionInstance {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  maxAlternatives: number;
  onstart: (() => void) | null;
  onresult: ((event: RecognitionResultEvent) => void) | null;
  onerror: ((event: RecognitionErrorEvent) => void) | null;
  onend: (() => void) | null;
  start(): void;
  stop(): void;
  abort(): void;
}

interface SpeechRecognitionConstructor {
  new (): SpeechRecognitionInstance;
}

interface SpeechWindow extends Window {
  SpeechRecognition?: SpeechRecognitionConstructor;
  webkitSpeechRecognition?: SpeechRecognitionConstructor;
}

export interface RecognitionUpdate {
  finalTranscript: string;
  interimTranscript: string;
}

export interface RecognitionCallbacks {
  onStart?: () => void;
  onTranscript?: (update: RecognitionUpdate) => void;
  onError?: (error: string) => void;
  onEnd?: () => void;
}

export interface VoiceNavigationCommand {
  route: string;
  action: 'open_report' | 'navigate';
  announcement: { en: string; ta: string };
}

let activeRecognition: SpeechRecognitionInstance | null = null;

const FEMALE_VOICE_NAME_HINTS = [
  'female',
  'woman',
  'zira',
  'heera',
  'neerja',
  'priya',
  'samantha',
  'susan',
  'aria',
  'jenny',
  'kavya',
  'pallavi',
  'veena',
  'swara',
  'kalpana',
  'meera',
];

function getRecognitionConstructor(): SpeechRecognitionConstructor | null {
  if (typeof window === 'undefined') return null;
  const speechWindow = window as SpeechWindow;
  return speechWindow.SpeechRecognition || speechWindow.webkitSpeechRecognition || null;
}

export function isSpeechRecognitionSupported(): boolean {
  return getRecognitionConstructor() !== null;
}

export function getAvailableSpeechVoices(
  synthesis: SpeechSynthesis,
  timeoutMs = 800
): Promise<SpeechSynthesisVoice[]> {
  const voices = synthesis.getVoices();
  if (voices.length > 0) return Promise.resolve(voices);

  return new Promise((resolve) => {
    let settled = false;
    const finish = () => {
      if (settled) return;
      settled = true;
      clearTimeout(timeout);
      synthesis.removeEventListener('voiceschanged', onVoicesChanged);
      resolve(synthesis.getVoices());
    };
    const onVoicesChanged = () => {
      if (synthesis.getVoices().length > 0) finish();
    };
    const timeout = setTimeout(finish, timeoutMs);
    synthesis.addEventListener('voiceschanged', onVoicesChanged);
  });
}

export function stopSpeechRecognition(): void {
  const recognition = activeRecognition;
  activeRecognition = null;
  if (!recognition) return;
  recognition.onstart = null;
  recognition.onresult = null;
  recognition.onerror = null;
  recognition.onend = null;
  try {
    recognition.abort();
  } catch {
    recognition.stop();
  }
}

export function startSpeechRecognition(
  language: Language,
  callbacks: RecognitionCallbacks
): (() => void) | null {
  const Recognition = getRecognitionConstructor();
  if (!Recognition) return null;

  stopSpeechRecognition();
  const recognition = new Recognition();
  activeRecognition = recognition;
  recognition.lang = language === 'ta' ? 'ta-IN' : 'en-IN';
  recognition.continuous = false;
  recognition.interimResults = true;
  recognition.maxAlternatives = 1;
  recognition.onstart = () => callbacks.onStart?.();
  recognition.onresult = (event) => {
    let finalTranscript = '';
    let interimTranscript = '';
    for (let index = event.resultIndex; index < event.results.length; index += 1) {
      const result = event.results[index];
      const transcript = result[0]?.transcript || '';
      if (result.isFinal) finalTranscript += transcript;
      else interimTranscript += transcript;
    }
    callbacks.onTranscript?.({
      finalTranscript: finalTranscript.trim(),
      interimTranscript: interimTranscript.trim(),
    });
  };
  recognition.onerror = (event) => callbacks.onError?.(event.error);
  recognition.onend = () => {
    if (activeRecognition === recognition) activeRecognition = null;
    callbacks.onEnd?.();
  };

  try {
    recognition.start();
  } catch (error) {
    if (activeRecognition === recognition) activeRecognition = null;
    throw error;
  }

  return () => {
    if (activeRecognition !== recognition) return;
    activeRecognition = null;
    recognition.onstart = null;
    recognition.onresult = null;
    recognition.onerror = null;
    recognition.onend = null;
    try {
      recognition.abort();
    } catch {
      recognition.stop();
    }
  };
}

export function selectBestVoice(
  voices: readonly SpeechSynthesisVoice[],
  language: Language
): SpeechSynthesisVoice | null {
  const candidates = voices
    .map((voice) => {
      const locale = voice.lang.toLowerCase();
      const name = voice.name.toLowerCase();
      const isFemaleNamed = FEMALE_VOICE_NAME_HINTS.some((hint) => name.includes(hint));
      const isMaleNamed = /\b(david|ravi|mark|male|man)\b/.test(name);

      if (language === 'ta') {
        if (!locale.startsWith('ta')) return null;
        const regionalRank = locale === 'ta-in' ? 30 : 10;
        return { voice, score: regionalRank + (isFemaleNamed ? 100 : 0) - (isMaleNamed ? 40 : 0) };
      }

      if (!locale.startsWith('en')) return null;
      const regionalRank = locale === 'en-in' || name.includes('india') ? 30 : 10;
      return { voice, score: regionalRank + (isFemaleNamed ? 100 : 0) - (isMaleNamed ? 40 : 0) };
    })
    .filter((candidate): candidate is { voice: SpeechSynthesisVoice; score: number } => candidate !== null)
    .sort((left, right) => right.score - left.score);

  return candidates[0]?.voice || null;
}

export function cleanTextForSpeech(text: string): string {
  return text
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/!\[([^\]]*)\]\([^)]+\)/g, '$1')
    .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
    .replace(/<[^>]*>/g, ' ')
    .replace(/^\s{0,3}#{1,6}\s*/gm, '')
    .replace(/^\s*[-*•]\s+/gm, '')
    .replace(/[*_`~>|]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

export function splitSpeechText(text: string, maxLength = 220): string[] {
  const chunkLimit = Math.max(1, Math.floor(maxLength));
  const sentences = text.match(/[^.!?。！？]+[.!?。！？]*/gu) || [text];
  const chunks: string[] = [];
  let current = '';

  for (const sentence of sentences) {
    const trimmed = sentence.trim();
    if (!trimmed) continue;
    if (trimmed.length > chunkLimit) {
      if (current) chunks.push(current);
      current = '';
      const words = trimmed.split(/\s+/);
      for (const word of words) {
        if (word.length > chunkLimit) {
          if (current) chunks.push(current);
          current = '';
          let part = '';
          for (const character of Array.from(word)) {
            if (part && part.length + character.length > chunkLimit) {
              chunks.push(part);
              part = '';
            }
            part += character;
          }
          current = part;
          continue;
        }
        if (current && `${current} ${word}`.length > chunkLimit) {
          chunks.push(current);
          current = word;
        } else {
          current = current ? `${current} ${word}` : word;
        }
      }
      continue;
    }
    if (current && `${current} ${trimmed}`.length > chunkLimit) {
      chunks.push(current);
      current = trimmed;
    } else {
      current = current ? `${current} ${trimmed}` : trimmed;
    }
  }

  if (current) chunks.push(current);
  return chunks;
}

const NAVIGATION_COMMANDS: Array<{
  route: string;
  action: VoiceNavigationCommand['action'];
  phrases: string[];
  en: string;
  ta: string;
}> = [
  {
    route: '/',
    action: 'navigate',
    phrases: ['go to dashboard', 'open dashboard', 'முகப்பு பக்கத்திற்கு செல்', 'முகப்புக்கு செல்'],
    en: 'Opening the dashboard.',
    ta: 'முகப்பு பலகையைத் திறக்கிறேன்.',
  },
  {
    route: '/agro/disease-detect',
    action: 'navigate',
    phrases: ['open ai leaf doctor', 'open leaf disease', 'ai இலை மருத்துவரை திற', 'இலை நோய் மருத்துவரை திற'],
    en: 'Opening the AI leaf assessment.',
    ta: 'AI இலை மதிப்பீட்டைத் திறக்கிறேன்.',
  },
  {
    route: '/agro',
    action: 'navigate',
    phrases: ['show farmer weather', 'open weather', 'விவசாய வானிலையை காட்டு', 'வானிலையை காட்டு'],
    en: 'Opening the farmer weather dashboard.',
    ta: 'விவசாய வானிலைப் பலகையைத் திறக்கிறேன்.',
  },
  {
    route: '/agro/market',
    action: 'navigate',
    phrases: ['open mandi prices', 'show mandi prices', 'மண்டி விலைகளை காட்டு', 'மண்டி விலையை காட்டு'],
    en: 'Opening the mandi market page.',
    ta: 'மண்டி சந்தைப் பக்கத்தைத் திறக்கிறேன்.',
  },
  {
    route: '/agro/schemes',
    action: 'navigate',
    phrases: ['open government schemes', 'show government schemes', 'அரசு திட்டங்களை திற', 'அரசு திட்டங்களை காட்டு'],
    en: 'Opening government schemes.',
    ta: 'அரசுத் திட்டங்களைத் திறக்கிறேன்.',
  },
  {
    route: '/ruralfix',
    action: 'open_report',
    phrases: ['report a problem', 'register a complaint', 'புகார் பதிவு செய்', 'புகார் செய்ய'],
    en: 'Opening the problem report form.',
    ta: 'புகார் பதிவு படிவத்தைத் திறக்கிறேன்.',
  },
  {
    route: '/ai-assistant',
    action: 'navigate',
    phrases: ['open help', 'open help page', 'உதவியை திற', 'உதவி பக்கத்தை திற'],
    en: 'Opening AgroBot help.',
    ta: 'AgroBot உதவியைத் திறக்கிறேன்.',
  },
];

export function processVoiceCommand(transcript: string): VoiceNavigationCommand | null {
  const normalized = transcript
    .toLocaleLowerCase()
    .normalize('NFC')
    .replace(/[.,!?;:।]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  if (!normalized) return null;

  const command = NAVIGATION_COMMANDS.find(({ phrases }) =>
    phrases.some((phrase) => normalized.includes(phrase.toLocaleLowerCase().normalize('NFC')))
  );
  return command
    ? {
        route: command.route,
        action: command.action,
        announcement: { en: command.en, ta: command.ta },
      }
    : null;
}

export function createDashboardBriefing(
  complaints: Array<{ status: string }>,
  primaryCrop: string,
  language: Language
): string {
  const pending = complaints.filter((complaint) =>
    ['reported', 'assigned'].includes(complaint.status)
  ).length;
  const inProgress = complaints.filter((complaint) => complaint.status === 'in_progress').length;
  const resolved = complaints.filter((complaint) => complaint.status === 'verified').length;
  const crop = primaryCrop.trim();

  if (language === 'ta') {
    const cropSummary = crop ? ` உங்கள் விவசாய சுயவிவரத்தில் ${crop} முதன்மைப் பயிராக உள்ளது.` : '';
    return `RuralFix பலகைச் சுருக்கம். மொத்த புகார் பதிவுகள் ${complaints.length}. நிலுவையில் ${pending}. பணியில் ${inProgress}. சரிபார்த்து முடிக்கப்பட்டவை ${resolved}.${cropSummary} நேரடி வானிலை மற்றும் மண்டி தரவு இணைக்கப்படவில்லை; அவற்றின் தற்போதைய மதிப்புகளை உறுதிப்படுத்த முடியாது.`;
  }

  const cropSummary = crop ? ` Your farmer profile lists ${crop} as the primary crop.` : '';
  return `RuralFix dashboard summary. There are ${complaints.length} complaint records, ${pending} pending, ${inProgress} in progress, and ${resolved} verified as complete.${cropSummary} Live weather and mandi feeds are not connected, so current values cannot be confirmed.`;
}

