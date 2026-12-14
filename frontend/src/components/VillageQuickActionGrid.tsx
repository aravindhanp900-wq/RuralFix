'use client';

import React from 'react';
import Link from 'next/link';
import { useApp } from '../context/AppContext';
import {
  Camera,
  Stethoscope,
  CloudRain,
  TrendingUp,
  Volume2,
  VolumeX,
  PhoneCall,
  ArrowRight,
  Wrench,
} from 'lucide-react';

interface VillageQuickActionGridProps {
  onOpenReportModal?: () => void;
}

export const VillageQuickActionGrid: React.FC<VillageQuickActionGridProps> = ({
  onOpenReportModal,
}) => {
  const {
    language,
    t,
    speakText,
    isSpeaking,
    speakingLang,
    stopSpeaking,
    weather,
    mandiPrices,
    openReportModal,
  } = useApp();

  const handleReportGrievanceClick = () => {
    if (onOpenReportModal) {
      onOpenReportModal();
    } else {
      openReportModal();
    }
  };

  const topCrop = mandiPrices[1] || mandiPrices[0];

  const tamilGuideText =
    'வணக்கம் கிராம மக்களே! 1. கிராமத்தில் தெருவிளக்கு, குடிநீர், சாலை பிரச்சனை இருந்தால் முதல் கட்டத்தை தொட்டு உடனே புகார் செய்யவும். 2. பயிரில் பூச்சி அல்லது இலை நோய் இருந்தால் இரண்டாவது கட்டத்தை தொட்டு படம் எடுக்கவும். 3. இன்றைய மழை மற்றும் வானிலைக்கு மூன்றாவது கட்டத்தை தொடவும். 4. இன்றைய மண்டி சந்தை விலைக்கு நான்காவது கட்டத்தை தொடவும்.';
  const englishGuideText =
    'Welcome citizens and farmers! Tap card 1 to report broken streetlights or water pipe leaks. Tap card 2 to scan diseased crop leaves for instant remedies. Tap card 3 for rain advisories. Tap card 4 for live turmeric and crop market prices.';

  return (
    <div className="space-y-4">
      {/* 4 Clean Quick Action Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {/* Card 1: Report Grievance */}
        <button
          type="button"
          onClick={handleReportGrievanceClick}
          className="group text-left bg-white rounded-2xl border border-sage-200 hover:border-forest-700/40 p-5 shadow-card hover:shadow-card-hover transition-all flex flex-col justify-between space-y-4 active:scale-[0.99]"
        >
          <div className="space-y-3 w-full">
            <div className="flex items-center justify-between">
              <div className="w-11 h-11 rounded-xl bg-amber-50 border border-amber-200 text-amber-700 flex items-center justify-center group-hover:bg-amber-100 transition-colors">
                <Wrench className="w-5 h-5" />
              </div>
              <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-amber-50 text-amber-800 border border-amber-200">
                {language === 'ta' ? '1-கிளிக் புகார்' : '1-Tap Report'}
              </span>
            </div>
            <div>
              <h3 className="text-base font-bold text-sage-900 group-hover:text-forest-800 transition-colors">
                {t('quickReportTitle')}
              </h3>
              <p className="text-xs text-sage-500 mt-1 leading-relaxed line-clamp-2">
                {t('quickReportDesc')}
              </p>
            </div>
          </div>

          <div className="pt-3 border-t border-sage-100 w-full flex items-center justify-between text-xs font-bold text-forest-800">
            <span className="flex items-center gap-1.5">
              <Camera className="w-4 h-4 text-emerald-600" />
              {language === 'ta' ? 'படம் எடுத்து அனுப்புக' : 'Snap & Submit'}
            </span>
            <ArrowRight className="w-4 h-4 text-sage-400 group-hover:text-forest-800 group-hover:translate-x-0.5 transition-all" />
          </div>
        </button>

        {/* Card 2: AI Leaf Doctor */}
        <Link
          href="/agro/disease-detect"
          className="group bg-white rounded-2xl border border-sage-200 hover:border-emerald-600/50 p-5 shadow-card hover:shadow-card-hover transition-all flex flex-col justify-between space-y-4"
        >
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <div className="w-11 h-11 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 flex items-center justify-center group-hover:bg-emerald-100 transition-colors">
                <Stethoscope className="w-5 h-5" />
              </div>
              <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-limeaccent-100 text-forest-800 border border-limeaccent-300">
                {language === 'ta' ? 'AI மருத்துவர்' : 'AI Vision'}
              </span>
            </div>
            <div>
              <h3 className="text-base font-bold text-sage-900 group-hover:text-emerald-700 transition-colors">
                {t('quickDoctorTitle')}
              </h3>
              <p className="text-xs text-sage-500 mt-1 leading-relaxed line-clamp-2">
                {t('quickDoctorDesc')}
              </p>
            </div>
          </div>

          <div className="pt-3 border-t border-sage-100 flex items-center justify-between text-xs font-bold text-emerald-700">
            <span className="flex items-center gap-1.5">
              <Stethoscope className="w-4 h-4" />
              {language === 'ta' ? 'இலை ஸ்கேன் செய்க' : 'Diagnose Plant'}
            </span>
            <ArrowRight className="w-4 h-4 text-sage-400 group-hover:text-emerald-700 group-hover:translate-x-0.5 transition-all" />
          </div>
        </Link>

        {/* Card 3: Weather & Rain */}
        <Link
          href="/agro"
          className="group bg-white rounded-2xl border border-sage-200 hover:border-sky-400/60 p-5 shadow-card hover:shadow-card-hover transition-all flex flex-col justify-between space-y-4"
        >
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <div className="w-11 h-11 rounded-xl bg-sky-50 border border-sky-200 text-sky-700 flex items-center justify-center group-hover:bg-sky-100 transition-colors">
                <CloudRain className="w-5 h-5" />
              </div>
              <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-sky-50 text-sky-800 border border-sky-200 tabular-nums">
                {weather.temp}°C • {weather.rainfallProbability}% Rain
              </span>
            </div>
            <div>
              <h3 className="text-base font-bold text-sage-900 group-hover:text-sky-800 transition-colors">
                {t('quickWeatherTitle')}
              </h3>
              <p className="text-xs text-sage-500 mt-1 leading-relaxed line-clamp-2">
                {language === 'ta'
                  ? 'இன்று மாலை மிதமான இடிமழைக்கு வாய்ப்பு. மருந்து தெளிப்பதை தள்ளிப்போடுங்கள்.'
                  : 'Moderate evening showers expected. Delay open fertilizer foliar sprays.'}
              </p>
            </div>
          </div>

          <div className="pt-3 border-t border-sage-100 flex items-center justify-between text-xs font-bold text-sky-700">
            <span className="flex items-center gap-1.5">
              <CloudRain className="w-4 h-4" />
              {language === 'ta' ? 'வானிலை ஆலோசனை' : 'Weather Station'}
            </span>
            <ArrowRight className="w-4 h-4 text-sage-400 group-hover:text-sky-700 group-hover:translate-x-0.5 transition-all" />
          </div>
        </Link>

        {/* Card 4: Mandi Spot Rates */}
        <Link
          href="/agro/market"
          className="group bg-white rounded-2xl border border-sage-200 hover:border-forest-600/50 p-5 shadow-card hover:shadow-card-hover transition-all flex flex-col justify-between space-y-4"
        >
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <div className="w-11 h-11 rounded-xl bg-sage-100 border border-sage-200 text-forest-800 flex items-center justify-center group-hover:bg-sage-200/70 transition-colors">
                <TrendingUp className="w-5 h-5" />
              </div>
              <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 font-mono">
                ₹{topCrop.pricePerQuintal.toLocaleString('en-IN')}/Q
              </span>
            </div>
            <div>
              <h3 className="text-base font-bold text-sage-900 group-hover:text-forest-800 transition-colors">
                {t('quickMarketTitle')}
              </h3>
              <p className="text-xs text-sage-500 mt-1 leading-relaxed line-clamp-2">
                {language === 'ta'
                  ? `மஞ்சள் குவிண்டால் ₹${topCrop.pricePerQuintal} (+₹${topCrop.priceChange24h}). நேரடி வியாபாரிகள் லாரி புக்கிங்.`
                  : `${topCrop.crop.split('(')[0].trim()} at ₹${topCrop.pricePerQuintal}/Q. Direct farmgate buyer pickup.`}
              </p>
            </div>
          </div>

          <div className="pt-3 border-t border-sage-100 flex items-center justify-between text-xs font-bold text-forest-800">
            <span className="flex items-center gap-1.5">
              <TrendingUp className="w-4 h-4 text-emerald-600" />
              {language === 'ta' ? 'நேரடி வியாபாரிகள்' : 'Mandi & Buyers'}
            </span>
            <ArrowRight className="w-4 h-4 text-sage-400 group-hover:text-forest-800 group-hover:translate-x-0.5 transition-all" />
          </div>
        </Link>
      </div>

      {/* Compact Voice Briefing & Village Helpline Bar */}
      <div className="bg-white rounded-2xl border border-sage-200 px-4 py-3 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="flex items-center gap-2 text-xs font-bold text-forest-800">
            <span className="w-8 h-8 rounded-lg bg-sage-100 text-emerald-700 flex items-center justify-center">
              <Volume2 className="w-4 h-4" />
            </span>
            <span>
              {language === 'ta' ? 'குரல் வழிகாட்டி:' : 'Voice Guidance:'}
            </span>
          </div>

          <button
            type="button"
            onClick={() => speakText(tamilGuideText, 'ta')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-all ${
              isSpeaking && speakingLang === 'ta'
                ? 'bg-forest-800 text-limeaccent-400 shadow-xs'
                : 'bg-sage-100 hover:bg-sage-200 text-forest-800'
            }`}
          >
            <Volume2 className="w-3.5 h-3.5" />
            <span>தமிழ் குரல்</span>
          </button>

          <button
            type="button"
            onClick={() => speakText(englishGuideText, 'en')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-all ${
              isSpeaking && speakingLang === 'en'
                ? 'bg-forest-800 text-limeaccent-400 shadow-xs'
                : 'bg-sage-100 hover:bg-sage-200 text-forest-800'
            }`}
          >
            <Volume2 className="w-3.5 h-3.5" />
            <span>English Audio</span>
          </button>

          {isSpeaking && (
            <button
              type="button"
              onClick={stopSpeaking}
              className="px-3 py-1.5 rounded-lg text-xs font-bold bg-rose-50 text-rose-700 border border-rose-200 hover:bg-rose-100 flex items-center gap-1"
            >
              <VolumeX className="w-3.5 h-3.5" />
              <span>{language === 'ta' ? 'நிறுத்து' : 'Stop'}</span>
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs">
          <span className="text-sage-500 font-medium hidden sm:inline">
            {language === 'ta' ? 'அவசர உதவி:' : 'Helplines:'}
          </span>
          <a
            href="tel:18004251556"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-sage-50 hover:bg-sage-100 border border-sage-200 text-forest-800 font-semibold transition-colors"
          >
            <PhoneCall className="w-3.5 h-3.5 text-emerald-600" />
            <span className="font-mono">1800-425-1556</span>
          </a>
          <a
            href="tel:18001801551"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-forest-800 hover:bg-forest-700 text-white font-semibold transition-colors"
          >
            <PhoneCall className="w-3.5 h-3.5 text-limeaccent-400" />
            <span className="font-mono">Kisan 1800-180-1551</span>
          </a>
        </div>
      </div>
    </div>
  );
};
