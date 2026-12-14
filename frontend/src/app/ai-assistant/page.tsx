'use client';

import React, { useState, useRef, useEffect } from 'react';
import Link from 'next/link';
import { useApp } from '../../context/AppContext';
import { processChatMessage, ChatHistoryItem, ChatActionLink } from '../../services/chatEngine';
import { useSpeechRecognition } from '../../hooks/useSpeechRecognition';
import {
  Bot,
  Send,
  Volume2,
  VolumeX,
  RotateCcw,
  ArrowRight,
  Mic,
  MicOff,
  User,
  Sparkles,
} from 'lucide-react';

interface ChatMessage {
  id: string;
  sender: 'user' | 'bot';
  text: string;
  timestamp: string;
  actionLink?: ChatActionLink;
}

const PRESET_PROMPTS = [
  {
    labelEn: 'How to detect Crop Disease?',
    labelTa: 'பயிர் நோயை எவ்வாறு கண்டறிவது?',
    queryEn: 'How can I identify crop disease using AI Leaf Disease Doctor?',
    queryTa: 'இலை மருத்துவர் மூலம் பயிர் நோயை எவ்வாறு கண்டறிவது?',
  },
  {
    labelEn: 'How to register a Complaint?',
    labelTa: 'புகார் பதிவு செய்வது எப்படி?',
    queryEn: 'How do I register a street light or road problem complaint?',
    queryTa: 'தெரு விளக்கு அல்லது சாலை பழுது புகார் பதிவு செய்வது எப்படி?',
  },
  {
    labelEn: "Today's Paddy market price?",
    labelTa: 'இன்றைய நெல் மண்டி விலை?',
    queryEn: "What is today's paddy market price in Thanjavur Mandi?",
    queryTa: 'இன்றைய நெல் மண்டி விலை நிலவரம் என்ன?',
  },
  {
    labelEn: 'Track complaint RF-2026-101',
    labelTa: 'புகார் எண் RF-2026-101 நிலை',
    queryEn: 'How do I track my complaint status using Complaint ID RF-2026-101?',
    queryTa: 'புகார் எண் RF-2026-101 நிலை என்ன?',
  },
  {
    labelEn: 'Government Schemes for Farmers',
    labelTa: 'அரசு மானிய திட்டங்கள்',
    queryEn: 'What government subsidies and schemes are available for farmers?',
    queryTa: 'விவசாயிகளுக்கு என்னென்ன அரசு மானிய திட்டங்கள் உள்ளன?',
  },
];

export default function AiAssistantPage() {
  const { language, speakText, stopSpeaking, isSpeaking, complaints } = useApp();

  const [inputMessage, setInputMessage] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const [historyItems, setHistoryItems] = useState<ChatHistoryItem[]>([]);
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'msg-01',
      sender: 'bot',
      text:
        language === 'ta'
          ? 'வணக்கம்! நான் AgroBot — RuralFix & Agro MedKnow AI உதவியாளர்.\n\nபயிர் நோய், உரம், மண்டி சந்தை விலை, அரசு மானியம் அல்லது கிராம உள்கட்டமைப்பு புகார்கள் குறித்து தமிழ் அல்லது ஆங்கிலத்தில் கேளுங்கள்!'
          : 'Hello! I am AgroBot, your AI Agriculture & RuralFix Grievance Assistant.\n\nAsk me anything about crop diseases, organic remedies, mandi prices, government subsidies, or village civic complaints!',
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    },
  ]);

  const chatBottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    chatBottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isTyping]);

  const handleSendMessage = (textToSend: string) => {
    if (!textToSend.trim()) return;

    const userText = textToSend.trim();
    setInputMessage('');

    const newMsg: ChatMessage = {
      id: `msg-${Date.now()}`,
      sender: 'user',
      text: userText,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };

    const updatedHistory: ChatHistoryItem[] = [...historyItems, { sender: 'user', text: userText }];
    setMessages((prev) => [...prev, newMsg]);
    setIsTyping(true);

    setTimeout(() => {
      const response = processChatMessage({
        query: userText,
        history: updatedHistory,
        language,
        complaints,
      });

      const botMsg: ChatMessage = {
        id: `msg-${Date.now() + 1}`,
        sender: 'bot',
        text: response.text,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        actionLink: response.actionLink,
      };

      setHistoryItems([
        ...updatedHistory,
        {
          sender: 'bot',
          text: response.text,
          intent: response.detectedIntent,
          entity: response.detectedEntity,
        },
      ]);

      setMessages((prev) => [...prev, botMsg]);
      setIsTyping(false);
    }, 550);
  };

  const {
    isListening,
    interimTranscript,
    error: recognitionError,
    start: startListening,
    stop: stopListening,
    clearError,
  } = useSpeechRecognition(language, handleSendMessage);

  const handleVoiceInput = () => {
    if (isListening) {
      stopListening();
      return;
    }
    stopSpeaking();
    clearError();
    startListening();
  };

  const handleResetChat = () => {
    setHistoryItems([]);
    setMessages([
      {
        id: `msg-${Date.now()}`,
        sender: 'bot',
        text:
          language === 'ta'
            ? 'வணக்கம்! உரையாடல் புதுப்பிக்கப்பட்டது. உங்கள் கேள்வியை கேளுங்கள்!'
            : 'Chat cleared. How can I assist you today?',
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      },
    ]);
  };

  return (
    <div className="space-y-6 max-w-5xl mx-auto pb-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-sage-200 pb-4">
        <div>
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-sage-100 border border-sage-200 text-forest-800 text-xs font-bold mb-1.5">
            <Bot className="w-3.5 h-3.5 text-emerald-600" />
            <span>AgroBot – Bilingual Voice & Text AI</span>
          </span>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-sage-900 tracking-tight">
            {language === 'ta'
              ? 'AI விவசாய உதவியாளர் & உழவன் தோழன்'
              : 'AgroBot Voice & Civic AI Assistant'}
          </h1>
          <p className="text-xs sm:text-sm text-sage-500 mt-0.5">
            {language === 'ta'
              ? 'பயிர் நோய்கள், மண்டி விலை, அரசு திட்டங்கள் மற்றும் கிராம புகார்கள் குறித்து கேளுங்கள்.'
              : 'Ask questions in Tamil or English using text or microphone voice input.'}
          </p>
        </div>

        <button
          type="button"
          onClick={handleResetChat}
          className="flex items-center gap-1.5 text-xs font-bold text-forest-800 bg-sage-100 hover:bg-sage-200 px-4 py-2 rounded-xl border border-sage-200 self-start sm:self-center transition-colors"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span>{language === 'ta' ? 'உரையாடலை அழி' : 'Clear Chat'}</span>
        </button>
      </div>

      {/* Suggested Question Chips */}
      <div className="space-y-2">
        <span className="text-[11px] font-bold uppercase tracking-wider text-sage-400 flex items-center gap-1.5">
          <Sparkles className="w-3.5 h-3.5 text-emerald-600" />
          <span>{language === 'ta' ? 'விரைவு கேள்விகள்:' : 'Suggested Questions'}</span>
        </span>
        <div className="flex flex-wrap gap-2">
          {PRESET_PROMPTS.map((p, idx) => (
            <button
              type="button"
              key={idx}
              onClick={() => handleSendMessage(language === 'ta' ? p.queryTa : p.queryEn)}
              className="px-3.5 py-2 rounded-xl bg-white border border-sage-200 hover:border-emerald-600 hover:bg-sage-50 text-xs font-semibold text-sage-800 hover:text-forest-800 shadow-xs transition-all"
            >
              {language === 'ta' ? p.labelTa : p.labelEn}
            </button>
          ))}
        </div>
      </div>

      {/* Chat Container */}
      <div className="rf-card flex flex-col h-[540px] overflow-hidden">
        <div className="flex-1 p-4 sm:p-6 overflow-y-auto space-y-4 bg-sage-50/40">
          {messages.map((msg) => {
            const isBot = msg.sender === 'bot';
            return (
              <div
                key={msg.id}
                className={`flex items-start gap-2.5 ${isBot ? 'justify-start' : 'justify-end'}`}
              >
                {isBot && (
                  <div className="w-8 h-8 rounded-xl bg-forest-800 text-limeaccent-400 flex items-center justify-center flex-shrink-0 shadow-xs">
                    <Bot className="w-4 h-4" />
                  </div>
                )}

                <div
                  className={`max-w-[85%] sm:max-w-xl rounded-2xl p-4 text-xs sm:text-sm space-y-2.5 shadow-xs ${
                    isBot
                      ? 'bg-white border border-sage-200 text-sage-900 rounded-tl-sm'
                      : 'bg-forest-800 text-white rounded-tr-sm'
                  }`}
                >
                  <p className="whitespace-pre-line leading-relaxed">{msg.text}</p>

                  {msg.actionLink && (
                    <Link
                      href={msg.actionLink.url}
                      className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-limeaccent-400 hover:bg-limeaccent-300 text-forest-900 font-bold text-xs transition-colors"
                    >
                      <span>{language === 'ta' ? msg.actionLink.labelTa : msg.actionLink.labelEn}</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </Link>
                  )}

                  <div className="flex items-center justify-between pt-1 text-[10px] opacity-75">
                    <span>{msg.timestamp}</span>
                    {isBot && (
                      <button
                        type="button"
                        onClick={() =>
                          isSpeaking ? stopSpeaking() : speakText(msg.text, language)
                        }
                        className="inline-flex items-center gap-1 font-bold text-emerald-700 hover:underline ml-3"
                      >
                        {isSpeaking ? (
                          <VolumeX className="w-3 h-3" />
                        ) : (
                          <Volume2 className="w-3 h-3" />
                        )}
                        <span>{language === 'ta' ? 'குரலில் கேள்' : 'Listen'}</span>
                      </button>
                    )}
                  </div>
                </div>

                {!isBot && (
                  <div className="w-8 h-8 rounded-xl bg-sage-200 text-forest-800 flex items-center justify-center flex-shrink-0">
                    <User className="w-4 h-4" />
                  </div>
                )}
              </div>
            );
          })}

          {isTyping && (
            <div className="flex items-center gap-2 text-sage-500 text-xs p-2">
              <div className="flex items-center gap-1 px-3 py-2 bg-white border border-sage-200 rounded-xl">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-600 animate-bounce" />
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-600 animate-bounce [animation-delay:0.15s]" />
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-600 animate-bounce [animation-delay:0.3s]" />
              </div>
              <span>AgroBot is thinking...</span>
            </div>
          )}

          <div ref={chatBottomRef} />
        </div>

        {recognitionError || interimTranscript ? (
          <p
            role="status"
            className={`px-4 py-2 text-xs ${
              recognitionError ? 'text-rose-700 bg-rose-50' : 'text-emerald-800 bg-emerald-50'
            }`}
          >
            {recognitionError || interimTranscript}
          </p>
        ) : null}

        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleSendMessage(inputMessage);
          }}
          className="p-3 sm:p-4 bg-white border-t border-sage-200 flex items-center gap-2"
        >
          <button
            type="button"
            onClick={handleVoiceInput}
            title={language === 'ta' ? 'குரல் உள்ளீடு' : 'Voice Input'}
            className={`p-3 rounded-xl border transition-colors ${
              isListening
                ? 'bg-rose-50 border-rose-300 text-rose-600 animate-pulse'
                : 'bg-sage-50 border-sage-200 text-sage-600 hover:text-forest-800'
            }`}
          >
            {isListening ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
          </button>

          <input
            type="text"
            placeholder={
              language === 'ta'
                ? 'விவசாயம் அல்லது கிராம குறை பற்றி கேளுங்கள்...'
                : 'Ask AgroBot about crops, diseases, mandi rates, or complaints...'
            }
            value={inputMessage}
            onChange={(e) => setInputMessage(e.target.value)}
            className="flex-1 px-4 py-3 rounded-xl border border-sage-200 bg-sage-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-600/30 text-xs sm:text-sm text-sage-900"
          />

          <button
            type="submit"
            disabled={!inputMessage.trim()}
            className="bg-forest-800 hover:bg-forest-700 disabled:opacity-40 text-white font-bold px-5 sm:px-6 py-3 rounded-xl text-xs sm:text-sm flex items-center gap-1.5 transition-colors"
          >
            <Send className="w-4 h-4 text-limeaccent-400" />
            <span className="hidden sm:inline">{language === 'ta' ? 'அனுப்பு' : 'Send'}</span>
          </button>
        </form>
      </div>
    </div>
  );
}
