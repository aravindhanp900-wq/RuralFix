'use client';

import React, { useState, useRef } from 'react';
import { useApp } from '../../../context/AppContext';
import { DiseaseDiagnosis } from '../../../types';
import { SkeletonCard } from '../../../components/ui/SkeletonCard';
import {
  Stethoscope,
  UploadCloud,
  Camera,
  Volume2,
  VolumeX,
  AlertTriangle,
  Leaf,
  CheckCircle2,
  RefreshCw,
  HelpCircle,
  Eye,
  AlertCircle,
  Shield,
  FileCheck,
  Sparkles,
  Activity,
  Layers,
  XCircle,
  Info,
} from 'lucide-react';

export default function DiseaseDetectPage() {
  const { language, speakText, isSpeaking, stopSpeaking } = useApp();

  const [currentImage, setCurrentImage] = useState<string | null>(null);
  const [uploadedImageName, setUploadedImageName] = useState<string | null>(null);
  const [isDraggingOver, setIsDraggingOver] = useState(false);
  const [isScanning, setIsScanning] = useState(false);
  const [diagnosisResult, setDiagnosisResult] = useState<DiseaseDiagnosis | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [cropHint, setCropHint] = useState<string>('');

  const scanIdRef = useRef<number>(0);
  const abortControllerRef = useRef<AbortController | null>(null);

  const getLocalizedError = (code: string | undefined, message: string) => {
    if (language === 'ta') {
      if (code === 'MODEL_UNAVAILABLE') {
        return 'சர்வரில் GEMINI_API_KEY அமைக்கப்படவில்லை. உரையறிவாளரைச் செயல்படுத்த பக்க நிர்வாகி Vercel Environment Variables-இல் விருப்பத்தைச் சேர்க்க வேண்டும்.';
      }
      if (code === 'MODEL_AUTH_ERROR') {
        return 'Gemini API விசை தவறானது அல்லது தேர்ந்தெடுக்கப்பட்ட மாதிரிக்கு அணுகல் இல்லை. சர்வர் அமைப்புகளை சரிபார்க்கவும்.';
      }
      if (code === 'MODEL_RATE_LIMIT') {
        return 'Gemini API கோரிக்கை வரம்பு எட்டப்பட்டது. சிறிது நேரம் கழித்து மீண்டும் முயற்சிக்கவும்.';
      }
      if (code === 'MODEL_RESPONSE_ERROR') {
        return 'AI சேவையிலிருந்து சரியான முடிவு கிடைக்கவில்லை. தெளிவான படத்துடன் மீண்டும் முயற்சிக்கவும்.';
      }
      if (message.includes('5 MB') || message.includes('MB') || message.includes('JPEG')) {
        return 'JPEG, PNG அல்லது WebP படத்தை 5 MB அல்லது அதற்குக் குறைவாக பதிவேற்றவும்.';
      }
      return message;
    }

    if (code === 'MODEL_UNAVAILABLE') {
      return 'Gemini AI is not configured on the server. Configure GEMINI_API_KEY in Vercel Environment Variables, then redeploy.';
    }
    if (code === 'MODEL_AUTH_ERROR') {
      return 'The Gemini API key is invalid or lacks access to the selected model. Verify the server configuration.';
    }
    if (code === 'MODEL_RATE_LIMIT') {
      return 'Gemini API rate limit reached. Please wait and try again.';
    }
    if (code === 'MODEL_RESPONSE_ERROR') {
      return 'The AI service could not return a valid result. Please retry with a clearer image.';
    }
    return message;
  };

  const performImageAnalysis = async (imageSrc: string, userHint?: string) => {
    if (abortControllerRef.current) abortControllerRef.current.abort();
    const abortController = new AbortController();
    abortControllerRef.current = abortController;

    const currentScanId = ++scanIdRef.current;
    setIsScanning(true);
    setDiagnosisResult(null);
    setErrorMessage(null);

    try {
      const response = await fetch('/api/disease', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: abortController.signal,
        body: JSON.stringify({
          image: imageSrc,
          cropHint: userHint || cropHint || undefined,
        }),
      });

      if (!response.ok) {
        const errJson = await response.json().catch(() => ({}));
        const err = new Error(getLocalizedError(errJson.code, errJson.error || `Server error (${response.status})`)) as Error & { code?: string };
        err.code = errJson.code;
        throw err;
      }

      const data = await response.json();
      if (currentScanId === scanIdRef.current) {
        if (data.success && data.diagnosis) setDiagnosisResult(data.diagnosis);
        else setErrorMessage(getLocalizedError(data.code, data.error || 'Could not analyze image.'));
      }
    } catch (err: any) {
      if (err.name === 'AbortError') return;
      if (currentScanId === scanIdRef.current) {
        setErrorMessage(err.message || 'Failed to connect to image analysis service.');
      }
    } finally {
      if (currentScanId === scanIdRef.current) setIsScanning(false);
    }
  };

  const processFile = (file: File) => {
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      setErrorMessage(language === 'ta'
        ? 'JPEG, PNG அல்லது WebP படத்தை பதிவேற்றவும்.'
        : 'Upload a JPEG, PNG, or WebP image.');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setErrorMessage(language === 'ta'
        ? 'படத்தின் அளவு 5 MB அல்லது அதற்குக் குறைவாக இருக்க வேண்டும்.'
        : 'Image must be 5 MB or smaller.');
      return;
    }

    setUploadedImageName(file.name);
    const reader = new FileReader();
    reader.onload = (event) => {
      if (typeof event.target?.result === 'string') {
        const base64Url = event.target.result as string;
        setCurrentImage(base64Url);
        performImageAnalysis(base64Url);
      }
    };
    reader.onerror = () => setErrorMessage('The selected image could not be read.');
    reader.readAsDataURL(file);
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) processFile(file);
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDraggingOver(false);
    const file = e.dataTransfer.files?.[0];
    if (file) processFile(file);
  };

  const handleReanalyze = () => {
    if (currentImage) {
      performImageAnalysis(currentImage, cropHint || undefined);
    }
  };

  const handleVoiceAdvisory = (forcedLang?: 'ta' | 'en') => {
    if (!diagnosisResult || !['healthy', 'disease_detected'].includes(diagnosisResult.predictionStatus || '')) return;
    if (isSpeaking && !forcedLang) {
      stopSpeaking();
      return;
    }
    const targetLang = forcedLang || language;
    const healthy = diagnosisResult.predictionStatus === 'healthy';
    const textToSpeak =
      targetLang === 'ta'
        ? diagnosisResult.audioSpeechTa ||
          (healthy
            ? `${diagnosisResult.cropTamil} பயிரில் காணக்கூடிய நோய் அறிகுறிகள் கண்டறியப்படவில்லை. இது பயிர் நோயற்றது என்பதற்கான உறுதி அல்ல.`
            : `${diagnosisResult.cropTamil} பயிரில் ${diagnosisResult.diseaseNameTamil} இருக்கலாம். இது உறுதியான நோயறிதல் அல்ல; சிகிச்சைக்கு முன் வேளாண் நிபுணரை அணுகவும்.`)
        : diagnosisResult.audioSpeechEn ||
          (healthy
            ? `No visible disease symptoms were identified on this ${diagnosisResult.crop} leaf. This does not guarantee the plant is disease-free.`
            : `Possible ${diagnosisResult.diseaseName} symptoms were identified on this ${diagnosisResult.crop} leaf. This is not a confirmed diagnosis; consult an agricultural expert before treatment.`);
    speakText(textToSpeak, targetLang);
  };

  return (
    <div className="space-y-6 pb-12">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-sage-200 pb-4">
        <div>
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-sage-100 border border-sage-200 text-forest-800 text-xs font-bold mb-1.5">
            <Stethoscope className="w-3.5 h-3.5 text-emerald-600" />
            <span>{language === 'ta' ? 'AI பயிர் & காய்கறி மருத்துவர்' : 'AI Plant Pathology Vision'}</span>
          </span>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-sage-900 tracking-tight">
            {language === 'ta'
              ? 'உண்மையான படப் பகுப்பாய்வு & நோய் கண்டறிதல்'
              : 'AI Crop Leaf Disease Detection'}
          </h1>
          <p className="text-xs sm:text-sm text-sage-500 mt-0.5">
            {language === 'ta'
              ? 'படத்தின் தரம், பயிர் அடையாளம் மற்றும் அறிகுறிகளை AI ஆய்வு செய்யும்.'
                : 'Upload a leaf image for image-quality checks, crop identification, and cautious AI disease triage.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 self-start sm:self-center">
          {diagnosisResult && ['healthy', 'disease_detected'].includes(diagnosisResult.predictionStatus || '') && (
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => handleVoiceAdvisory('ta')}
                className="px-3 py-2 rounded-xl text-xs font-bold bg-forest-800 hover:bg-forest-700 text-white flex items-center gap-1.5"
              >
                <Volume2 className="w-3.5 h-3.5 text-limeaccent-400" />
                <span>தமிழ் குரல்</span>
              </button>
              <button
                type="button"
                onClick={() => handleVoiceAdvisory('en')}
                className="px-3 py-2 rounded-xl text-xs font-bold bg-emerald-600 hover:bg-emerald-700 text-white flex items-center gap-1.5"
              >
                <Volume2 className="w-3.5 h-3.5" />
                <span>English Voice</span>
              </button>
              {isSpeaking && (
                <button
                  type="button"
                  onClick={stopSpeaking}
                  className="p-2 rounded-xl bg-rose-50 border border-rose-200 text-rose-700"
                  title="Stop voice"
                >
                  <VolumeX className="w-4 h-4" />
                </button>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Drag & Drop Upload Dropzone */}
      <div className="rf-card p-5 sm:p-6 space-y-5">
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setIsDraggingOver(true);
          }}
          onDragLeave={() => setIsDraggingOver(false)}
          onDrop={handleDrop}
          className={`rounded-3xl p-6 sm:p-8 border-2 border-dashed transition-all flex flex-col md:flex-row items-center justify-between gap-6 ${
            isDraggingOver
              ? 'border-limeaccent-400 bg-forest-800 text-white scale-[1.005]'
              : 'border-forest-700/40 rf-hero-gradient text-white'
          }`}
        >
          <div className="space-y-2.5 text-center md:text-left max-w-xl">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/10 border border-white/15 text-limeaccent-300 text-xs font-bold">
              <Camera className="w-3.5 h-3.5" />
              <span>{language === 'ta' ? 'நேரடி AI படப் பகுப்பாய்வு' : 'Drag & Drop Vision Scanner'}</span>
            </span>
            <h2 className="font-extrabold text-lg sm:text-xl">
              {language === 'ta'
                ? 'பயிர் அல்லது காய்கறி இலையின் படத்தை இங்கே விடவும்'
                : 'Drop Crop Leaf Photo Here or Capture with Camera'}
            </h2>
            <p className="text-xs text-sage-200 leading-relaxed">
              {uploadedImageName ? (
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-limeaccent-400/20 border border-limeaccent-400/40 text-limeaccent-300 font-bold">
                  <Sparkles className="w-3.5 h-3.5" />
                  {uploadedImageName}
                </span>
              ) : language === 'ta' ? (
                'தக்காளி, கத்தரி, மிளகாய், வெண்டை, உருளை, நெல், வாழை இலைகளின் தெளிவான படத்தை பதிவேற்றவும்.'
              ) : (
                'JPEG, PNG, and WebP supported. Only server-configured AI is used; uncertain results are not diagnosed.'
              )}
            </p>
          </div>

          <label className="flex items-center gap-2.5 bg-limeaccent-400 hover:bg-limeaccent-300 text-forest-900 font-extrabold px-6 py-3.5 rounded-2xl text-xs sm:text-sm shadow-sm cursor-pointer transition-all active:scale-95 flex-shrink-0">
            <UploadCloud className="w-5 h-5" />
            <span>{language === 'ta' ? 'படம் தேர்வு செய்ய' : 'Upload Leaf Photo'}</span>
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp"
              capture="environment"
              onChange={handleFileUpload}
              className="hidden"
            />
          </label>
        </div>

        {/* Crop Hint Selector */}
        <div className="flex flex-wrap items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-2 text-sage-600 font-medium">
            <Info className="w-4 h-4 text-emerald-600" />
            <span>
              {language === 'ta'
                ? 'பயிர் குறிப்பு (விருப்பம்):'
                : 'Optional crop hint (AI verifies it against the image):'}
            </span>
          </div>

          <select
            aria-label="Optional Crop Hint"
            value={cropHint}
            onChange={(e) => {
              setCropHint(e.target.value);
              if (currentImage) {
                performImageAnalysis(currentImage, e.target.value || undefined);
              }
            }}
            className="bg-sage-50 text-sage-900 text-xs font-semibold px-3.5 py-2 rounded-xl border border-sage-200 focus:outline-none focus:ring-2 focus:ring-emerald-600/30"
          >
            <option value="">Auto-Detect From Image</option>
            <option value="Tomato">Tomato (தக்காளி)</option>
            <option value="Brinjal">Brinjal / Eggplant (கத்தரிக்காய்)</option>
            <option value="Chilli">Chilli / Pepper (மிளகாய்)</option>
            <option value="Okra">Okra / Lady Finger (வெண்டைக்காய்)</option>
            <option value="Potato">Potato (உருளைக்கிழங்கு)</option>
            <option value="Onion">Onion & Shallots (வெங்காயம்)</option>
            <option value="Cucumber">Cucumber & Gourds (வெள்ளரி)</option>
            <option value="Cabbage">Cabbage & Cauliflower (முட்டைகோஸ்)</option>
            <option value="Paddy">Paddy / Rice (நெல் பயிர்)</option>
            <option value="Banana">Banana (வாழை)</option>
          </select>
        </div>

      </div>

      {/* Error */}
      {errorMessage && (
        <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-900 flex items-start gap-3 text-xs">
          <XCircle className="w-5 h-5 text-rose-600 flex-shrink-0 mt-0.5" />
          <div>
            <strong className="block text-sm font-bold">Analysis Error</strong>
            <p className="mt-0.5">{errorMessage}</p>
          </div>
        </div>
      )}

      {/* Results Workspace */}
      {currentImage ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Image Preview Column */}
          <div className="lg:col-span-5 space-y-4">
            <div className="rf-card p-5 space-y-4">
              <div className="flex justify-between items-center text-xs">
                <span className="font-bold text-sage-800 uppercase tracking-wider text-[11px] flex items-center gap-1.5">
                  <Activity className="w-3.5 h-3.5 text-emerald-600" />
                  <span>{language === 'ta' ? 'படம்' : 'Specimen Preview'}</span>
                </span>
                <span className="text-forest-800 font-bold bg-sage-100 border border-sage-200 px-2.5 py-0.5 rounded-full text-[10px]">
                  {diagnosisResult?.aiModelUsed || 'Vision AI'}
                </span>
              </div>

              <div className="relative h-72 sm:h-80 rounded-2xl overflow-hidden border border-sage-200 bg-forest-950 flex items-center justify-center">
                <img
                  src={currentImage}
                  alt="Uploaded specimen"
                  className={`w-full h-full object-cover transition-opacity duration-300 ${
                    isScanning ? 'opacity-40' : 'opacity-100'
                  }`}
                />

                {isScanning && (
                  <div className="absolute inset-0 bg-forest-950/75 flex flex-col items-center justify-center">
                    <div className="absolute inset-x-4 h-0.5 bg-limeaccent-400 shadow-[0_0_12px_#B8E986] animate-scan-line" />
                    <div className="w-11 h-11 rounded-full border-4 border-limeaccent-400 border-t-transparent animate-spin mb-3" />
                    <span className="text-limeaccent-300 font-bold text-xs text-center px-4">
                      {language === 'ta'
                        ? 'AI இலை திசுக்களை ஆய்வு செய்கிறது...'
                        : 'Scanning leaf lesions & cellular patterns...'}
                    </span>
                  </div>
                )}

                {!isScanning && diagnosisResult?.predictionStatus === 'disease_detected' && (
                  <div
                    className="absolute border-2 border-dashed border-limeaccent-400 bg-limeaccent-400/10 rounded-xl pointer-events-none"
                    style={{ top: '18%', left: '18%', width: '64%', height: '64%' }}
                  >
                    <span className="absolute -top-6 left-0 bg-forest-800 text-limeaccent-400 text-[10px] font-bold px-2.5 py-0.5 rounded-md border border-forest-600">
                      AI-reviewed image
                    </span>
                  </div>
                )}
              </div>

              <button
                type="button"
                onClick={handleReanalyze}
                disabled={isScanning}
                className="w-full bg-forest-800 hover:bg-forest-700 disabled:opacity-60 text-white font-bold py-3 rounded-xl text-xs sm:text-sm flex items-center justify-center gap-2 transition-colors"
              >
                <RefreshCw className={`w-4 h-4 ${isScanning ? 'animate-spin' : ''}`} />
                <span>
                  {isScanning
                    ? language === 'ta'
                      ? 'ஆய்வு நடக்கிறது...'
                      : 'Analyzing...'
                    : language === 'ta'
                    ? 'மீண்டும் ஆய்வு செய்க'
                    : 'Re-analyze Specimen'}
                </span>
              </button>
            </div>

            {diagnosisResult && (
              <div className="rf-card p-4 space-y-2 text-xs">
                <div className="flex justify-between items-center border-b border-sage-100 pb-2">
                  <span className="text-sage-600 font-bold flex items-center gap-1.5">
                    <Layers className="w-3.5 h-3.5 text-emerald-600" />
                    Inference Engine
                  </span>
                  <span className="font-mono text-[11px] font-bold text-forest-800">
                    {diagnosisResult.aiModelUsed || 'Multimodal Vision'}
                  </span>
                </div>
                {diagnosisResult.warningMessage && (
                  <p className="text-[11px] text-sage-600 leading-relaxed">
                    {language === 'ta'
                      ? diagnosisResult.warningMessageTamil || diagnosisResult.warningMessage
                      : diagnosisResult.warningMessage}
                  </p>
                )}
              </div>
            )}
          </div>

          {/* Diagnosis Report Column */}
          <div className="lg:col-span-7 space-y-5">
            {isScanning ? (
              <div className="space-y-4">
                <SkeletonCard lines={4} />
                <SkeletonCard lines={3} />
              </div>
            ) : diagnosisResult ? (
              <div className="space-y-5">
                {diagnosisResult.predictionStatus === 'invalid_image' && diagnosisResult.isLeaf === false && (
                  <div className="p-6 rounded-2xl border border-rose-200 bg-rose-50 text-rose-950 space-y-2">
                    <div className="flex items-center gap-2 text-rose-700 font-bold text-base">
                      <AlertTriangle className="w-5 h-5" />
                      <h3>{language === 'ta' ? 'தவறான படம்' : 'Invalid Image'}</h3>
                    </div>
                    <p className="text-xs leading-relaxed">
                      Invalid Image – Please upload a valid plant leaf image.
                    </p>
                  </div>
                )}

                {diagnosisResult.predictionStatus === 'invalid_image' && diagnosisResult.isLeaf !== false && (
                  <div className="p-6 rounded-2xl border border-rose-200 bg-rose-50 text-rose-950 space-y-2">
                    <div className="flex items-center gap-2 text-rose-700 font-bold text-base">
                      <AlertTriangle className="w-5 h-5" />
                      <h3>{language === 'ta' ? 'படத்தைப் படிக்க முடியவில்லை' : 'Invalid or Corrupted Image'}</h3>
                    </div>
                    <p className="text-xs leading-relaxed">{diagnosisResult.warningMessage}</p>
                  </div>
                )}

                {diagnosisResult.predictionStatus === 'low_quality' && (
                  <div className="p-6 rounded-2xl border border-amber-200 bg-amber-50 text-amber-950 space-y-2">
                    <div className="flex items-center gap-2 text-amber-700 font-bold text-base">
                      <AlertCircle className="w-5 h-5" />
                      <h3>{language === 'ta' ? 'படம் மங்கலாக உள்ளது' : 'Image Too Blurry or Dark'}</h3>
                    </div>
                    <p className="text-xs leading-relaxed">{diagnosisResult.warningMessage}</p>
                  </div>
                )}

                {['uncertain', 'unsupported_crop'].includes(diagnosisResult.predictionStatus || '') && (
                  <div className="p-6 rounded-2xl border border-amber-200 bg-amber-50 text-amber-950 space-y-2">
                    <div className="flex items-center gap-2 text-amber-700 font-bold text-base">
                      <AlertCircle className="w-5 h-5" />
                      <h3>{language === 'ta' ? 'நம்பகமான முடிவு கிடைக்கவில்லை' : 'Uncertain Result'}</h3>
                    </div>
                    <p className="text-xs leading-relaxed">
                      {language === 'ta'
                        ? diagnosisResult.warningMessageTamil || diagnosisResult.warningMessage
                        : diagnosisResult.warningMessage}
                    </p>
                    <p className="text-xs font-semibold">
                      {language === 'ta' ? 'அடையாளம் காணப்பட்ட பயிர்: ' : 'Crop assessment: '}
                      {language === 'ta' ? diagnosisResult.cropTamil : diagnosisResult.crop}
                      {diagnosisResult.cropConfidence !== null && diagnosisResult.cropConfidence !== undefined
                        ? ` (${Math.round(diagnosisResult.cropConfidence * 100)}% model-reported)`
                        : ''}
                    </p>
                  </div>
                )}

                {['healthy', 'disease_detected'].includes(diagnosisResult.predictionStatus || '') && (
                  <>
                    {/* Summary & Confidence Score */}
                    <div className="rf-card p-6 space-y-4">
                      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-sage-100 pb-4">
                        <div>
                          <span className="text-[10px] uppercase font-bold text-sage-400 block">
                            {language === 'ta' ? 'கண்டறியப்பட்ட பயிர்' : 'Identified Crop'}
                          </span>
                          <h3 className="font-extrabold text-lg text-sage-900">
                            {language === 'ta' ? diagnosisResult.cropTamil : diagnosisResult.crop}
                          </h3>
                        </div>

                        <span
                          className={`text-xs font-bold px-3 py-1 rounded-full border flex items-center gap-1.5 ${
                            diagnosisResult.predictionStatus === 'healthy'
                              ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                              : 'bg-rose-50 text-rose-800 border-rose-200'
                          }`}
                        >
                          {diagnosisResult.predictionStatus === 'healthy' ? (
                            <>
                              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                              <span>{language === 'ta' ? 'காணக்கூடிய நோய் இல்லை' : 'No Visible Disease'}</span>
                            </>
                          ) : (
                            <>
                              <AlertTriangle className="w-3.5 h-3.5 text-rose-600" />
                              <span>{language === 'ta' ? 'நோய் அறிகுறி இருக்கலாம்' : 'Possible Disease Detected'}</span>
                            </>
                          )}
                        </span>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div className="p-4 rounded-2xl bg-sage-50 border border-sage-200 space-y-1">
                          <span className="text-[10px] uppercase font-bold text-sage-400 block">
                            {language === 'ta' ? 'நோய் / நிலை' : 'Diagnosis'}
                          </span>
                          <h2 className="text-base font-extrabold text-forest-800">
                            {language === 'ta'
                              ? diagnosisResult.diseaseNameTamil
                              : diagnosisResult.diseaseName}
                          </h2>
                          {diagnosisResult.pathogenName && (
                            <span className="text-[11px] font-medium text-emerald-700 italic block">
                              {diagnosisResult.pathogenName}
                            </span>
                          )}
                        </div>

                        <div className="p-4 rounded-2xl bg-sage-50 border border-sage-200 space-y-2.5">
                          <div className="flex justify-between items-center text-xs">
                            <span className="font-bold text-sage-500 uppercase text-[10px]">
                              {language === 'ta' ? 'மாதிரி கூறும் நம்பிக்கை' : 'Model-reported confidence'}
                            </span>
                            <span className="font-extrabold text-emerald-700 font-mono text-sm">
                              {diagnosisResult.confidence === null ? '—' : `${diagnosisResult.confidence}%`}
                            </span>
                          </div>
                          {diagnosisResult.confidence !== null && (
                            <div className="w-full h-2 bg-sage-200 rounded-full overflow-hidden">
                              <div
                                className="h-full bg-emerald-600 rounded-full transition-all duration-700"
                                style={{ width: `${diagnosisResult.confidence}%` }}
                              />
                            </div>
                          )}
                          <p className="text-[10px] text-sage-500">
                            {language === 'ta'
                              ? 'இது உறுதிப்படுத்தப்பட்ட துல்லிய மதிப்பெண் அல்ல.'
                              : diagnosisResult.confidenceDisclaimer}
                          </p>
                          {diagnosisResult.severity && (
                            <div className="flex justify-between items-center text-xs">
                              <span className="text-[10px] uppercase font-bold text-sage-500">
                                {language === 'ta' ? 'மதிப்பிடப்பட்ட தீவிரம்' : 'Estimated Severity'}
                              </span>
                              <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-md bg-amber-100 text-amber-800">
                                {language === 'ta'
                                  ? diagnosisResult.severityTamil
                                  : diagnosisResult.severity.toUpperCase()}
                              </span>
                            </div>
                          )}
                        </div>
                      </div>

                      {diagnosisResult.cropConfidence !== null && diagnosisResult.cropConfidence !== undefined && (
                        <p className="text-xs text-sage-600">
                          {language === 'ta' ? 'பயிர் அடையாள நம்பிக்கை: ' : 'Crop identification confidence: '}
                          {Math.round(diagnosisResult.cropConfidence * 100)}% (model-reported, not validated accuracy)
                        </p>
                      )}

                      <div className="p-3.5 rounded-xl bg-sage-50 border border-sage-200 text-xs text-sage-800">
                        <strong className="text-forest-800">
                          {language === 'ta' ? 'பகுப்பாய்வு சுருக்கம்: ' : 'Assessment: '}
                        </strong>
                        {language === 'ta'
                          ? diagnosisResult.warningMessageTamil || diagnosisResult.severityExplanationTamil
                          : diagnosisResult.warningMessage || diagnosisResult.severityExplanation}
                      </div>
                    </div>

                    {diagnosisResult.predictionStatus === 'healthy' ? (
                      <div className="rf-card p-5 space-y-2 text-sm text-sage-700">
                        <h3 className="font-bold text-sage-900">
                          {language === 'ta' ? 'கவனிக்க வேண்டியது' : 'Important'}
                        </h3>
                        <p>
                          {language === 'ta'
                            ? 'காணக்கூடிய நோய் அறிகுறிகள் கண்டறியப்படவில்லை. இது பயிர் நோயற்றது என்பதற்கான உறுதி அல்ல; அறிகுறிகள் தோன்றினால் வேளாண் நிபுணரை அணுகவும்.'
                            : 'No visible disease symptoms were identified. This does not guarantee the plant is disease-free. Consult an agricultural expert if symptoms appear.'}
                        </p>
                      </div>
                    ) : (
                      <>
                    {/* Symptoms & Causes */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                      <div className="rf-card p-5 space-y-3">
                        <h3 className="text-sm font-bold text-sage-900 flex items-center gap-2 border-b border-sage-100 pb-2.5">
                          <Eye className="w-4 h-4 text-emerald-600" />
                          <span>{language === 'ta' ? 'இலை அறிகுறிகள்' : 'Symptoms Observed'}</span>
                        </h3>
                        <ul className="space-y-2 text-xs text-sage-700">
                          {(language === 'ta'
                            ? diagnosisResult.symptomsTamil
                            : diagnosisResult.symptoms
                          ).map((sym, idx) => (
                            <li key={idx} className="p-2.5 rounded-xl bg-sage-50 border border-sage-200 leading-relaxed">
                              {sym}
                            </li>
                          ))}
                        </ul>
                      </div>

                      <div className="rf-card p-5 space-y-3">
                        <h3 className="text-sm font-bold text-sage-900 flex items-center gap-2 border-b border-sage-100 pb-2.5">
                          <HelpCircle className="w-4 h-4 text-amber-600" />
                          <span>{language === 'ta' ? 'நோய்க்கான காரணங்கள்' : 'Root Causes'}</span>
                        </h3>
                        <ul className="space-y-2 text-xs text-sage-700">
                          {(diagnosisResult.causes || []).map((cause, idx) => (
                            <li key={idx} className="p-2.5 rounded-xl bg-sage-50 border border-sage-200 leading-relaxed">
                              {language === 'ta' && diagnosisResult.causesTamil
                                ? diagnosisResult.causesTamil[idx]
                                : cause}
                            </li>
                          ))}
                        </ul>
                      </div>
                    </div>

                    {/* Non-chemical agricultural practices */}
                    <div className="rf-card p-6 space-y-5">
                      <h3 className="text-base font-bold text-sage-900 border-b border-sage-100 pb-3">
                        {language === 'ta'
                          ? 'பாதுகாப்பான வேளாண் நடைமுறைகள்'
                          : 'Non-chemical Agricultural Practices'}
                      </h3>

                      <div className="space-y-2.5">
                        <div className="flex items-center gap-2 text-xs font-bold text-emerald-800 bg-emerald-50 px-3 py-2 rounded-xl border border-emerald-200">
                          <Leaf className="w-4 h-4 text-emerald-600" />
                          <span>
                            {language === 'ta'
                              ? 'பரிந்துரைக்கப்பட்ட நடைமுறைகள்'
                              : 'Suggested Practices'}
                          </span>
                        </div>
                        <div className="space-y-2 text-xs">
                          {(language === 'ta'
                            ? diagnosisResult.organicTreatmentTamil
                            : diagnosisResult.organicTreatment
                          ).map((treat, idx) => (
                            <div
                              key={idx}
                              className="p-3 rounded-xl bg-sage-50 border border-sage-200 text-sage-800 flex items-start gap-2.5"
                            >
                              <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0 mt-0.5" />
                              <span className="leading-relaxed font-medium">{treat}</span>
                            </div>
                          ))}
                        </div>
                      </div>

                    </div>

                    {/* Prevention & Action Plan */}
                    <div className="rf-card p-6 space-y-3">
                      <h3 className="text-sm font-bold text-sage-900 flex items-center gap-2 border-b border-sage-100 pb-2.5">
                        <Shield className="w-4 h-4 text-emerald-600" />
                        <span>
                          {language === 'ta'
                            ? 'தடுப்பு மற்றும் நிபுணர் ஆலோசனை'
                            : 'Prevention & Expert Review'}
                        </span>
                      </h3>
                      <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs text-sage-700">
                        {(language === 'ta'
                          ? diagnosisResult.preventionTamil
                          : diagnosisResult.prevention
                        ).map((prev, idx) => (
                          <li key={idx} className="p-3 rounded-xl bg-sage-50 border border-sage-200 leading-relaxed">
                            {prev}
                          </li>
                        ))}
                      </ul>
                      <p className="text-xs text-amber-800">
                        {language === 'ta'
                          ? 'இது உறுதிப்படுத்தப்பட்ட நோயறிதல் அல்ல. சிகிச்சைக்கு முன் உள்ளூர் வேளாண் நிபுணரை அணுகவும்.'
                          : 'This is not a confirmed diagnosis. Consult a local agricultural expert before treatment.'}
                      </p>
                    </div>

                    {/* Action Plan Footer */}
                    <div className="rf-hero-gradient rounded-3xl p-6 text-white space-y-4">
                      <div className="flex items-center gap-2 border-b border-white/15 pb-3">
                        <FileCheck className="w-5 h-5 text-limeaccent-400" />
                        <h3 className="text-sm font-bold uppercase tracking-wider">
                          {language === 'ta' ? 'விவசாயி செயல் திட்டம்' : 'Farmer Action Plan'}
                        </h3>
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                        <div className="p-3.5 rounded-2xl bg-white/10 border border-white/15">
                          <span className="text-limeaccent-300 text-[10px] font-bold uppercase block">
                            {language === 'ta' ? 'உடனடி செயல்' : 'Immediate Step'}
                          </span>
                          <p className="mt-1 text-white/95 leading-snug">
                            {language === 'ta' && diagnosisResult.immediateActionsTamil
                              ? diagnosisResult.immediateActionsTamil[0]
                              : diagnosisResult.immediateActions?.[0] ||
                                'Isolate infected plant parts.'}
                          </p>
                        </div>
                        <div className="p-3.5 rounded-2xl bg-white/10 border border-white/15">
                          <span className="text-limeaccent-300 text-[10px] font-bold uppercase block">
                            {language === 'ta' ? 'பரிந்துரைத்த தீர்வு' : 'Primary Control'}
                          </span>
                          <p className="mt-1 text-white/95 leading-snug">
                            {language === 'ta' && diagnosisResult.organicTreatmentTamil?.[0]
                              ? diagnosisResult.organicTreatmentTamil[0]
                              : diagnosisResult.organicTreatment?.[0] ||
                                (language === 'ta'
                                  ? 'சிகிச்சைக்கு முன் வேளாண் நிபுணரை அணுகவும்.'
                                  : 'Consult an agricultural expert before treatment.')}
                          </p>
                        </div>
                      </div>
                    </div>
                      </>
                    )}
                  </>
                )}
              </div>
            ) : null}
          </div>
        </div>
      ) : (
        <div className="rf-card p-10 text-center space-y-3">
          <div className="w-14 h-14 rounded-2xl bg-sage-100 text-forest-800 flex items-center justify-center mx-auto border border-sage-200">
            <Stethoscope className="w-6 h-6 text-emerald-600" />
          </div>
          <h3 className="font-bold text-base text-sage-900">
            {language === 'ta'
              ? 'பயிர் அல்லது காய்கறி படத்தை பதிவேற்ற தயார்'
              : 'Ready for AI Leaf Diagnosis'}
          </h3>
          <p className="text-xs text-sage-500 max-w-md mx-auto leading-relaxed">
            {language === 'ta'
              ? 'மேலே உள்ள பகுப்பாய்வு பெட்டியில் தெளிவான இலையின் படத்தை பதிவேற்றவும்.'
              : 'Upload a clear leaf photo for cautious AI assessment and Tamil/English voice instructions.'}
          </p>
        </div>
      )}

    </div>
  );
}
