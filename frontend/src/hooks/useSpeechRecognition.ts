'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import type { Language } from '../types';
import { isSpeechRecognitionSupported, startSpeechRecognition } from '../services/voiceService';

function getRecognitionErrorMessage(error: string, language: Language): string {
  if (language === 'ta') {
    if (error === 'not-allowed' || error === 'service-not-allowed') {
      return 'மைக்ரோஃபோன் அனுமதி மறுக்கப்பட்டது. உலாவி அமைப்புகளில் அனுமதியை வழங்கவும்.';
    }
    if (error === 'audio-capture') return 'மைக்ரோஃபோனை அணுக முடியவில்லை.';
    if (error === 'no-speech') return 'குரல் கேட்கவில்லை. மீண்டும் முயற்சிக்கவும்.';
    if (error === 'network') return 'குரல் அங்கீகாரத்திற்கு இணைய இணைப்பு தேவை.';
    return 'குரல் அங்கீகாரத்தில் பிழை ஏற்பட்டது. மீண்டும் முயற்சிக்கவும்.';
  }
  if (error === 'not-allowed' || error === 'service-not-allowed') {
    return 'Microphone permission was denied. Allow microphone access in browser settings.';
  }
  if (error === 'audio-capture') return 'No microphone could be accessed.';
  if (error === 'no-speech') return 'No speech was detected. Please try again.';
  if (error === 'network') return 'Speech recognition requires a network connection.';
  return 'Speech recognition failed. Please try again.';
}

export function useSpeechRecognition(
  language: Language,
  onFinalTranscript: (transcript: string) => void
) {
  const [isListening, setIsListening] = useState(false);
  const [interimTranscript, setInterimTranscript] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [supported, setSupported] = useState(false);
  const stopRef = useRef<(() => void) | null>(null);
  const callbackRef = useRef(onFinalTranscript);
  const mountedRef = useRef(true);

  callbackRef.current = onFinalTranscript;

  useEffect(() => {
    mountedRef.current = true;
    setSupported(isSpeechRecognitionSupported());
    return () => {
      mountedRef.current = false;
      stopRef.current?.();
      stopRef.current = null;
    };
  }, []);

  const stop = useCallback(() => {
    stopRef.current?.();
    stopRef.current = null;
    setIsListening(false);
    setInterimTranscript('');
  }, []);

  const start = useCallback(() => {
    if (!isSpeechRecognitionSupported()) {
      setSupported(false);
      setError(
        language === 'ta'
          ? 'இந்த உலாவியில் குரல் அங்கீகாரம் ஆதரிக்கப்படவில்லை. உரையை தட்டச்சு செய்யவும்.'
          : 'Speech recognition is not supported in this browser. You can type your request instead.'
      );
      return false;
    }

    stopRef.current?.();
    setError(null);
    setInterimTranscript('');

    try {
      const stopRecognition = startSpeechRecognition(language, {
        onStart: () => {
          if (mountedRef.current) setIsListening(true);
        },
        onTranscript: ({ finalTranscript, interimTranscript: interim }) => {
          if (!mountedRef.current) return;
          setInterimTranscript(interim);
          if (finalTranscript) {
            setInterimTranscript('');
            callbackRef.current(finalTranscript);
          }
        },
        onError: (recognitionError) => {
          if (mountedRef.current) {
            setError(getRecognitionErrorMessage(recognitionError, language));
          }
        },
        onEnd: () => {
          if (mountedRef.current) {
            setIsListening(false);
            setInterimTranscript('');
          }
          stopRef.current = null;
        },
      });

      if (!stopRecognition) {
        setSupported(false);
        setError(
          language === 'ta'
            ? 'இந்த உலாவியில் குரல் அங்கீகாரம் ஆதரிக்கப்படவில்லை.'
            : 'Speech recognition is not supported in this browser.'
        );
        return false;
      }
      stopRef.current = stopRecognition;
      setIsListening(true);
      return true;
    } catch {
      setIsListening(false);
      setError(getRecognitionErrorMessage('unknown', language));
      return false;
    }
  }, [language]);

  const clearError = useCallback(() => setError(null), []);

  return { isListening, interimTranscript, error, supported, start, stop, clearError };
}
