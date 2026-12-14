'use client';

import React, { useState, useRef, useEffect } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useApp } from '../context/AppContext';
import { processChatMessage, ChatHistoryItem, ChatActionLink } from '../services/chatEngine';
import { useSpeechRecognition } from '../hooks/useSpeechRecognition';
import {
  Bot,
  X,
  Send,
  Volume2,
  VolumeX,
  Mic,
  MicOff,
  Trash2,
  ArrowRight,
  Sparkles,
  Minimize2,
} from 'lucide-react';

interface FloatingMessage {
  id: string;
  sender: 'user' | 'bot';
  text: string;
  timestamp: string;
  actionLink?: ChatActionLink;
}

const SUGGESTED_CHIPS = [
  {
    en: 'Crop disease help',
    ta: 'பயிர் நோய் உதவி',
    queryEn: 'How can I identify crop disease using AI Leaf Disease Doctor?',
    queryTa: 'இலை மருத்துவர் மூலம் பயிர் நோயை எவ்வாறு கண்டறிவது?',
  },
  {
    en: 'Today Paddy price',
    ta: 'இன்றைய நெல் விலை',
    queryEn: 'What is today paddy market price?',
    queryTa: 'இன்றைய நெல் மண்டி விலை நிலவரம் என்ன?',
  },
  {
    en: 'Track complaint',
    ta: 'புகார் நிலை',
    queryEn: 'How do I track my complaint RF-2026-101?',
    queryTa: 'புகார் எண் RF-2026-101 நிலை என்ன?',
  },
  {
    en: 'Govt subsidies',
    ta: 'அரசு மானியம்',
    queryEn: 'What government subsidies and schemes are available for farmers?',
    queryTa: 'விவசாயிகளுக்கு என்னென்ன அரசு மானிய திட்டங்கள் உள்ளன?',
  },
];

export const FloatingAgroBot: React.FC = () => {
  const pathname = usePathname();
  const { language, speakText, stopSpeaking, isSpeaking, complaints } = useApp();

  const [isOpen, setIsOpen] = useState(false);
  const [input, setInput] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const [history, setHistory] = useState<ChatHistoryItem[]>([]);
  const [messages, setMessages] = useState<FloatingMessage[]>([
    {
      id: 'welcome-bot',
      sender: 'bot',
      text:
        language === 'ta'
          ? 'வணக்கம்! நான் AgroBot. பயிர் நோய், மண்டி விலை, அரசு மானியம் அல்லது கிராம புகார்கள் குறித்து கேளுங்கள்.'
          : 'Hello! I am AgroBot. Ask me about crop diseases, mandi prices, govt subsidies, or village complaints.',
      timestamp: 'Now',
    },
  ]);

  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (isOpen) {
      bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, isTyping, isOpen]);

  const sendMessage = (rawText: string) => {
    const trimmed = rawText.trim();
    if (!trimmed) return;

    setInput('');
    const userMsg: FloatingMessage = {
      id: `u-${Date.now()}`,
      sender: 'user',
      text: trimmed,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };

    const nextHistory: ChatHistoryItem[] = [...history, { sender: 'user', text: trimmed }];
    setMessages((prev) => [...prev, userMsg]);
    setIsTyping(true);

    setTimeout(() => {
      const response = processChatMessage({
        query: trimmed,
        history: nextHistory,
        language,
        complaints,
      });

      const botMsg: FloatingMessage = {
        id: `b-${Date.now() + 1}`,
        sender: 'bot',
        text: response.text,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        actionLink: response.actionLink,
      };

      setHistory([
        ...nextHistory,
        {
          sender: 'bot',
          text: response.text,
          intent: response.detectedIntent,
          entity: response.detectedEntity,
        },
      ]);
      setMessages((prev) => [...prev, botMsg]);
      setIsTyping(false);
    }, 450);
  };

  const {
    isListening,
    interimTranscript,
    error: recognitionError,
    start: startListening,
    stop: stopListening,
    clearError,
  } = useSpeechRecognition(language, sendMessage);

  useEffect(() => {
    if (!isOpen || pathname === '/ai-assistant') stopListening();
  }, [isOpen, pathname, stopListening]);

  const handleVoiceInput = () => {
    if (isListening) {
      stopListening();
      return;
    }
    stopSpeaking();
    clearError();
    startListening();
  };

  const handleClear = () => {
    setHistory([]);
    setMessages([
      {
        id: `reset-${Date.now()}`,
        sender: 'bot',
        text:
          language === 'ta'
            ? 'உரையாடல் புதுப்பிக்கப்பட்டது. புதிய கேள்வியை கேளுங்கள்!'
            : 'Conversation cleared. How can I help you?',
        timestamp: 'Now',
      },
    ]);
  };

  if (pathname === '/ai-assistant') return null;

  return (
    <div className="fixed bottom-5 right-5 z-50 print-hide">
      {/* Chat Window */}
      {isOpen && (
        <div className="mb-3 w-[360px] max-w-[calc(100vw-2rem)] h-[520px] max-h-[calc(100vh-7rem)] bg-white rounded-3xl border border-sage-200 shadow-elevated flex flex-col overflow-hidden animate-fade-up">
          {/* Header */}
          <div className="bg-forest-800 text-white px-4 py-3.5 flex items-center justify-between flex-shrink-0">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-emerald-600/30 border border-limeaccent-400/40 flex items-center justify-center text-limeaccent-400">
                <Bot className="w-5 h-5" />
              </div>
              <div>
                <div className="flex items-center gap-1.5">
                  <h3 className="text-sm font-bold tracking-tight">AgroBot AI</h3>
                  <span className="w-2 h-2 rounded-full bg-limeaccent-400 animate-pulse" />
                </div>
                <p className="text-[11px] text-sage-200">
                  {language === 'ta' ? 'தமிழ் & English குரல் உதவியாளர்' : 'Bilingual Civic & Farm Copilot'}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={handleClear}
                title={language === 'ta' ? 'உரையாடலை அழி' : 'Clear chat'}
                className="p-1.5 rounded-lg text-white/75 hover:text-white hover:bg-white/10 transition-colors"
              >
                <Trash2 className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                title="Minimize"
                className="p-1.5 rounded-lg text-white/75 hover:text-white hover:bg-white/10 transition-colors"
              >
                <Minimize2 className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Quick Suggestion Chips */}
          <div className="px-3 py-2 bg-sage-50 border-b border-sage-100 flex items-center gap-1.5 overflow-x-auto flex-shrink-0">
            {SUGGESTED_CHIPS.map((chip, i) => (
              <button
                type="button"
                key={i}
                onClick={() => sendMessage(language === 'ta' ? chip.queryTa : chip.queryEn)}
                className="px-2.5 py-1 rounded-full bg-white border border-sage-200 hover:border-emerald-600 hover:text-forest-800 text-[11px] font-semibold text-sage-700 whitespace-nowrap transition-colors"
              >
                {language === 'ta' ? chip.ta : chip.en}
              </button>
            ))}
          </div>

          {/* Messages */}
          <div className="flex-1 overflow-y-auto p-3.5 space-y-3 bg-sage-50/40">
            {messages.map((msg) => {
              const isBot = msg.sender === 'bot';
              return (
                <div
                  key={msg.id}
                  className={`flex flex-col ${isBot ? 'items-start' : 'items-end'}`}
                >
                  <div
                    className={`max-w-[85%] rounded-2xl px-3.5 py-2.5 text-xs leading-relaxed shadow-xs space-y-2 ${
                      isBot
                        ? 'bg-white border border-sage-200 text-sage-900 rounded-tl-sm'
                        : 'bg-forest-800 text-white rounded-tr-sm'
                    }`}
                  >
                    <p className="whitespace-pre-line">{msg.text}</p>

                    {msg.actionLink && (
                      <Link
                        href={msg.actionLink.url}
                        onClick={() => setIsOpen(false)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-limeaccent-400/30 hover:bg-limeaccent-400/50 text-forest-800 font-bold text-[11px] transition-colors"
                      >
                        <span>
                          {language === 'ta' ? msg.actionLink.labelTa : msg.actionLink.labelEn}
                        </span>
                        <ArrowRight className="w-3 h-3" />
                      </Link>
                    )}

                    <div className="flex items-center justify-between gap-3 pt-0.5 text-[10px] opacity-70">
                      <span>{msg.timestamp}</span>
                      {isBot && (
                        <button
                          type="button"
                          onClick={() =>
                            isSpeaking ? stopSpeaking() : speakText(msg.text, language)
                          }
                          className="inline-flex items-center gap-1 font-semibold hover:opacity-100 text-emerald-700"
                        >
                          {isSpeaking ? (
                            <VolumeX className="w-3 h-3" />
                          ) : (
                            <Volume2 className="w-3 h-3" />
                          )}
                          <span>{language === 'ta' ? 'கேள்' : 'Listen'}</span>
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}

            {isTyping && (
              <div className="flex items-center gap-1.5 px-3 py-2 bg-white border border-sage-200 rounded-2xl w-fit shadow-xs">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-600 animate-bounce" />
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-600 animate-bounce [animation-delay:0.15s]" />
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-600 animate-bounce [animation-delay:0.3s]" />
              </div>
            )}
            <div ref={bottomRef} />
          </div>

          {recognitionError || interimTranscript ? (
            <p
              role="status"
              className={`px-4 py-2 text-[11px] ${
                recognitionError ? 'text-rose-700 bg-rose-50' : 'text-emerald-800 bg-emerald-50'
              }`}
            >
              {recognitionError || interimTranscript}
            </p>
          ) : null}

          {/* Input Bar */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              sendMessage(input);
            }}
            className="p-2.5 bg-white border-t border-sage-200 flex items-center gap-1.5 flex-shrink-0"
          >
            <button
              type="button"
              onClick={handleVoiceInput}
              title={language === 'ta' ? 'குரல் உள்ளீடு' : 'Voice input'}
              className={`p-2 rounded-xl border transition-colors ${
                isListening
                  ? 'bg-rose-50 border-rose-300 text-rose-600 animate-pulse'
                  : 'bg-sage-50 border-sage-200 text-sage-600 hover:text-forest-800'
              }`}
            >
              {isListening ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
            </button>

            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={
                language === 'ta' ? 'உங்கள் கேள்வியை தட்டச்சு செய்க...' : 'Ask AgroBot anything...'
              }
              className="flex-1 text-xs px-3 py-2 rounded-xl bg-sage-50 border border-sage-200 focus:outline-none focus:ring-2 focus:ring-emerald-600/30 text-sage-900"
            />

            <button
              type="submit"
              disabled={!input.trim()}
              aria-label="Send message"
              className="p-2 rounded-xl bg-forest-800 hover:bg-forest-700 disabled:opacity-40 text-white transition-colors"
            >
              <Send className="w-4 h-4" />
            </button>
          </form>
        </div>
      )}

      {/* Floating Toggle Button */}
      <button
        type="button"
        onClick={() => setIsOpen((v) => !v)}
        aria-label="Toggle AgroBot AI Assistant"
        className="group ml-auto flex items-center gap-2.5 bg-forest-800 hover:bg-forest-700 text-white pl-3.5 pr-4 py-3 rounded-full shadow-elevated border border-forest-600 transition-all hover:scale-[1.03] active:scale-95"
      >
        <div className="w-8 h-8 rounded-full bg-limeaccent-400 text-forest-900 flex items-center justify-center shadow-xs">
          {isOpen ? <X className="w-4 h-4" /> : <Sparkles className="w-4 h-4" />}
        </div>
        <div className="text-left pr-0.5">
          <span className="block text-xs font-bold leading-tight">
            {isOpen ? (language === 'ta' ? 'மூடு' : 'Close') : 'AgroBot AI'}
          </span>
          {!isOpen && (
            <span className="block text-[10px] text-limeaccent-300 font-medium leading-tight">
              {language === 'ta' ? 'தமிழ் / EN உதவி' : 'Ask Civic & Farm AI'}
            </span>
          )}
        </div>
      </button>
    </div>
  );
};
