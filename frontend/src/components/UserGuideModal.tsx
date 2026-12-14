'use client';

import React, { useState } from 'react';
import {
  BookOpen,
  X,
  Wrench,
  Tractor,
  MapPin,
  PhoneCall,
  Volume2,
  Stethoscope,
  ChevronRight,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { useApp } from '../context/AppContext';

interface UserGuideModalProps {
  isOpen: boolean;
  onClose: () => void;
  onOpenReportModal?: () => void;
}

export const UserGuideModal: React.FC<UserGuideModalProps> = ({
  isOpen,
  onClose,
  onOpenReportModal,
}) => {
  const { language, setLanguage, speakText } = useApp();
  const [activeTab, setActiveTab] = useState<'overview' | 'ruralfix' | 'agro' | 'map' | 'emergency'>('overview');

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-forest-950/65 backdrop-blur-xs animate-fade-up">
      <div className="bg-white w-full max-w-4xl rounded-3xl shadow-elevated border border-sage-200 overflow-hidden flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="rf-hero-gradient text-white p-5 sm:p-6 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div className="w-11 h-11 rounded-2xl bg-limeaccent-400 text-forest-900 flex items-center justify-center shadow-sm flex-shrink-0">
              <BookOpen className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-lg sm:text-xl font-extrabold tracking-tight">
                  {language === 'ta' ? 'எளிய பயன்பாட்டு வழிகாட்டி' : 'Platform User Guide'}
                </h2>
                <span className="bg-white/15 text-limeaccent-300 border border-white/20 text-[10px] font-bold px-2.5 py-0.5 rounded-full">
                  1-Min Guide
                </span>
              </div>
              <p className="text-xs text-sage-200 mt-0.5">
                {language === 'ta'
                  ? 'கிராம புகார்கள், விவசாயம், வானிலை மற்றும் அவசர சேவைகளை எளிதாக பயன்படுத்த கற்றுக்கொள்ளுங்கள்.'
                  : 'Learn how to report grievances, diagnose crop leaves, check mandi rates & use the GIS map.'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 flex-shrink-0">
            <div className="hidden sm:flex items-center bg-white/10 rounded-xl p-1 gap-1 border border-white/15">
              <button
                type="button"
                onClick={() =>
                  speakText(
                    'வணக்கம்! இந்த தளத்தில் 4 முக்கிய பகுதிகள் உள்ளன. 1. கிராம புகார்கள் பதிவு செய்தல். 2. விவசாய மண்டி விலை மற்றும் இலை நோய் மருத்துவர். 3. கிராம ஜி.ஐ.எஸ் வரைபடம். 4. அவசர உதவி எண்கள்.',
                    'ta'
                  )
                }
                className="px-2.5 py-1 rounded-lg bg-limeaccent-400 hover:bg-limeaccent-300 text-forest-900 font-bold text-xs transition-colors flex items-center gap-1"
              >
                <Volume2 className="w-3.5 h-3.5" />
                <span>தமிழ்</span>
              </button>
              <button
                type="button"
                onClick={() =>
                  speakText(
                    'Welcome! This platform features 4 key pillars: Grievance reporting, Agro market rates and Leaf disease detector, GIS map tracking, and Emergency helpline contacts.',
                    'en'
                  )
                }
                className="px-2.5 py-1 rounded-lg bg-white/15 hover:bg-white/25 text-white font-bold text-xs transition-colors flex items-center gap-1"
              >
                <Volume2 className="w-3.5 h-3.5" />
                <span>English</span>
              </button>
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label="Close guide"
              className="p-2 rounded-xl bg-white/10 hover:bg-white/20 text-white transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Tabs */}
        <div className="flex border-b border-sage-200 bg-sage-50 overflow-x-auto px-4 py-2.5 gap-2 text-xs font-semibold">
          {[
            { id: 'overview', icon: <Sparkles className="w-3.5 h-3.5" />, en: 'Overview', ta: 'அறிமுகம்' },
            { id: 'ruralfix', icon: <Wrench className="w-3.5 h-3.5" />, en: 'Civic Grievances', ta: 'கிராம புகார்கள்' },
            { id: 'agro', icon: <Tractor className="w-3.5 h-3.5" />, en: 'Agro & Crop Doctor', ta: 'விவசாயம் & AI' },
            { id: 'map', icon: <MapPin className="w-3.5 h-3.5" />, en: 'GIS Map', ta: 'வரைபடம்' },
            { id: 'emergency', icon: <PhoneCall className="w-3.5 h-3.5" />, en: 'Helplines', ta: 'உதவி எண்கள்' },
          ].map((tab) => (
            <button
              type="button"
              key={tab.id}
              onClick={() => setActiveTab(tab.id as any)}
              className={`px-3.5 py-2 rounded-xl flex items-center gap-1.5 whitespace-nowrap transition-all ${
                activeTab === tab.id
                  ? 'bg-forest-800 text-white shadow-xs'
                  : 'text-sage-700 hover:bg-sage-200/70'
              }`}
            >
              {tab.icon}
              <span>{language === 'ta' ? tab.ta : tab.en}</span>
            </button>
          ))}
        </div>

        {/* Body */}
        <div className="p-6 overflow-y-auto space-y-5 flex-1 text-sage-800">
          {activeTab === 'overview' && (
            <div className="space-y-5">
              <div className="bg-sage-50 p-5 rounded-2xl border border-sage-200">
                <h3 className="text-base font-bold text-forest-800">
                  {language === 'ta'
                    ? 'இந்த தளம் எதற்காக?'
                    : 'About RuralFix – Agro MedKnow Nexus'}
                </h3>
                <p className="text-xs sm:text-sm text-sage-700 mt-1.5 leading-relaxed">
                  {language === 'ta'
                    ? 'கிராமத்து பொதுமக்கள், விவசாயிகள் மற்றும் பஞ்சாயத்து அதிகாரிகளுக்கு இடையேயான தொடர்பை எளிதாக்கும் ஒரு ஒருங்கிணைந்த தளம். ஒரே கிளிக் மூலம் தெருவிளக்கு பழுது, குடிநீர் கசிவு புகார்களை பதிவு செய்யவும், பயிர் நோய்களை AI கேமரா மூலம் கண்டறியவும் முடியும்.'
                    : 'A unified platform bridging village citizens, farmers, field workers, and Panchayat officers. Report infrastructure issues in 1 click and receive instant AI guidance for crop health and market rates.'}
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {[
                  {
                    icon: <Wrench className="w-5 h-5 text-amber-700" />,
                    bg: 'bg-amber-50 border-amber-200',
                    titleEn: '1. Civic Grievance Redressal',
                    titleTa: '1. கிராம குறைதீர்ப்பு',
                    descEn: 'Submit village maintenance issues with instant GPS auto-tagging and photo proof.',
                    descTa: 'தெருவிளக்கு, குடிநீர் பைப் உடைப்பு, சாலை பழுதுகளை போட்டோ மற்றும் GPS உடன் புகாரளிக்கவும்.',
                  },
                  {
                    icon: <Stethoscope className="w-5 h-5 text-emerald-700" />,
                    bg: 'bg-emerald-50 border-emerald-200',
                    titleEn: '2. Agriculture & AI Leaf Doctor',
                    titleTa: '2. விவசாயம் & AI இலை மருத்துவர்',
                    descEn: 'Real-time mandi rates, monsoon alerts, and AI camera crop disease diagnosis.',
                    descTa: 'மண்டி விலை நிலவரம் மற்றும் பயிர் இலை நோய்களுக்கான உடனடி மருந்து பரிந்துரை.',
                  },
                  {
                    icon: <MapPin className="w-5 h-5 text-sky-700" />,
                    bg: 'bg-sky-50 border-sky-200',
                    titleEn: '3. Interactive Village GIS Map',
                    titleTa: '3. நேரலை கிராம வரைபடம்',
                    descEn: 'Visual satellite map showing geo-located complaints, mandis, and weather zones.',
                    descTa: 'உங்கள் கிராமத்தில் நடக்கும் பணிகள் மற்றும் மண்டி மையங்களை வரைபடத்தில் பார்க்கலாம்.',
                  },
                  {
                    icon: <PhoneCall className="w-5 h-5 text-forest-800" />,
                    bg: 'bg-sage-100 border-sage-200',
                    titleEn: '4. Speed Dial & Voice Support',
                    titleTa: '4. அவசர எண் & குரல் வழி',
                    descEn: '1-click toll-free helplines and Tamil/English voice briefing across modules.',
                    descTa: 'பஞ்சாயத்து, மின்வாரியம், ஆம்புலன்ஸ் எண்கள் மற்றும் தமிழ்/ஆங்கில குரல் வழிகாட்டுதல்.',
                  },
                ].map((card, i) => (
                  <div key={i} className="p-4 rounded-2xl border border-sage-200 bg-white space-y-2.5">
                    <div className={`w-10 h-10 rounded-xl border flex items-center justify-center ${card.bg}`}>
                      {card.icon}
                    </div>
                    <h4 className="font-bold text-sm text-sage-900">
                      {language === 'ta' ? card.titleTa : card.titleEn}
                    </h4>
                    <p className="text-xs text-sage-600 leading-relaxed">
                      {language === 'ta' ? card.descTa : card.descEn}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {activeTab === 'ruralfix' && (
            <div className="space-y-4">
              <h3 className="text-base font-bold text-sage-900 flex items-center gap-2">
                <Wrench className="w-5 h-5 text-amber-600" />
                <span>{language === 'ta' ? 'புகார் பதிவு செய்வது எப்படி?' : 'How to Report a Village Problem'}</span>
              </h3>
              <div className="space-y-3">
                {[
                  {
                    n: 1,
                    titleEn: 'Open Report Problem Wizard',
                    titleTa: 'புகார் பட்டனை அழுத்தவும்',
                    descEn: 'Click the "Report Problem" button in the top bar or Quick Actions.',
                    descTa: 'மேல் வலது மூலையில் உள்ள "புகார் பதிவு செய்" பட்டனை கிளிக் செய்யவும்.',
                  },
                  {
                    n: 2,
                    titleEn: 'Select Category & Upload Photo',
                    titleTa: 'வகை & புகைப்படத்தை தேர்வு செய்யவும்',
                    descEn: 'Pick Streetlight, Water Supply, Road, or Drainage and drag-and-drop or snap a photo.',
                    descTa: 'தெருவிளக்கு, குடிநீர், சாலை அல்லது சாக்கடை வகையைத் தேர்ந்தெடுத்து போட்டோவைப் பதிவேற்றவும்.',
                  },
                  {
                    n: 3,
                    titleEn: 'Capture GPS & Submit',
                    titleTa: 'GPS இருப்பிடம் & சமர்ப்பித்தல்',
                    descEn: 'Use live GPS auto-tagging, review summary, and get your tracking ID.',
                    descTa: 'GPS இருப்பிடத்தை எடுத்து சரிபார்த்து சமர்ப்பித்தால் புகார் எண் கிடைக்கும்.',
                  },
                ].map((step) => (
                  <div key={step.n} className="flex items-start gap-3 p-4 bg-sage-50 rounded-2xl border border-sage-200">
                    <span className="w-7 h-7 rounded-xl bg-forest-800 text-limeaccent-400 font-bold text-xs flex items-center justify-center flex-shrink-0">
                      {step.n}
                    </span>
                    <div>
                      <h5 className="font-bold text-xs text-sage-900">
                        {language === 'ta' ? step.titleTa : step.titleEn}
                      </h5>
                      <p className="text-xs text-sage-600 mt-0.5">
                        {language === 'ta' ? step.descTa : step.descEn}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
              {onOpenReportModal && (
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpenReportModal();
                  }}
                  className="w-full bg-forest-800 hover:bg-forest-700 text-white font-bold py-3 rounded-xl text-xs sm:text-sm transition-colors flex items-center justify-center gap-2"
                >
                  <span>{language === 'ta' ? 'இப்போதே புகார் பதிவு செய்க' : 'Launch Report Complaint Form'}</span>
                  <ChevronRight className="w-4 h-4" />
                </button>
              )}
            </div>
          )}

          {activeTab === 'agro' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 space-y-2">
                <div className="flex items-center gap-2 text-forest-800 font-bold text-sm">
                  <Stethoscope className="w-4 h-4 text-emerald-600" />
                  <span>{language === 'ta' ? 'AI இலை நோய் மருத்துவர்' : 'AI Leaf Disease Scanner'}</span>
                </div>
                <p className="text-xs text-sage-700 leading-relaxed">
                  {language === 'ta'
                    ? 'உங்கள் பயிர் இலைகளில் புள்ளிகள் அல்லது நோய் அறிகுறி இருந்தால், போட்டோ எடுத்து அப்லோட் செய்தால் உடனடி மருந்து விபரம் கிடைக்கும்.'
                    : 'Upload a leaf photo to diagnose crop diseases with organic & chemical treatment remedies and voice advisory.'}
                </p>
              </div>
              <div className="p-4 rounded-2xl bg-sage-50 border border-sage-200 space-y-2">
                <div className="flex items-center gap-2 text-forest-800 font-bold text-sm">
                  <Tractor className="w-4 h-4 text-emerald-600" />
                  <span>{language === 'ta' ? 'மண்டி சந்தை விலை' : 'Live Mandi Prices'}</span>
                </div>
                <p className="text-xs text-sage-700 leading-relaxed">
                  {language === 'ta'
                    ? 'மஞ்சள், நெல், பருத்தி மற்றும் கரும்பு ஆகியவற்றின் அன்றாட சந்தை விலையை உயர்வு/தாழ்வு விபரங்களுடன் காணலாம்.'
                    : 'Track real-time spot market prices for Turmeric, Paddy, Cotton, and Tomato with 7-day charts and direct buyers.'}
                </p>
              </div>
            </div>
          )}

          {activeTab === 'map' && (
            <div className="space-y-4">
              <div className="p-4 rounded-2xl bg-sage-50 border border-sage-200 space-y-2">
                <h4 className="font-bold text-sm text-forest-800 flex items-center gap-2">
                  <MapPin className="w-4 h-4 text-emerald-600" />
                  <span>{language === 'ta' ? 'கிராம ஜி.ஐ.எஸ் வரைபடம்' : 'Satellite GIS Map'}</span>
                </h4>
                <p className="text-xs text-sage-700 leading-relaxed">
                  {language === 'ta'
                    ? 'கிராம வரைபடத்தில் சிவப்பு (அவசரம்), மஞ்சள் (நிலுவை), பச்சை (சரிபார்க்கப்பட்டது) மற்றும் மண்டி மையங்களை நேரடியாகக் காணலாம்.'
                    : 'Switch between ArcGIS Satellite HD, Google Hybrid, Roadmap, and Dark Matrix views. Filter by Infrastructure, Mandi Hubs, Weather Alerts, and Govt Schemes.'}
                </p>
              </div>
            </div>
          )}

          {activeTab === 'emergency' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {[
                { num: '108', titleTa: '108 மருத்துவ ஆம்புலன்ஸ்', titleEn: '108 Medical Ambulance', sub: 'Toll-Free Emergency' },
                { num: '1912', titleTa: '1912 மின்வாரிய புகார்', titleEn: '1912 Electricity Board', sub: 'Power Failure' },
                { num: '18004251556', titleTa: 'பஞ்சாயத்து உதவி எண்', titleEn: 'Panchayat Helpline', sub: '1800-425-1556' },
                { num: '18001801551', titleTa: 'கிசான் உழவர் மையம்', titleEn: 'Kisan Call Center', sub: '1800-180-1551' },
              ].map((item) => (
                <a
                  key={item.num}
                  href={`tel:${item.num}`}
                  className="p-4 rounded-2xl bg-sage-50 hover:bg-sage-100 border border-sage-200 flex items-center justify-between transition-colors"
                >
                  <div>
                    <strong className="text-xs font-bold text-sage-900 block">
                      {language === 'ta' ? item.titleTa : item.titleEn}
                    </strong>
                    <span className="text-[11px] text-sage-500">{item.sub}</span>
                  </div>
                  <span className="px-3 py-1.5 rounded-xl bg-forest-800 text-white text-xs font-bold">
                    Call
                  </span>
                </a>
              ))}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="p-4 bg-sage-50 border-t border-sage-200 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-2 text-sage-600">
            <ShieldCheck className="w-4 h-4 text-emerald-600" />
            <span>{language === 'ta' ? 'மொழி:' : 'Language:'}</span>
            <button
              type="button"
              onClick={() => setLanguage('en')}
              className={`px-2.5 py-1 rounded-lg font-bold ${
                language === 'en' ? 'bg-forest-800 text-white' : 'bg-white border border-sage-200 text-sage-700'
              }`}
            >
              English
            </button>
            <button
              type="button"
              onClick={() => setLanguage('ta')}
              className={`px-2.5 py-1 rounded-lg font-bold ${
                language === 'ta' ? 'bg-forest-800 text-white' : 'bg-white border border-sage-200 text-sage-700'
              }`}
            >
              தமிழ்
            </button>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="w-full sm:w-auto bg-forest-800 hover:bg-forest-700 text-white font-bold px-6 py-2 rounded-xl transition-colors"
          >
            {language === 'ta' ? 'சரி, மூடு' : 'Got It, Close'}
          </button>
        </div>
      </div>
    </div>
  );
};
