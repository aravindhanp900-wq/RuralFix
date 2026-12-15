'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useRouter } from 'next/navigation';
import {
  AudioLines,
  LoaderCircle,
  Mic,
  MicOff,
  Pause,
  Play,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { useSpeechRecognition } from '../hooks/useSpeechRecognition';
import { ChatHistoryItem } from '../services/chatEngine';
import { createDashboardBriefing, processVoiceCommand } from '../services/voiceService';

type VoiceMode = 'assistant' | 'navigation';
type VoiceState = 'IDLE' | 'LISTENING' | 'PROCESSING' | 'SPEAKING' | 'ERROR';

interface VoiceAssistantModalProps {
  isOpen: boolean;
  mode: VoiceMode;
  onClose: () => void;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

export function VoiceAssistantModal({ isOpen, mode, onClose }: VoiceAssistantModalProps) {
  const router = useRouter();
  const [portalTarget, setPortalTarget] = useState<HTMLElement | null>(null);
  const {
    language,
    complaints,
    farmerProfile,
    speakText,
    stopSpeaking,
    isSpeaking,
    isPaused,
    pauseSpeaking,
    resumeSpeaking,
    speechError,
    selectedVoiceLabel,
    clearSpeechError,
    openReportModal,
  } = useApp();
  const [activeMode, setActiveMode] = useState<VoiceMode>(mode);
  const [state, setState] = useState<VoiceState>('IDLE');
  const [transcript, setTranscript] = useState('');
  const [typedMessage, setTypedMessage] = useState('');
  const [history, setHistory] = useState<ChatHistoryItem[]>([]);
  const [response, setResponse] = useState('');
  const [requestError, setRequestError] = useState<string | null>(null);
  const sessionRef = useRef(0);
  const stopSpeakingRef = useRef(stopSpeaking);
  const clearSpeechErrorRef = useRef(clearSpeechError);
  stopSpeakingRef.current = stopSpeaking;
  clearSpeechErrorRef.current = clearSpeechError;

  useEffect(() => {
    setPortalTarget(document.body);
  }, []);

  const speakResponse = useCallback(
    async (text: string, session: number) => {
      if (!text.trim() || session !== sessionRef.current) return;
      setResponse(text);
      setState('SPEAKING');
      const completed = await speakText(text, language);
      if (session !== sessionRef.current) return;
      setState(completed ? 'IDLE' : 'ERROR');
    },
    [language, speakText]
  );

  const handleFinalTranscript = useCallback(
    async (spokenText: string) => {
      const session = ++sessionRef.current;
      const requestText = spokenText.trim();
      if (!requestText) return;
      setTranscript(requestText);
      setRequestError(null);
      clearSpeechError();
      setState('PROCESSING');

      if (activeMode === 'navigation') {
        const command = processVoiceCommand(requestText);
        if (!command) {
          await speakResponse(
            language === 'ta'
              ? 'இந்த வழிசெலுத்தல் கட்டளையைப் புரிந்துகொள்ள முடியவில்லை. மீண்டும் சொல்லுங்கள்.'
              : 'I did not recognize that navigation command. Please repeat it.',
            session
          );
          return;
        }

        const announcement = command.announcement[language];
        setResponse(announcement);
        setState('SPEAKING');
        const completed = await speakText(announcement, language);
        if (session !== sessionRef.current) return;
        if (command.action === 'open_report') openReportModal();
        router.push(command.route);
        setState(completed ? 'IDLE' : 'ERROR');
        return;
      }

      try {
        const complaintContext = complaints.map((complaint) => ({
          id: complaint.id,
          title: complaint.title,
          category: complaint.category,
          status: complaint.status,
          createdAt: complaint.createdAt,
          location: {
            address: complaint.location.address,
            village: complaint.location.village,
          },
          ...(complaint.assignedWorker
            ? {
                assignedWorker: {
                  name: complaint.assignedWorker.name,
                  specialization: complaint.assignedWorker.specialization,
                },
              }
            : {}),
        }));
        const result = await fetch('/api/chat', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            message: requestText,
            language,
            complaints: complaintContext,
            history,
          }),
        });
        const payload: unknown = await result.json();
        if (!result.ok || !isRecord(payload) || typeof payload.reply !== 'string') {
          const errorMessage =
            isRecord(payload) && typeof payload.error === 'string'
              ? payload.error
              : language === 'ta'
                ? 'AgroBot-இலிருந்து பதிலைப் பெற முடியவில்லை. மீண்டும் முயற்சிக்கவும்.'
                : 'AgroBot could not return a response. Please try again.';
          throw new Error(errorMessage);
        }
        if (session !== sessionRef.current) return;
        const reply = payload.reply;
        setHistory((previous) => [
          ...previous,
          { sender: 'user', text: requestText },
          {
            sender: 'bot',
            text: reply,
            ...(typeof payload.detectedIntent === 'string' ? { intent: payload.detectedIntent } : {}),
            ...(typeof payload.detectedEntity === 'string' ? { entity: payload.detectedEntity } : {}),
          },
        ]);
        await speakResponse(reply, session);
      } catch (error) {
        if (session !== sessionRef.current) return;
        const message =
          error instanceof Error
            ? error.message
            : language === 'ta'
              ? 'கோரிக்கையைச் செயல்படுத்த முடியவில்லை.'
              : 'The request could not be processed.';
        setRequestError(message);
        setState('ERROR');
      }
    },
    [
      activeMode,
      clearSpeechError,
      complaints,
      language,
      history,
      openReportModal,
      router,
      speakResponse,
      speakText,
    ]
  );

  const {
    isListening,
    interimTranscript,
    error: recognitionError,
    supported,
    start: startListening,
    stop: stopListening,
    clearError,
  } = useSpeechRecognition(language, handleFinalTranscript);

  useEffect(() => {
    if (isOpen) {
      setActiveMode(mode);
      setState('IDLE');
      setTranscript('');
      setTypedMessage('');
      setHistory([]);
      setResponse('');
      setRequestError(null);
      clearError();
      clearSpeechErrorRef.current();
      return;
    }

    sessionRef.current += 1;
    stopListening();
    stopSpeakingRef.current();
    setState('IDLE');
    clearSpeechErrorRef.current();
  }, [clearError, isOpen, mode, stopListening]);

  useEffect(() => {
    if (recognitionError || speechError) setState('ERROR');
    else if (isSpeaking) setState('SPEAKING');
  }, [isSpeaking, recognitionError, speechError]);

  const close = () => {
    sessionRef.current += 1;
    stopListening();
    stopSpeaking();
    onClose();
  };

  const toggleListening = () => {
    if (isListening) {
      stopListening();
      setState('IDLE');
      return;
    }
    stopSpeaking();
    clearError();
    clearSpeechError();
    setRequestError(null);
    setState('LISTENING');
    startListening();
  };

  const readBriefing = async () => {
    const session = ++sessionRef.current;
    stopListening();
    setRequestError(null);
    setState('PROCESSING');
    const briefing = createDashboardBriefing(complaints, farmerProfile.primaryCrop || '', language);
    await speakResponse(briefing, session);
  };

  const stopAudio = () => {
    sessionRef.current += 1;
    stopSpeaking();
    setState('IDLE');
  };

  if (!isOpen || !portalTarget) return null;

  const stateLabel = {
    IDLE: language === 'ta' ? 'தயார்' : 'Ready',
    LISTENING: language === 'ta' ? 'கேட்கிறது' : 'Listening',
    PROCESSING: language === 'ta' ? 'செயல்படுத்துகிறது' : 'Processing',
    SPEAKING: language === 'ta' ? 'பேசுகிறது' : 'Speaking',
    ERROR: language === 'ta' ? 'சிக்கல்' : 'Needs attention',
  }[state];
  const errorMessage = recognitionError || speechError || requestError;

  return createPortal(
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-sm"
      role="presentation"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) close();
      }}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="voice-assistant-title"
        className="w-full max-w-lg max-h-[calc(100dvh-2rem)] overflow-y-auto rounded-3xl border border-emerald-100 bg-white shadow-2xl"
      >
        <header className="flex items-start justify-between gap-4 bg-gradient-to-br from-forest-900 to-emerald-800 px-6 py-5 text-white">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-lime-200">
              RuralFix · AgroBot
            </p>
            <h2 id="voice-assistant-title" className="mt-1 text-xl font-extrabold">
              {activeMode === 'navigation'
                ? language === 'ta'
                  ? 'குரல் வழிசெலுத்தல்'
                  : 'Voice navigation'
                : language === 'ta'
                  ? 'குரல் உதவியாளர்'
                  : 'Voice assistant'}
            </h2>
          </div>
          <button
            type="button"
            onClick={close}
            aria-label={language === 'ta' ? 'மூடு' : 'Close assistant'}
            className="rounded-full p-2 text-white/80 transition hover:bg-white/15 hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </header>

        <div className="space-y-5 p-6">
          <div className="flex flex-col items-center text-center">
            <div
              className={`relative flex h-24 w-24 items-center justify-center rounded-full transition-colors ${
                state === 'LISTENING'
                  ? 'bg-rose-100 text-rose-700'
                  : state === 'SPEAKING'
                    ? 'bg-emerald-100 text-emerald-800'
                    : state === 'PROCESSING'
                      ? 'bg-amber-100 text-amber-800'
                      : 'bg-emerald-50 text-emerald-800'
              }`}
            >
              {state === 'PROCESSING' ? (
                <LoaderCircle className="h-10 w-10 animate-spin" />
              ) : state === 'SPEAKING' ? (
                <AudioLines className="h-10 w-10" />
              ) : isListening ? (
                <Mic className="h-10 w-10 animate-pulse" />
              ) : (
                <MicOff className="h-10 w-10" />
              )}
              {state === 'LISTENING' ? (
                <span className="absolute inset-0 animate-ping rounded-full border-2 border-rose-300 opacity-50" />
              ) : null}
            </div>
            <p className="mt-3 text-sm font-bold text-slate-800">{stateLabel}</p>
            <p className="mt-1 max-w-sm text-xs leading-relaxed text-slate-500">
              {activeMode === 'navigation'
                ? language === 'ta'
                  ? 'ஏற்கனவே உள்ள RuralFix பக்கத்தைத் திறக்க ஒரு கட்டளையைச் சொல்லுங்கள்.'
                  : 'Say a command to open an existing RuralFix page.'
                : language === 'ta'
                  ? 'உங்கள் விவசாயம் அல்லது கிராம சேவை கேள்வியை கேளுங்கள்.'
                  : 'Ask a question about farming or village services.'}
            </p>
          </div>

          <div className="min-h-24 space-y-3 rounded-2xl border border-slate-100 bg-slate-50 p-4">
            {transcript || interimTranscript ? (
              <p className="text-sm text-slate-700">
                <span className="mr-2 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  {language === 'ta' ? 'நீங்கள்' : 'You'}
                </span>
                {transcript}
                {interimTranscript ? <span className="text-slate-400"> {interimTranscript}</span> : null}
              </p>
            ) : (
              <p className="text-sm text-slate-400">
                {language === 'ta' ? 'உங்கள் பேச்சு இங்கே தோன்றும்…' : 'Your speech will appear here…'}
              </p>
            )}
            {response ? (
              <p className="border-t border-slate-200 pt-3 text-sm font-medium leading-relaxed text-emerald-900">
                <span className="mr-2 text-[10px] font-bold uppercase tracking-wider text-emerald-600">
                  AgroBot
                </span>
                {response}
              </p>
            ) : null}
          </div>

          {errorMessage ? (
            <p role="alert" className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-800">
              {errorMessage}
            </p>
          ) : null}

          <div className="flex flex-wrap items-center justify-center gap-2">
            <button
              type="button"
              onClick={toggleListening}
              disabled={state === 'PROCESSING'}
              className={`inline-flex items-center gap-2 rounded-xl px-5 py-3 text-sm font-bold text-white transition ${
                isListening ? 'bg-rose-700 hover:bg-rose-800' : 'bg-forest-800 hover:bg-forest-700'
              } disabled:cursor-not-allowed disabled:opacity-50`}
            >
              {isListening ? <MicOff className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
              {isListening
                ? language === 'ta'
                  ? 'நிறுத்து'
                  : 'Stop listening'
                : language === 'ta'
                  ? 'பேசத் தொடங்கு'
                  : 'Start listening'}
            </button>

            {isSpeaking ? (
              <>
                <button
                  type="button"
                  onClick={isPaused ? resumeSpeaking : pauseSpeaking}
                  className="inline-flex items-center gap-2 rounded-xl border border-slate-200 px-4 py-3 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
                >
                  {isPaused ? <Play className="h-4 w-4" /> : <Pause className="h-4 w-4" />}
                  {isPaused
                    ? language === 'ta'
                      ? 'தொடர்'
                      : 'Resume'
                    : language === 'ta'
                      ? 'இடைநிறுத்து'
                      : 'Pause'}
                </button>
                <button
                  type="button"
                  onClick={stopAudio}
                  className="inline-flex items-center gap-2 rounded-xl border border-slate-200 px-4 py-3 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
                >
                  <VolumeX className="h-4 w-4" />
                  {language === 'ta' ? 'குரலை நிறுத்து' : 'Stop speaking'}
                </button>
              </>
            ) : null}

            {activeMode === 'assistant' ? (
              <button
                type="button"
                onClick={readBriefing}
                className="inline-flex items-center gap-2 rounded-xl border border-emerald-200 px-4 py-3 text-sm font-semibold text-emerald-900 transition hover:bg-emerald-50"
              >
                <Volume2 className="h-4 w-4" />
                {language === 'ta' ? 'பலகைச் சுருக்கம்' : 'Read dashboard briefing'}
              </button>
            ) : null}
          </div>

          <form
            onSubmit={(event) => {
              event.preventDefault();
              const message = typedMessage.trim();
              if (!message) return;
              setTypedMessage('');
              void handleFinalTranscript(message);
            }}
            className="flex gap-2"
          >
            <input
              type="text"
              value={typedMessage}
              onChange={(event) => setTypedMessage(event.target.value)}
              maxLength={2000}
              placeholder={
                activeMode === 'navigation'
                  ? language === 'ta'
                    ? 'கட்டளையைத் தட்டச்சு செய்யவும்'
                    : 'Or type a navigation command'
                  : language === 'ta'
                    ? 'அல்லது உங்கள் கேள்வியைத் தட்டச்சு செய்யவும்'
                    : 'Or type your question'
              }
              aria-label={language === 'ta' ? 'உங்கள் கோரிக்கை' : 'Your request'}
              className="min-w-0 flex-1 rounded-xl border border-slate-200 px-3 py-2.5 text-sm outline-none transition focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100"
            />
            <button
              type="submit"
              disabled={!typedMessage.trim() || state === 'PROCESSING'}
              className="rounded-xl bg-emerald-800 px-4 py-2.5 text-sm font-bold text-white transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-40"
            >
              {activeMode === 'navigation'
                ? language === 'ta'
                  ? 'செல்'
                  : 'Go'
                : language === 'ta'
                  ? 'கேள்'
                  : 'Ask'}
            </button>
          </form>

          {!supported ? (
            <p className="text-center text-xs text-amber-800">
              {language === 'ta'
                ? 'இந்த உலாவியில் குரல் உள்ளீடு ஆதரிக்கப்படவில்லை; பேச்சு அங்கீகாரத்திற்கு ஆதரவுள்ள உலாவியை முயற்சிக்கவும்.'
                : 'Speech recognition is not supported in this browser. You can still hear dashboard briefings.'}
            </p>
          ) : null}
          <p className="text-center text-[11px] leading-relaxed text-slate-400">
            {selectedVoiceLabel
              ? `${language === 'ta' ? 'தேர்ந்தெடுக்கப்பட்ட குரல்' : 'Selected voice'}: ${selectedVoiceLabel}`
              : language === 'ta'
                ? 'உங்கள் சாதனத்தில் கிடைக்கும் குரலைப் பயன்படுத்துகிறது; குரல் தரம் உலாவி மற்றும் சாதனத்தைப் பொறுத்தது.'
                : 'Uses an available device voice. Voice quality depends on your browser and operating system.'}
          </p>
        </div>
      </section>
    </div>,
    portalTarget
  );
}
