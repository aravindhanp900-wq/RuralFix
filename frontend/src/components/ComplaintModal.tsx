'use client';

import React, { useState } from 'react';
import confetti from 'canvas-confetti';
import { useApp } from '../context/AppContext';
import { IssueCategory } from '../types';
import { computeComplaintSeverity } from '../services/aiEngine';
import {
  MapPin,
  Camera,
  CheckCircle2,
  Lightbulb,
  Car,
  Droplet,
  Trash2,
  School,
  AlertTriangle,
  Volume2,
  Mic,
  Copy,
  Search,
  ArrowRight,
  ArrowLeft,
  UploadCloud,
  Zap,
  Check,
  X,
  Wrench,
  Megaphone,
  Loader2,
} from 'lucide-react';

interface ComplaintModalProps {
  isOpen: boolean;
  onClose: () => void;
  onTrackComplaint?: (complaintId: string) => void;
}

const CATEGORIES: {
  key: IssueCategory;
  labelEn: string;
  labelTa: string;
  icon: React.ReactNode;
  descTa: string;
  descEn: string;
  isHazard?: boolean;
}[] = [
  {
    key: 'street_light',
    labelEn: 'Street Light',
    labelTa: 'தெரு விளக்கு',
    icon: <Lightbulb className="w-5 h-5" />,
    descTa: 'எரியாத தெரு விளக்கு / சோலார் லைட்',
    descEn: 'Defective street light or solar pole',
  },
  {
    key: 'road_pothole',
    labelEn: 'Road / Pothole',
    labelTa: 'சாலை / பள்ளம்',
    icon: <Car className="w-5 h-5" />,
    descTa: 'ரோடு குண்டும் குழியுமாக உள்ளது',
    descEn: 'Damaged asphalt or deep potholes',
    isHazard: true,
  },
  {
    key: 'water_supply',
    labelEn: 'Water Supply',
    labelTa: 'குடிநீர் பைப்',
    icon: <Droplet className="w-5 h-5" />,
    descTa: 'குடிநீர் வரவில்லை / பைப் கசிவு',
    descEn: 'No tap water or pipe leakage',
    isHazard: true,
  },
  {
    key: 'public_toilet',
    labelEn: 'Public Toilet',
    labelTa: 'பொது கழிப்பறை',
    icon: <Wrench className="w-5 h-5" />,
    descTa: 'கழிப்பறை கதவு / தண்ணீர் பழுது',
    descEn: 'Sanitation door or flushing fault',
  },
  {
    key: 'school_building',
    labelEn: 'Village School',
    labelTa: 'கிராமப் பள்ளி',
    icon: <School className="w-5 h-5" />,
    descTa: 'பள்ளி வளாகம் / சுவர் பழுது',
    descEn: 'School boundary or building repair',
  },
  {
    key: 'drainage',
    labelEn: 'Drainage & Waste',
    labelTa: 'சாக்கடை / சுத்தம்',
    icon: <Trash2 className="w-5 h-5" />,
    descTa: 'சாக்கடை அடைப்பு / குப்பை',
    descEn: 'Garbage dump or drain clogging',
  },
  {
    key: 'power_grid',
    labelEn: 'Electricity / Wire',
    labelTa: 'மின்சாரம் / ஒயர்',
    icon: <Zap className="w-5 h-5" />,
    descTa: 'தொங்கும் ஒயர் / டிரான்ஸ்பார்மர்',
    descEn: 'Loose wire or transformer fault',
    isHazard: true,
  },
  {
    key: 'other',
    labelEn: 'Other Facility',
    labelTa: 'பிற பொது வசதி',
    icon: <AlertTriangle className="w-5 h-5" />,
    descTa: 'பிற கிராம பொது பிரச்சனை',
    descEn: 'Any other village issue',
  },
];

const PRESET_SAMPLE_PHOTOS = [
  { url: 'https://images.unsplash.com/photo-1517646287270-a5a9ca602e5c?w=800&auto=format&fit=crop&q=80', label: 'Streetlight' },
  { url: 'https://images.unsplash.com/photo-1584467735815-f778f274e296?w=800&auto=format&fit=crop&q=80', label: 'Water Pipe' },
  { url: 'https://images.unsplash.com/photo-1515162816999-a0c47dc192f7?w=800&auto=format&fit=crop&q=80', label: 'Road Pothole' },
  { url: 'https://images.unsplash.com/photo-1542601906990-b4d3fb778b09?w=800&auto=format&fit=crop&q=80', label: 'Drainage' },
];

const FALLBACK_CIVIC_IMAGE = `data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="400" height="300" viewBox="0 0 400 300"><rect width="100%" height="100%" fill="%23123B2A"/><circle cx="200" cy="130" r="55" fill="%231B4B33"/><path d="M 170 130 A 30 30 0 0 1 230 130" stroke="%23B8E986" stroke-width="8" fill="none" stroke-linecap="round"/><text x="50%" y="80%" font-family="sans-serif" font-weight="bold" font-size="16" fill="%23E6EEE7" text-anchor="middle">Civic Problem Photo Proof</text></svg>`;

export const ComplaintModal: React.FC<ComplaintModalProps> = ({
  isOpen,
  onClose,
  onTrackComplaint,
}) => {
  const { addComplaint, language, speakText } = useApp();

  const [currentStep, setCurrentStep] = useState<number>(1);
  const [category, setCategory] = useState<IssueCategory>('street_light');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [address, setAddress] = useState('Mariamman Kovil Street, East Street');
  const [village, setVillage] = useState('Ammapettai');
  const [district, setDistrict] = useState('Thanjavur');
  const [lat, setLat] = useState(10.7905);
  const [lng, setLng] = useState(79.1378);
  const [photoUrl, setPhotoUrl] = useState(PRESET_SAMPLE_PHOTOS[0].url);
  const [customPhotoName, setCustomPhotoName] = useState<string | null>(null);
  const [isDraggingOver, setIsDraggingOver] = useState(false);
  const [reporterName] = useState('M. Murugesan');
  const [reporterPhone] = useState('+91 98421 99088');
  const [isLocating, setIsLocating] = useState(false);
  const [createdComplaintId, setCreatedComplaintId] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState(false);
  const [isVoiceRecording, setIsVoiceRecording] = useState(false);

  if (!isOpen) return null;

  const currentCategoryObj = CATEGORIES.find((c) => c.key === category) || CATEGORIES[0];

  const aiSeverity = computeComplaintSeverity({
    category,
    description: `${title || currentCategoryObj.labelTa} ${description}`,
  });

  const handleCaptureGPS = () => {
    setIsLocating(true);
    if ('geolocation' in navigator) {
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          setLat(Number(pos.coords.latitude.toFixed(4)));
          setLng(Number(pos.coords.longitude.toFixed(4)));
          setAddress(
            `Near East Temple, Ward 3 (${pos.coords.latitude.toFixed(3)}, ${pos.coords.longitude.toFixed(3)})`
          );
          setIsLocating(false);
        },
        () => {
          setLat(Number((10.7905 + (Math.random() - 0.5) * 0.04).toFixed(4)));
          setLng(Number((79.1378 + (Math.random() - 0.5) * 0.04).toFixed(4)));
          setIsLocating(false);
        }
      );
    } else {
      setTimeout(() => {
        setLat(Number((10.7905 + (Math.random() - 0.5) * 0.04).toFixed(4)));
        setLng(Number((79.1378 + (Math.random() - 0.5) * 0.04).toFixed(4)));
        setIsLocating(false);
      }, 500);
    }
  };

  const processImageFile = (file: File) => {
    if (!file.type.startsWith('image/')) return;
    setCustomPhotoName(file.name);
    const reader = new FileReader();
    reader.onload = (event) => {
      if (event.target?.result) {
        setPhotoUrl(event.target.result as string);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleComplaintFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) processImageFile(file);
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDraggingOver(false);
    const file = e.dataTransfer.files?.[0];
    if (file) processImageFile(file);
  };

  const handleVoiceRecordSimulation = () => {
    setIsVoiceRecording(true);
    speakText(
      language === 'ta'
        ? 'உங்கள் புகாரை பேசலாம்... பதிவு செய்யப்படுகிறது.'
        : 'Recording your voice grievance note...',
      language
    );

    setTimeout(() => {
      setIsVoiceRecording(false);
      setDescription(
        language === 'ta'
          ? 'எங்கள் தெருவில் உள்ள கோவில் அருகே விளக்கு பழுதடைந்துள்ளது. உடனடியாக சரிசெய்ய வேண்டுகிறேன்.'
          : 'Street light near the temple intersection is broken. Please repair immediately.'
      );
      if (!title) {
        setTitle(
          language === 'ta'
            ? `${currentCategoryObj.labelTa} சரிசெய்ய வேண்டுகிறேன்`
            : `Repair needed for ${currentCategoryObj.labelEn}`
        );
      }
    }, 1800);
  };

  const handleSubmit = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const finalTitle = title.trim() || `${currentCategoryObj.labelEn} Issue at ${address}`;

    const newComp = addComplaint({
      title: finalTitle,
      category,
      description:
        description.trim() ||
        `${currentCategoryObj.labelEn} problem reported with GPS location and photo proof.`,
      location: {
        address: address.trim() || 'Mariamman Kovil Street, East Street',
        village,
        panchayat: `${village} Gram Panchayat`,
        district,
        state: 'Tamil Nadu',
        lat,
        lng,
      },
      photoBefore: photoUrl,
      severity: aiSeverity.severity,
      status: 'reported',
      reportedBy: {
        name: reporterName,
        phone: reporterPhone,
      },
    });

    setCreatedComplaintId(newComp.id);
    confetti({ particleCount: 90, spread: 70, origin: { y: 0.6 } });

    speakText(
      language === 'ta'
        ? `உங்கள் புகார் எண் ${newComp.id} வெற்றிகரமாக பதிவு செய்யப்பட்டது!`
        : `Grievance registered with Complaint ID ${newComp.id}!`,
      language
    );
  };

  const handleCopyId = () => {
    if (!createdComplaintId) return;
    navigator.clipboard.writeText(createdComplaintId);
    setCopiedId(true);
    setTimeout(() => setCopiedId(false), 2000);
  };

  const handleResetAndClose = () => {
    setCreatedComplaintId(null);
    setCurrentStep(1);
    setTitle('');
    setDescription('');
    onClose();
  };

  const handleTrackClicked = () => {
    const idToTrack = createdComplaintId;
    handleResetAndClose();
    if (idToTrack && onTrackComplaint) {
      onTrackComplaint(idToTrack);
    }
  };

  const playStepAudioInstruction = (stepNum: number) => {
    const msgs: Record<number, { ta: string; en: string }> = {
      1: {
        ta: 'படி 1: உங்கள் கிராமத்தில் என்ன பிரச்சனை என்பதை தொட்டு தேர்வு செய்யுங்கள்.',
        en: 'Step 1: Select the problem category in your village.',
      },
      2: {
        ta: 'படி 2: உங்கள் தற்போதைய இருப்பிடத்தை பதிவு செய்யுங்கள்.',
        en: 'Step 2: Capture your location using GPS or address.',
      },
      3: {
        ta: 'படி 3: பாதிக்கப்பட்ட இடத்தின் படத்தை அப்லோட் செய்யுங்கள்.',
        en: 'Step 3: Upload or drag and drop a photo of the problem.',
      },
      4: {
        ta: 'படி 4: பிரச்சனை பற்றிய சிறு குறிப்பை எழுதுங்கள் அல்லது பேசுங்கள்.',
        en: 'Step 4: Describe the problem briefly or record a voice note.',
      },
      5: {
        ta: 'படி 5: விபரங்களை சரிபார்த்து புகாரை அனுப்புங்கள்.',
        en: 'Step 5: Review your summary and submit the complaint.',
      },
    };
    const m = msgs[stepNum] || msgs[1];
    speakText(language === 'ta' ? m.ta : m.en, language);
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-forest-950/70 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4">
      <div className="relative bg-white rounded-3xl shadow-elevated max-w-2xl w-full max-h-[94vh] overflow-y-auto border border-sage-200 animate-fade-up">
        {/* Sticky Header */}
        <div className="sticky top-0 rf-hero-gradient text-white px-5 py-4 flex items-center justify-between z-10">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-limeaccent-400 text-forest-900 flex items-center justify-center flex-shrink-0">
              <Megaphone className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base sm:text-lg font-extrabold tracking-tight">
                {language === 'ta' ? 'கிராம புகாரை பதிவு செய்ய' : 'Register Village Grievance'}
              </h2>
              <p className="text-[11px] text-sage-200">
                {language === 'ta'
                  ? 'என்ன பிரச்சனை என்று சொல்லுங்கள். சரியான அதிகாரியிடம் சேர்க்கிறோம்.'
                  : 'Geo-tagged reporting directly routed to Panchayat Authority.'}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleResetAndClose}
            aria-label="Close modal"
            className="p-2 rounded-xl bg-white/10 hover:bg-white/20 text-white transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {createdComplaintId ? (
          /* Success Screen */
          <div className="p-6 sm:p-8 text-center space-y-6">
            <div className="w-20 h-20 bg-emerald-50 border-2 border-emerald-200 text-emerald-600 rounded-full flex items-center justify-center mx-auto shadow-inner">
              <CheckCircle2 className="w-10 h-10" />
            </div>

            <div className="space-y-2">
              <span className="inline-block text-[11px] font-bold uppercase tracking-widest text-forest-800 bg-limeaccent-100 px-3.5 py-1 rounded-full border border-limeaccent-300">
                {language === 'ta' ? 'புகார் வெற்றிகரமாக பதிவானது' : 'Grievance Registered'}
              </span>
              <h3 className="text-xl font-extrabold text-sage-900">
                {language === 'ta'
                  ? 'உங்கள் புகார் அதிகாரியிடம் சேர்க்கப்பட்டது!'
                  : 'Your complaint is live in the Panchayat queue'}
              </h3>

              <div className="p-5 bg-forest-800 text-white rounded-2xl border border-forest-700 max-w-sm mx-auto shadow-card my-4">
                <span className="text-[10px] uppercase font-bold text-sage-200 block tracking-wider">
                  {language === 'ta' ? 'உங்கள் புகார் எண் (COMPLAINT ID)' : 'OFFICIAL COMPLAINT ID'}
                </span>
                <p className="text-2xl sm:text-3xl font-black font-mono tracking-wider text-limeaccent-400 mt-1">
                  {createdComplaintId}
                </p>
              </div>

              <p className="text-xs text-sage-600 max-w-md mx-auto bg-sage-50 p-3 rounded-xl border border-sage-200">
                {language === 'ta'
                  ? 'இந்த புகார் எண்ணை சேமித்து வைத்து, பின் புகாரின் நிலையை நேரடியாக பார்க்கலாம்.'
                  : 'Save this Complaint ID to track worker dispatch, repair progress, and verified before/after photos.'}
              </p>
            </div>

            <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
              <button
                type="button"
                onClick={handleCopyId}
                className="w-full sm:w-auto bg-sage-100 hover:bg-sage-200 text-forest-800 font-bold px-5 py-3 rounded-xl text-xs flex items-center justify-center gap-2 transition-colors"
              >
                {copiedId ? <Check className="w-4 h-4 text-emerald-600" /> : <Copy className="w-4 h-4" />}
                <span>
                  {copiedId
                    ? language === 'ta'
                      ? 'நகலெடுக்கப்பட்டது!'
                      : 'Copied!'
                    : language === 'ta'
                    ? 'புகார் எண்ணை நகலெடு'
                    : 'Copy Complaint ID'}
                </span>
              </button>

              <button
                type="button"
                onClick={handleTrackClicked}
                className="w-full sm:w-auto bg-forest-800 hover:bg-forest-700 text-white font-bold px-6 py-3 rounded-xl text-xs shadow-sm flex items-center justify-center gap-2 transition-all"
              >
                <Search className="w-4 h-4 text-limeaccent-400" />
                <span>{language === 'ta' ? 'புகாரை கண்காணி' : 'Track Status Now'}</span>
              </button>
            </div>
          </div>
        ) : (
          /* 5-Step Wizard */
          <div className="p-5 sm:p-6 space-y-5">
            {/* Step Progress */}
            <div className="flex items-center justify-between border-b border-sage-100 pb-4">
              <div className="flex items-center gap-1.5 sm:gap-2">
                {[1, 2, 3, 4, 5].map((step) => (
                  <div key={step} className="flex items-center gap-1.5">
                    <div
                      className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold transition-all ${
                        currentStep === step
                          ? 'bg-forest-800 text-limeaccent-400 ring-4 ring-sage-100'
                          : currentStep > step
                          ? 'bg-emerald-600 text-white'
                          : 'bg-sage-100 text-sage-400'
                      }`}
                    >
                      {currentStep > step ? <Check className="w-3.5 h-3.5" /> : step}
                    </div>
                    {step < 5 && (
                      <div
                        className={`hidden sm:block w-6 h-0.5 rounded-full ${
                          currentStep > step ? 'bg-emerald-600' : 'bg-sage-200'
                        }`}
                      />
                    )}
                  </div>
                ))}
              </div>

              <button
                type="button"
                onClick={() => playStepAudioInstruction(currentStep)}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-sage-100 hover:bg-sage-200 text-forest-800 text-xs font-semibold transition-colors"
              >
                <Volume2 className="w-3.5 h-3.5 text-emerald-600" />
                <span>{language === 'ta' ? 'குரலில் கேட்க' : 'Listen'}</span>
              </button>
            </div>

            {/* Step 1: Category */}
            {currentStep === 1 && (
              <div className="space-y-4">
                <div>
                  <h3 className="text-sm sm:text-base font-bold text-sage-900">
                    {language === 'ta' ? 'படி 1 — என்ன பிரச்சனை?' : 'Step 1 — Select Problem Category'}
                  </h3>
                  <p className="text-xs text-sage-500 mt-0.5">
                    {language === 'ta'
                      ? 'கீழே உள்ள பிரச்சனை வகையை தேர்வு செய்யுங்கள்:'
                      : 'Choose the infrastructure issue affecting your area:'}
                  </p>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  {CATEGORIES.map((c) => {
                    const selected = category === c.key;
                    return (
                      <button
                        key={c.key}
                        type="button"
                        onClick={() => {
                          setCategory(c.key);
                          if (c.key === 'street_light') setPhotoUrl(PRESET_SAMPLE_PHOTOS[0].url);
                          if (c.key === 'water_supply') setPhotoUrl(PRESET_SAMPLE_PHOTOS[1].url);
                          if (c.key === 'road_pothole') setPhotoUrl(PRESET_SAMPLE_PHOTOS[2].url);
                          if (c.key === 'drainage') setPhotoUrl(PRESET_SAMPLE_PHOTOS[3].url);
                        }}
                        className={`p-3.5 rounded-2xl border text-left transition-all flex flex-col justify-between gap-2 ${
                          selected
                            ? 'border-forest-800 bg-sage-50 ring-2 ring-emerald-600/25 shadow-xs'
                            : 'border-sage-200 bg-white hover:bg-sage-50/70'
                        }`}
                      >
                        <div className="flex items-center justify-between w-full">
                          <span
                            className={`w-9 h-9 rounded-xl flex items-center justify-center ${
                              selected
                                ? 'bg-forest-800 text-limeaccent-400'
                                : 'bg-sage-100 text-forest-800'
                            }`}
                          >
                            {c.icon}
                          </span>
                          {selected ? (
                            <span className="w-5 h-5 rounded-full bg-emerald-600 text-white flex items-center justify-center">
                              <Check className="w-3 h-3" />
                            </span>
                          ) : c.isHazard ? (
                            <span className="text-[10px] font-bold text-rose-700 bg-rose-50 border border-rose-200 px-2 py-0.5 rounded-md">
                              {language === 'ta' ? 'அவசரம்' : 'Priority'}
                            </span>
                          ) : null}
                        </div>
                        <div>
                          <h4 className="text-xs sm:text-sm font-bold text-sage-900 leading-tight">
                            {language === 'ta' ? c.labelTa : c.labelEn}
                          </h4>
                          <p className="text-[11px] text-sage-500 truncate mt-0.5">
                            {language === 'ta' ? c.descTa : c.descEn}
                          </p>
                        </div>
                      </button>
                    );
                  })}
                </div>

                <div className="pt-2 flex justify-end">
                  <button
                    type="button"
                    onClick={() => setCurrentStep(2)}
                    className="bg-forest-800 hover:bg-forest-700 text-white font-bold px-6 py-2.5 rounded-xl text-xs sm:text-sm flex items-center gap-2 transition-colors"
                  >
                    <span>{language === 'ta' ? 'அடுத்த படி' : 'Continue'}</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            )}

            {/* Step 2: Location */}
            {currentStep === 2 && (
              <div className="space-y-4">
                <div>
                  <h3 className="text-sm sm:text-base font-bold text-sage-900">
                    {language === 'ta' ? 'படி 2 — பிரச்சனை எங்கே உள்ளது?' : 'Step 2 — Pinpoint Location'}
                  </h3>
                  <p className="text-xs text-sage-500 mt-0.5">
                    {language === 'ta'
                      ? 'GPS மூலம் உங்கள் இருப்பிடத்தை எடுக்கலாம் அல்லது தெரு பெயரை உள்ளிடலாம்.'
                      : 'Capture GPS coordinates or specify street and village landmark.'}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={handleCaptureGPS}
                  disabled={isLocating}
                  className="w-full bg-emerald-600 hover:bg-emerald-700 text-white font-bold p-3.5 rounded-xl text-xs sm:text-sm shadow-sm flex items-center justify-center gap-2 transition-colors"
                >
                  {isLocating ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <MapPin className="w-4 h-4 text-limeaccent-300" />
                  )}
                  <span>
                    {isLocating
                      ? language === 'ta'
                        ? 'GPS இருப்பிடம் எடுக்கப்படுகிறது...'
                        : 'Acquiring GPS Coordinates...'
                      : language === 'ta'
                      ? 'எனது தற்போதைய GPS இருப்பிடத்தை பயன்படுத்து'
                      : 'Use My Current GPS Location'}
                  </span>
                </button>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                  <div className="sm:col-span-2">
                    <label className="font-semibold text-sage-700 block mb-1">
                      {language === 'ta' ? 'தெரு / அடையாளம்:' : 'Street / Landmark'}
                    </label>
                    <input
                      type="text"
                      value={address}
                      onChange={(e) => setAddress(e.target.value)}
                      placeholder="e.g., Near Mariamman Temple, East Street"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-sage-200 focus:ring-2 focus:ring-emerald-600/30 focus:outline-none bg-sage-50 font-medium text-sage-900"
                    />
                  </div>
                  <div>
                    <label className="font-semibold text-sage-700 block mb-1">
                      {language === 'ta' ? 'கிராமம்' : 'Village'}
                    </label>
                    <input
                      type="text"
                      value={village}
                      onChange={(e) => setVillage(e.target.value)}
                      className="w-full px-3.5 py-2 rounded-xl border border-sage-200 focus:ring-2 focus:ring-emerald-600/30 focus:outline-none bg-sage-50 font-medium text-sage-900"
                    />
                  </div>
                  <div>
                    <label className="font-semibold text-sage-700 block mb-1">
                      {language === 'ta' ? 'மாவட்டம்' : 'District'}
                    </label>
                    <input
                      type="text"
                      value={district}
                      onChange={(e) => setDistrict(e.target.value)}
                      className="w-full px-3.5 py-2 rounded-xl border border-sage-200 focus:ring-2 focus:ring-emerald-600/30 focus:outline-none bg-sage-50 font-medium text-sage-900"
                    />
                  </div>
                </div>

                <div className="p-3.5 bg-sage-50 rounded-xl border border-sage-200 text-xs flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <MapPin className="w-4 h-4 text-emerald-600 flex-shrink-0" />
                    <span className="font-semibold text-sage-900 truncate">
                      {address}, {village}, {district}
                    </span>
                  </div>
                  <span className="font-mono text-[11px] bg-white px-2 py-0.5 rounded-md border border-sage-200 text-forest-800 flex-shrink-0">
                    {lat}, {lng}
                  </span>
                </div>

                <div className="pt-2 flex justify-between">
                  <button
                    type="button"
                    onClick={() => setCurrentStep(1)}
                    className="px-4 py-2 text-xs font-semibold text-sage-600 hover:text-forest-800 rounded-xl flex items-center gap-1"
                  >
                    <ArrowLeft className="w-4 h-4" />
                    <span>{language === 'ta' ? 'பின்செல்க' : 'Back'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setCurrentStep(3)}
                    className="bg-forest-800 hover:bg-forest-700 text-white font-bold px-6 py-2.5 rounded-xl text-xs sm:text-sm flex items-center gap-2"
                  >
                    <span>{language === 'ta' ? 'அடுத்த படி' : 'Continue'}</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            )}

            {/* Step 3: Photo Upload (with Drag & Drop) */}
            {currentStep === 3 && (
              <div className="space-y-4">
                <div>
                  <h3 className="text-sm sm:text-base font-bold text-sage-900">
                    {language === 'ta' ? 'படி 3 — புகைப்படம் சேர்க்க' : 'Step 3 — Upload Photo Evidence'}
                  </h3>
                  <p className="text-xs text-sage-500 mt-0.5">
                    {language === 'ta'
                      ? 'படத்தை இங்கே இழுத்து விடவும் அல்லது கேமராவில் படம் எடுக்கவும்.'
                      : 'Drag and drop a photo here, capture from camera, or choose a sample.'}
                  </p>
                </div>

                <div
                  onDragOver={(e) => {
                    e.preventDefault();
                    setIsDraggingOver(true);
                  }}
                  onDragLeave={() => setIsDraggingOver(false)}
                  onDrop={handleDrop}
                  className={`p-4 rounded-2xl border-2 border-dashed transition-colors space-y-3 ${
                    isDraggingOver
                      ? 'border-emerald-600 bg-emerald-50/70'
                      : 'border-sage-300 bg-sage-50/60'
                  }`}
                >
                  <div className="relative h-44 rounded-xl overflow-hidden border border-sage-200 bg-forest-950 flex items-center justify-center">
                    <img
                      src={photoUrl}
                      alt="Complaint preview"
                      onError={(e) => {
                        e.currentTarget.src = FALLBACK_CIVIC_IMAGE;
                      }}
                      className="w-full h-full object-cover"
                    />
                    <span className="absolute top-2.5 right-2.5 bg-forest-800/90 text-limeaccent-400 text-[11px] font-bold px-2.5 py-1 rounded-lg border border-forest-600">
                      {customPhotoName ? customPhotoName : 'Photo Ready'}
                    </span>
                  </div>

                  <div className="flex flex-col sm:flex-row gap-2">
                    <label className="flex-1 bg-forest-800 hover:bg-forest-700 text-white font-bold p-3 rounded-xl text-xs flex items-center justify-center gap-2 cursor-pointer transition-colors">
                      <UploadCloud className="w-4 h-4 text-limeaccent-400" />
                      <span>
                        {language === 'ta'
                          ? 'படம் தேர்வு செய்ய / Drag & Drop'
                          : 'Drop Image or Browse / Camera'}
                      </span>
                      <input
                        type="file"
                        accept="image/*"
                        capture="environment"
                        onChange={handleComplaintFileUpload}
                        className="hidden"
                      />
                    </label>
                  </div>

                  <div className="flex items-center gap-2 overflow-x-auto pt-1">
                    <span className="text-[11px] text-sage-500 font-semibold flex-shrink-0">
                      {language === 'ta' ? 'மாதிரி:' : 'Presets:'}
                    </span>
                    {PRESET_SAMPLE_PHOTOS.map((p, i) => (
                      <button
                        type="button"
                        key={i}
                        onClick={() => {
                          setPhotoUrl(p.url);
                          setCustomPhotoName(null);
                        }}
                        className={`w-11 h-11 rounded-lg overflow-hidden border-2 flex-shrink-0 transition-all ${
                          photoUrl === p.url && !customPhotoName
                            ? 'border-emerald-600 scale-105'
                            : 'border-sage-200 opacity-70 hover:opacity-100'
                        }`}
                      >
                        <img src={p.url} alt={p.label} className="w-full h-full object-cover" />
                      </button>
                    ))}
                  </div>
                </div>

                <div className="pt-2 flex justify-between">
                  <button
                    type="button"
                    onClick={() => setCurrentStep(2)}
                    className="px-4 py-2 text-xs font-semibold text-sage-600 hover:text-forest-800 rounded-xl flex items-center gap-1"
                  >
                    <ArrowLeft className="w-4 h-4" />
                    <span>{language === 'ta' ? 'பின்செல்க' : 'Back'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setCurrentStep(4)}
                    className="bg-forest-800 hover:bg-forest-700 text-white font-bold px-6 py-2.5 rounded-xl text-xs sm:text-sm flex items-center gap-2"
                  >
                    <span>{language === 'ta' ? 'அடுத்த படி' : 'Continue'}</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            )}

            {/* Step 4: Describe */}
            {currentStep === 4 && (
              <div className="space-y-4">
                <div>
                  <h3 className="text-sm sm:text-base font-bold text-sage-900">
                    {language === 'ta' ? 'படி 4 — பிரச்சனையை விவரியுங்கள்' : 'Step 4 — Describe the Issue'}
                  </h3>
                  <p className="text-xs text-sage-500 mt-0.5">
                    {language === 'ta'
                      ? 'சுருக்கமான தலைப்பு மற்றும் விபரத்தை எழுதுங்கள் அல்லது குரல் மூலம் பதிவு செய்யுங்கள்.'
                      : 'Provide a concise summary or use voice dictation.'}
                  </p>
                </div>

                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <label className="text-xs font-semibold text-sage-700">
                      {language === 'ta' ? 'புகார் தலைப்பு & குறிப்பு:' : 'Issue Summary'}
                    </label>
                    <button
                      type="button"
                      onClick={handleVoiceRecordSimulation}
                      className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition-all ${
                        isVoiceRecording
                          ? 'bg-rose-600 text-white animate-pulse'
                          : 'bg-sage-100 text-forest-800 hover:bg-sage-200 border border-sage-200'
                      }`}
                    >
                      <Mic className="w-3.5 h-3.5" />
                      <span>
                        {isVoiceRecording
                          ? language === 'ta'
                            ? 'பேசவும்...'
                            : 'Listening...'
                          : language === 'ta'
                          ? 'குரல் குறிப்பு'
                          : 'Voice Note'}
                      </span>
                    </button>
                  </div>

                  <input
                    type="text"
                    placeholder={
                      language === 'ta'
                        ? 'எ.கா: கோவில் அருகே தெரு விளக்கு எரியவில்லை'
                        : 'Short headline (e.g., Street light flickering near temple)'
                    }
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    className="w-full px-3.5 py-2.5 text-xs sm:text-sm rounded-xl border border-sage-200 focus:ring-2 focus:ring-emerald-600/30 focus:outline-none bg-sage-50 font-medium"
                  />

                  <textarea
                    rows={3}
                    placeholder={
                      language === 'ta'
                        ? 'கூடுதல் விபரம் (விருப்பம்)...'
                        : 'Additional details (severity, affected households, safety impact)...'
                    }
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    className="w-full p-3.5 text-xs sm:text-sm rounded-xl border border-sage-200 focus:ring-2 focus:ring-emerald-600/30 focus:outline-none bg-sage-50 font-medium"
                  />
                </div>

                <div className="pt-2 flex justify-between">
                  <button
                    type="button"
                    onClick={() => setCurrentStep(3)}
                    className="px-4 py-2 text-xs font-semibold text-sage-600 hover:text-forest-800 rounded-xl flex items-center gap-1"
                  >
                    <ArrowLeft className="w-4 h-4" />
                    <span>{language === 'ta' ? 'பின்செல்க' : 'Back'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setCurrentStep(5)}
                    className="bg-forest-800 hover:bg-forest-700 text-white font-bold px-6 py-2.5 rounded-xl text-xs sm:text-sm flex items-center gap-2"
                  >
                    <span>{language === 'ta' ? 'சரிபார்க்க' : 'Review Summary'}</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            )}

            {/* Step 5: Review & Submit */}
            {currentStep === 5 && (
              <div className="space-y-4">
                <div>
                  <h3 className="text-sm sm:text-base font-bold text-sage-900">
                    {language === 'ta' ? 'படி 5 — சரிபார்த்து சமர்ப்பியுங்கள்' : 'Step 5 — Review & Submit'}
                  </h3>
                  <p className="text-xs text-sage-500 mt-0.5">
                    {language === 'ta'
                      ? 'விபரங்களை சரிபார்த்து புகாரை பதிவு செய்யவும்.'
                      : 'Verify your geo-tagged complaint details before submitting.'}
                  </p>
                </div>

                <div className="p-4 bg-sage-50 rounded-2xl border border-sage-200 space-y-3 text-xs">
                  <div className="flex justify-between items-center border-b border-sage-200 pb-2">
                    <span className="text-sage-500">{language === 'ta' ? 'வகை:' : 'Category:'}</span>
                    <span className="font-bold text-forest-800">
                      {language === 'ta' ? currentCategoryObj.labelTa : currentCategoryObj.labelEn}
                    </span>
                  </div>
                  <div className="flex justify-between items-center border-b border-sage-200 pb-2">
                    <span className="text-sage-500">{language === 'ta' ? 'AI முன்னுரிமை:' : 'AI Priority:'}</span>
                    <span className="font-bold uppercase text-amber-800 bg-amber-50 border border-amber-200 px-2 py-0.5 rounded-md">
                      {aiSeverity.severity}
                    </span>
                  </div>
                  <div className="flex justify-between items-center border-b border-sage-200 pb-2">
                    <span className="text-sage-500">{language === 'ta' ? 'இருப்பிடம்:' : 'Location:'}</span>
                    <span className="font-semibold text-sage-900 truncate max-w-[240px]">
                      {address}, {village}
                    </span>
                  </div>
                  <div className="space-y-1">
                    <span className="text-sage-500 block">{language === 'ta' ? 'விளக்கம்:' : 'Summary:'}</span>
                    <p className="font-semibold text-sage-900 bg-white p-2.5 rounded-xl border border-sage-200">
                      {title.trim() || `${currentCategoryObj.labelEn} Issue at ${address}`}
                    </p>
                  </div>
                </div>

                <div className="pt-2 flex justify-between items-center">
                  <button
                    type="button"
                    onClick={() => setCurrentStep(4)}
                    className="px-4 py-2 text-xs font-semibold text-sage-600 hover:text-forest-800 rounded-xl flex items-center gap-1"
                  >
                    <ArrowLeft className="w-4 h-4" />
                    <span>{language === 'ta' ? 'பின்செல்க' : 'Back'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={handleSubmit}
                    className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold px-7 py-3 rounded-xl text-xs sm:text-sm shadow-sm flex items-center gap-2 transition-colors"
                  >
                    <CheckCircle2 className="w-4 h-4" />
                    <span>{language === 'ta' ? 'புகாரை பதிவு செய்' : 'Submit Complaint'}</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
