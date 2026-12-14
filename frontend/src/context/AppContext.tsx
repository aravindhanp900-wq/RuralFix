'use client';

import React, { createContext, useContext, useState, useEffect } from 'react';
import {
  UserRole,
  Language,
  Complaint,
  WorkerProfile,
  FarmerProfile,
  MandiPrice,
  GovtScheme,
  WeatherData,
  ComplaintStatus,
} from '../types';
import {
  INITIAL_COMPLAINTS,
  WORKERS_LIST,
  INITIAL_FARMER_PROFILE,
  MANDI_PRICES,
  GOVT_SCHEMES,
  CURRENT_WEATHER,
} from '../utils/mockData';
import { translations } from '../utils/translations';
import { useAuth } from './AuthContext';
import { cleanTextForSpeech, getAvailableSpeechVoices, selectBestVoice, splitSpeechText } from '../services/voiceService';

interface AppContextType {
  role: UserRole;
  language: Language;
  setLanguage: (lang: Language) => void;
  t: (key: keyof typeof translations.en) => string;
  complaints: Complaint[];
  workers: WorkerProfile[];
  farmerProfile: FarmerProfile;
  weather: WeatherData;
  mandiPrices: MandiPrice[];
  govSchemes: GovtScheme[];
  addComplaint: (complaint: Omit<Complaint, 'id' | 'createdAt' | 'updatedAt'>) => Complaint;
  assignWorkerToComplaint: (complaintId: string, workerId: string) => void;
  updateComplaintByWorker: (
    complaintId: string,
    status: ComplaintStatus,
    notes?: string,
    photoAfter?: string,
    materials?: string[]
  ) => void;
  verifyComplaintByAuthority: (complaintId: string, rating?: number, feedback?: string) => void;
  updateFarmerProfile: (profile: Partial<FarmerProfile>) => void;
  speakText: (text: string, forceLanguage?: Language | 'both', fallbackEnglishText?: string) => Promise<boolean>;
  speakBilingual: (tamilText: string, englishText: string) => void;
  isSpeaking: boolean;
  isPaused: boolean;
  speechError: string | null;
  selectedVoiceLabel: string | null;
  speakingLang: 'ta' | 'en' | 'both' | null;
  stopSpeaking: () => void;
  pauseSpeaking: () => void;
  resumeSpeaking: () => void;
  clearSpeechError: () => void;
  activeNotification: string | null;
  dismissNotification: () => void;
  isReportModalOpen: boolean;
  setIsReportModalOpen: (open: boolean) => void;
  openReportModal: () => void;
  closeReportModal: () => void;
}

const AppContext = createContext<AppContextType | undefined>(undefined);

const LOCAL_STORAGE_KEY_COMPLAINTS = 'ruralfix_complaints_v1';
const LOCAL_STORAGE_KEY_FARMER = 'agromed_farmer_v1';
const LOCAL_STORAGE_KEY_LANG = 'ruralfix_lang_v1';

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { role: authenticatedRole, lastSecurityAlert, clearSecurityAlert } = useAuth();
  const [language, setLanguageState] = useState<Language>('en');
  const [complaints, setComplaints] = useState<Complaint[]>(INITIAL_COMPLAINTS);
  const [workers, setWorkers] = useState<WorkerProfile[]>(WORKERS_LIST);
  const [farmerProfile, setFarmerProfileState] = useState<FarmerProfile>(INITIAL_FARMER_PROFILE);
  const [weather] = useState<WeatherData>(CURRENT_WEATHER);
  const [mandiPrices] = useState<MandiPrice[]>(MANDI_PRICES);
  const [govSchemes] = useState<GovtScheme[]>(GOVT_SCHEMES);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [speechError, setSpeechError] = useState<string | null>(null);
  const [selectedVoiceLabel, setSelectedVoiceLabel] = useState<string | null>(null);
  const [speakingLang, setSpeakingLang] = useState<'ta' | 'en' | 'both' | null>(null);
  const [activeNotification, setActiveNotification] = useState<string | null>(null);
  const [isReportModalOpen, setIsReportModalOpen] = useState(false);
  const speechSessionRef = React.useRef(0);

  const openReportModal = () => setIsReportModalOpen(true);
  const closeReportModal = () => setIsReportModalOpen(false);

  // Surface login security notification status in the app toast when available
  useEffect(() => {
    if (!lastSecurityAlert) return;
    if (lastSecurityAlert.isNewDevice) {
      setActiveNotification(
        lastSecurityAlert.emailStatus === 'sent'
          ? 'Security Alert: New device sign-in detected. Confirmation email sent.'
          : 'Security Alert: New device sign-in detected.'
      );
    } else if (lastSecurityAlert.isNewLocation) {
      setActiveNotification(
        lastSecurityAlert.emailStatus === 'sent'
          ? 'Security Alert: New location sign-in detected. Confirmation email sent.'
          : 'Security Alert: New location sign-in detected.'
      );
    } else if (lastSecurityAlert.emailStatus === 'sent') {
      setActiveNotification('Signed in securely. Login notification email delivered.');
    }
    clearSecurityAlert();
  }, [lastSecurityAlert, clearSecurityAlert]);

  useEffect(() => {
    try {
      const savedComplaints = localStorage.getItem(LOCAL_STORAGE_KEY_COMPLAINTS);
      if (savedComplaints) {
        setComplaints(JSON.parse(savedComplaints));
      }
      const savedFarmer = localStorage.getItem(LOCAL_STORAGE_KEY_FARMER);
      if (savedFarmer) {
        setFarmerProfileState(JSON.parse(savedFarmer));
      }
      const savedLang = localStorage.getItem(LOCAL_STORAGE_KEY_LANG);
      if (savedLang && (savedLang === 'en' || savedLang === 'ta')) {
        setLanguageState(savedLang as Language);
      }
    } catch (e) {
      console.warn('LocalStorage error:', e);
    }

    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.getVoices();
    }

    return () => {
      speechSessionRef.current += 1;
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  const setLanguage = (newLang: Language) => {
    setLanguageState(newLang);
    localStorage.setItem(LOCAL_STORAGE_KEY_LANG, newLang);
  };

  const t = (key: keyof typeof translations.en): string => {
    const langDict = translations[language] || translations.en;
    return langDict[key] || translations.en[key] || String(key);
  };

  const addComplaint = (data: Omit<Complaint, 'id' | 'createdAt' | 'updatedAt'>): Complaint => {
    const randomNum = Math.floor(100 + Math.random() * 900);
    const newId = `RF-2026-${randomNum}`;
    const now = new Date().toISOString();

    const newComplaint: Complaint = {
      ...data,
      id: newId,
      createdAt: now,
      updatedAt: now,
    };

    const updated = [newComplaint, ...complaints];
    setComplaints(updated);
    localStorage.setItem(LOCAL_STORAGE_KEY_COMPLAINTS, JSON.stringify(updated));
    setActiveNotification(`New Grievance #${newId} recorded with GPS coordinates!`);
    return newComplaint;
  };

  const assignWorkerToComplaint = (complaintId: string, workerId: string) => {
    const worker = workers.find((w) => w.id === workerId);
    if (!worker) return;

    const now = new Date().toISOString();
    const updated = complaints.map((c) => {
      if (c.id === complaintId) {
        return {
          ...c,
          status: 'assigned' as ComplaintStatus,
          assignedWorker: {
            id: worker.id,
            name: worker.name,
            phone: worker.phone,
            specialization: worker.specialization,
            avatar: worker.avatar,
          },
          assignedAt: now,
          updatedAt: now,
        };
      }
      return c;
    });

    setComplaints(updated);
    localStorage.setItem(LOCAL_STORAGE_KEY_COMPLAINTS, JSON.stringify(updated));
    setWorkers(workers.map((w) => (w.id === workerId ? { ...w, activeTasks: w.activeTasks + 1 } : w)));
    setActiveNotification(`Grievance #${complaintId} assigned to field worker ${worker.name}.`);
  };

  const updateComplaintByWorker = (
    complaintId: string,
    status: ComplaintStatus,
    notes?: string,
    photoAfter?: string,
    materials?: string[]
  ) => {
    const now = new Date().toISOString();
    const updated = complaints.map((c) => {
      if (c.id === complaintId) {
        return {
          ...c,
          status,
          repairNotes: notes || c.repairNotes,
          photoAfter: photoAfter || c.photoAfter,
          materialsUsed: materials || c.materialsUsed,
          repairedAt: status === 'repaired' || status === 'verified' ? now : c.repairedAt,
          updatedAt: now,
        };
      }
      return c;
    });

    setComplaints(updated);
    localStorage.setItem(LOCAL_STORAGE_KEY_COMPLAINTS, JSON.stringify(updated));
    setActiveNotification(`Grievance #${complaintId} updated to status: ${status.toUpperCase()}`);
  };

  const verifyComplaintByAuthority = (complaintId: string, rating?: number, feedback?: string) => {
    const now = new Date().toISOString();
    const updated = complaints.map((c) => {
      if (c.id === complaintId) {
        return {
          ...c,
          status: 'verified' as ComplaintStatus,
          verifiedAt: now,
          citizenRating: rating || 5,
          citizenFeedback: feedback || 'Work inspected and verified by Panchayat Officer.',
          updatedAt: now,
        };
      }
      return c;
    });

    setComplaints(updated);
    localStorage.setItem(LOCAL_STORAGE_KEY_COMPLAINTS, JSON.stringify(updated));
    setActiveNotification(`Grievance #${complaintId} verified and officially closed!`);
  };

  const updateFarmerProfile = (profileUpdate: Partial<FarmerProfile>) => {
    const updated = { ...farmerProfile, ...profileUpdate };
    setFarmerProfileState(updated);
    localStorage.setItem(LOCAL_STORAGE_KEY_FARMER, JSON.stringify(updated));
  };

  const speakBilingual = async (tamilText: string, englishText: string) => {
    const targetLang: Language = language === 'ta' ? 'ta' : 'en';
    const textToSpeak = language === 'ta' ? tamilText : englishText;
    await speakText(textToSpeak, targetLang);
  };

  const speakText = async (
    text: string,
    forceLanguage?: Language | 'both',
    fallbackEnglishText?: string
  ): Promise<boolean> => {
    const targetLang: Language =
      (forceLanguage === 'both' ? language : forceLanguage) || language;
    const textToPlay =
      forceLanguage === 'both' && fallbackEnglishText
        ? language === 'ta'
          ? text
          : fallbackEnglishText
        : text;
    const speechText = cleanTextForSpeech(textToPlay);
    if (!speechText) return false;
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
      setSpeechError(
        targetLang === 'ta'
          ? 'இந்த உலாவியில் குரல் வெளியீடு ஆதரிக்கப்படவில்லை.'
          : 'Speech output is not supported in this browser.'
      );
      return false;
    }

    const synthesis = window.speechSynthesis;
    if (typeof SpeechSynthesisUtterance === 'undefined') {
      setSpeechError('Speech output is not available in this browser.');
      return false;
    }

    speechSessionRef.current += 1;
    const session = speechSessionRef.current;
    synthesis.cancel();
    setSpeechError(null);
    setIsSpeaking(true);
    setIsPaused(false);
    setSpeakingLang(targetLang);
    const voices = await getAvailableSpeechVoices(synthesis);
    if (session !== speechSessionRef.current) return false;
    const voice = selectBestVoice(voices, targetLang);
    setSelectedVoiceLabel(voice ? `${voice.name} (${voice.lang})` : `System default (${targetLang === 'ta' ? 'ta-IN' : 'en-IN'})`);
    if (targetLang === 'ta' && !voice) {
      setSpeechError('No Tamil voice was found in the browser voice list; pronunciation depends on the system fallback.');
    }

    let failed = false;
    for (const chunk of splitSpeechText(speechText)) {
      if (session !== speechSessionRef.current) return false;
      await new Promise<void>((resolve) => {
        const utterance = new SpeechSynthesisUtterance(chunk);
        utterance.lang = targetLang === 'ta' ? 'ta-IN' : 'en-IN';
        utterance.rate = targetLang === 'ta' ? 0.9 : 0.95;
        utterance.pitch = 1;
        if (voice) utterance.voice = voice;
        utterance.onstart = () => {
          if (session === speechSessionRef.current) setIsSpeaking(true);
        };
        utterance.onend = () => resolve();
        utterance.onerror = (event) => {
          if (
            session === speechSessionRef.current &&
            event.error !== 'canceled' &&
            event.error !== 'interrupted'
          ) {
            failed = true;
            setSpeechError('Speech playback failed. Check the browser audio and voice settings.');
          }
          resolve();
        };
        synthesis.speak(utterance);
      });
      if (failed) break;
    }

    if (session !== speechSessionRef.current) return false;
    setIsSpeaking(false);
    setIsPaused(false);
    setSpeakingLang(null);
    return !failed;
  };

  const stopSpeaking = () => {
    speechSessionRef.current += 1;
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    setIsSpeaking(false);
    setIsPaused(false);
    setSpeakingLang(null);
  };

  const pauseSpeaking = () => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    if (window.speechSynthesis.speaking && !window.speechSynthesis.paused) {
      window.speechSynthesis.pause();
      setIsPaused(true);
    }
  };

  const resumeSpeaking = () => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    if (window.speechSynthesis.paused) {
      window.speechSynthesis.resume();
      setIsPaused(false);
    }
  };

  const clearSpeechError = () => setSpeechError(null);

  const dismissNotification = () => setActiveNotification(null);

  return (
    <AppContext.Provider
      value={{
        role: authenticatedRole,
        language,
        setLanguage,
        t,
        complaints,
        workers,
        farmerProfile,
        weather,
        mandiPrices,
        govSchemes,
        addComplaint,
        assignWorkerToComplaint,
        updateComplaintByWorker,
        verifyComplaintByAuthority,
        updateFarmerProfile,
        speakText,
        speakBilingual,
        isSpeaking,
        isPaused,
        speechError,
        selectedVoiceLabel,
        speakingLang,
        stopSpeaking,
        pauseSpeaking,
        resumeSpeaking,
        clearSpeechError,
        activeNotification,
        dismissNotification,
        isReportModalOpen,
        setIsReportModalOpen,
        openReportModal,
        closeReportModal,
      }}
    >
      {children}
    </AppContext.Provider>
  );
};

export const useApp = () => {
  const context = useContext(AppContext);
  if (!context) {
    throw new Error('useAuth/useApp must be used within an AppProvider');
  }
  return context;
};
