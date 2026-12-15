import { Buffer } from 'node:buffer';
import sharp from 'sharp';
import type { DiseaseDiagnosis, DiseasePredictionStatus } from '../types';

const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
const MAX_REQUEST_BYTES = 7 * 1024 * 1024;
const MAX_IMAGE_PIXELS = 20_000_000;
const MIN_IMAGE_EDGE = 128;
const MODEL_UNCERTAIN_MESSAGE =
  'Unable to identify the disease reliably. Please upload a clearer image or consult an agricultural expert.';
const INVALID_LEAF_MESSAGE = 'Invalid Image – Please upload a valid plant leaf image.';
const STATUS_WARNINGS_TAMIL: Record<DiseasePredictionStatus, string> = {
  invalid_image: 'தவறான படம். சரியான தாவர இலையின் படத்தை பதிவேற்றவும்.',
  low_quality: 'படம் மங்கலாகவோ இருட்டாகவோ உள்ளது. தெளிவான இலையின் படத்தை மீண்டும் எடுக்கவும்.',
  unsupported_crop: 'இந்தப் பயிருக்கு நம்பகமான மதிப்பீடு கிடைக்கவில்லை. வேளாண் நிபுணரை அணுகவும்.',
  uncertain: 'நோயை நம்பகமாக அடையாளம் காண முடியவில்லை. தெளிவான படத்தை பதிவேற்றவும் அல்லது வேளாண் நிபுணரை அணுகவும்.',
  healthy: 'காணக்கூடிய நோய் அறிகுறிகள் இல்லை. இதனால் பயிர் நோயற்றது என்று உறுதியாகக் கூற முடியாது.',
  disease_detected: 'இது AI மதிப்பீடு மட்டுமே; உறுதியான நோயறிதல் அல்ல. சிகிச்சைக்கு முன் வேளாண் நிபுணரை அணுகவும்.',
};

const SUPPORTED_CROPS: Record<string, { en: string; ta: string }> = {
  rice: { en: 'Rice', ta: 'நெல்' },
  tomato: { en: 'Tomato', ta: 'தக்காளி' },
  potato: { en: 'Potato', ta: 'உருளைக்கிழங்கு' },
  cotton: { en: 'Cotton', ta: 'பருத்தி' },
  chilli: { en: 'Chilli', ta: 'மிளகாய்' },
  brinjal: { en: 'Brinjal', ta: 'கத்தரிக்காய்' },
  okra: { en: 'Okra', ta: 'வெண்டைக்காய்' },
  onion: { en: 'Onion', ta: 'வெங்காயம்' },
  cucumber: { en: 'Cucumber / Gourd', ta: 'வெள்ளரி / பூசணி வகை' },
  cabbage: { en: 'Cabbage / Cauliflower', ta: 'முட்டைக்கோஸ் / காலிஃபிளவர்' },
  banana: { en: 'Banana', ta: 'வாழை' },
  turmeric: { en: 'Turmeric', ta: 'மஞ்சள்' },
  sugarcane: { en: 'Sugarcane', ta: 'கரும்பு' },
  spinach: { en: 'Leafy greens', ta: 'கீரை வகைகள்' },
};

const DISEASE_CONFIDENCE_ENV = 'RURALFIX_MIN_DISEASE_CONFIDENCE';
const CROP_CONFIDENCE_ENV = 'RURALFIX_MIN_CROP_CONFIDENCE';

type ImagePreparation =
  | { status: 'ready'; base64: string }
  | { status: 'invalid_image'; message: string }
  | { status: 'low_quality'; message: string };

interface ModelPrediction {
  isLeaf: boolean;
  imageClear: boolean;
  cropCode: string;
  cropConfidence: number;
  healthStatus: 'healthy' | 'disease' | 'uncertain';
  diseaseName: string;
  diseaseNameTamil: string;
  scientificName: string;
  diseaseType: 'fungal' | 'bacterial' | 'viral' | 'pest_damage' | 'deficiency' | 'unknown';
  diseaseConfidence: number;
  severity: 'mild' | 'moderate' | 'severe' | 'unknown';
  symptoms: string[];
  symptomsTamil: string[];
  possibleCauses: string[];
  possibleCausesTamil: string[];
  prevention: string[];
  preventionTamil: string[];
  nonChemicalPractices: string[];
  nonChemicalPracticesTamil: string[];
}

export class ImageRequestError extends Error {
  readonly statusCode: number;

  constructor(
    message: string,
    statusCode: number
  ) {
    super(message);
    this.name = 'ImageRequestError';
    this.statusCode = statusCode;
  }
}

export class PlantModelUnavailableError extends Error {
  constructor() {
    super('Plant disease AI is not configured. Set GEMINI_API_KEY on the server to enable diagnosis.');
    this.name = 'PlantModelUnavailableError';
  }
}

export class PlantModelResponseError extends Error {
  readonly statusCode: number;

  constructor(message: string, statusCode = 502) {
    super(message);
    this.name = 'PlantModelResponseError';
    this.statusCode = statusCode;
  }
}

function getThreshold(name: string, defaultValue: number): number {
  const configured = process.env[name];
  if (configured === undefined || configured.trim() === '') return defaultValue;

  const threshold = Number(configured);
  if (!Number.isFinite(threshold) || threshold <= 0 || threshold > 1) {
    throw new Error(`${name} must be a number greater than 0 and no greater than 1.`);
  }
  return threshold;
}

function getBlurThreshold(): number {
  const configured = process.env.RURALFIX_MIN_LAPLACIAN_VARIANCE;
  if (configured === undefined || configured.trim() === '') return 8;

  const threshold = Number(configured);
  if (!Number.isFinite(threshold) || threshold < 0 || threshold > 100_000) {
    throw new Error('RURALFIX_MIN_LAPLACIAN_VARIANCE must be between 0 and 100000.');
  }
  return threshold;
}

function laplacianVariance(pixels: Buffer, width: number, height: number, channels: number): number {
  let sum = 0;
  let sumSquared = 0;
  let samples = 0;

  for (let y = 1; y < height - 1; y += 1) {
    for (let x = 1; x < width - 1; x += 1) {
      const offset = y * width * channels + x * channels;
      const left = pixels[offset - channels];
      const right = pixels[offset + channels];
      const above = pixels[offset - width * channels];
      const below = pixels[offset + width * channels];
      const laplacian = 4 * pixels[offset] - left - right - above - below;
      sum += laplacian;
      sumSquared += laplacian * laplacian;
      samples += 1;
    }
  }

  if (samples === 0) return 0;
  const mean = sum / samples;
  return Math.max(0, sumSquared / samples - mean * mean);
}

export async function preparePlantImage(image: unknown): Promise<ImagePreparation> {
  if (typeof image !== 'string') {
    throw new ImageRequestError('An image data URL is required.', 400);
  }

  const dataUrlMatch = /^data:(image\/(?:jpeg|png|webp));base64,([A-Za-z0-9+/]+={0,2})$/i.exec(image);
  if (!dataUrlMatch) {
    throw new ImageRequestError('Upload a valid JPEG, PNG, or WebP image.', 415);
  }

  const mimeType = dataUrlMatch[1].toLowerCase();
  const encoded = dataUrlMatch[2];
  const estimatedBytes = Math.floor((encoded.length * 3) / 4) - (encoded.endsWith('==') ? 2 : encoded.endsWith('=') ? 1 : 0);
  if (estimatedBytes > MAX_IMAGE_BYTES) {
    throw new ImageRequestError('Image must be 5 MB or smaller.', 413);
  }

  const imageBuffer = Buffer.from(encoded, 'base64');
  if (
    imageBuffer.length < 16 ||
    imageBuffer.length > MAX_IMAGE_BYTES ||
    imageBuffer.toString('base64').replace(/=+$/, '') !== encoded.replace(/=+$/, '')
  ) {
    return { status: 'invalid_image', message: 'The image file is corrupted or could not be decoded.' };
  }

  let metadata: sharp.Metadata;
  try {
    metadata = await sharp(imageBuffer, {
      failOn: 'error',
      limitInputPixels: MAX_IMAGE_PIXELS,
      animated: false,
    }).metadata();
  } catch {
    return { status: 'invalid_image', message: 'The image file is corrupted or could not be decoded.' };
  }

  const matchingFormats: Record<string, string> = {
    'image/jpeg': 'jpeg',
    'image/png': 'png',
    'image/webp': 'webp',
  };
  if (!metadata.width || !metadata.height || matchingFormats[mimeType] !== metadata.format) {
    return { status: 'invalid_image', message: 'The image file is corrupted or its file type does not match.' };
  }
  if (metadata.width < MIN_IMAGE_EDGE || metadata.height < MIN_IMAGE_EDGE) {
    return { status: 'low_quality', message: 'Image resolution is too low. Upload a clear, close-up leaf photo.' };
  }
  if (metadata.width * metadata.height > MAX_IMAGE_PIXELS) {
    throw new ImageRequestError('Image dimensions exceed the 20-megapixel limit.', 413);
  }

  const { data: grayPixels, info } = await sharp(imageBuffer, {
    failOn: 'error',
    limitInputPixels: MAX_IMAGE_PIXELS,
  })
    .rotate()
    .resize(128, 128, { fit: 'inside', withoutEnlargement: true })
    .greyscale()
    .raw()
    .toBuffer({ resolveWithObject: true });

  const meanBrightness = grayPixels.reduce((sum, pixel) => sum + pixel, 0) / grayPixels.length;
  if (meanBrightness < 12 || meanBrightness > 248) {
    return { status: 'low_quality', message: 'Image is too dark or overexposed. Retake it in natural daylight.' };
  }

  const blurScore = laplacianVariance(grayPixels, info.width, info.height, info.channels);
  if (blurScore < getBlurThreshold()) {
    return { status: 'low_quality', message: 'Image appears blurry. Upload a sharper, focused leaf photo.' };
  }

  const normalized = await sharp(imageBuffer, {
    failOn: 'error',
    limitInputPixels: MAX_IMAGE_PIXELS,
  })
    .rotate()
    .resize({ width: 1600, height: 1600, fit: 'inside', withoutEnlargement: true })
    .jpeg({ quality: 85 })
    .toBuffer();

  return { status: 'ready', base64: normalized.toString('base64') };
}

function isStringArray(value: unknown): value is string[] {
  return (
    Array.isArray(value) &&
    value.length <= 8 &&
    value.every((item) => typeof item === 'string' && item.trim().length > 0 && item.length <= 400)
  );
}

function isModelPrediction(value: unknown): value is ModelPrediction {
  if (!value || typeof value !== 'object') return false;
  const prediction = value as Record<string, unknown>;
  return (
    typeof prediction.isLeaf === 'boolean' &&
    typeof prediction.imageClear === 'boolean' &&
    typeof prediction.cropCode === 'string' &&
    typeof prediction.cropConfidence === 'number' &&
    Number.isFinite(prediction.cropConfidence) &&
    typeof prediction.healthStatus === 'string' &&
    ['healthy', 'disease', 'uncertain'].includes(prediction.healthStatus) &&
    typeof prediction.diseaseName === 'string' &&
    typeof prediction.diseaseNameTamil === 'string' &&
    typeof prediction.scientificName === 'string' &&
    typeof prediction.diseaseType === 'string' &&
    ['fungal', 'bacterial', 'viral', 'pest_damage', 'deficiency', 'unknown'].includes(prediction.diseaseType) &&
    typeof prediction.diseaseConfidence === 'number' &&
    Number.isFinite(prediction.diseaseConfidence) &&
    typeof prediction.severity === 'string' &&
    ['mild', 'moderate', 'severe', 'unknown'].includes(prediction.severity) &&
    isStringArray(prediction.symptoms) &&
    isStringArray(prediction.symptomsTamil) &&
    isStringArray(prediction.possibleCauses) &&
    isStringArray(prediction.possibleCausesTamil) &&
    isStringArray(prediction.prevention) &&
    isStringArray(prediction.preventionTamil) &&
    isStringArray(prediction.nonChemicalPractices) &&
    isStringArray(prediction.nonChemicalPracticesTamil)
  );
}

function hasUnsafeChemicalAdvice(items: string[]): boolean {
  return items.some((item) =>
    /\b(pesticide|insecticide|fungicide|herbicide|chemical|active ingredient|dosage|dose|spray)\b|பூச்சிக்கொல்லி|பூஞ்சைக்கொல்லி|மருந்து தெளி/i.test(
      item
    )
  );
}

function makeBaseDiagnosis(
  status: DiseasePredictionStatus,
  image: string,
  warningMessage: string
): DiseaseDiagnosis {
  return {
    id: `PLANT-${Date.now()}`,
    crop: 'Unknown',
    cropTamil: 'அடையாளம் தெரியவில்லை',
    cropConfidence: null,
    diseaseName: 'Diagnosis unavailable',
    diseaseNameTamil: 'நோயறிதல் கிடைக்கவில்லை',
    confidence: null,
    diseaseType: undefined,
    pathogenName: undefined,
    severity: null,
    severityTamil: null,
    symptoms: [],
    symptomsTamil: [],
    causes: [],
    causesTamil: [],
    prevention: [],
    preventionTamil: [],
    immediateActions: [],
    immediateActionsTamil: [],
    organicTreatment: [],
    organicTreatmentTamil: [],
    chemicalTreatment: [],
    chemicalTreatmentTamil: [],
    image,
    isPlantOrVegetable: null,
    isLeaf: null,
    isClear: false,
    predictionStatus: status,
    engineType: 'gemini_vision_ai',
    aiModelUsed: process.env.GEMINI_VISION_MODEL || 'gemini-2.5-flash',
    confidenceDisclaimer: 'Model-reported confidence is not a validated accuracy measure.',
    warningMessage,
    warningMessageTamil: STATUS_WARNINGS_TAMIL[status],
  };
}

function unavailableLeafDiagnosis(image: string, message: string): DiseaseDiagnosis {
  return {
    ...makeBaseDiagnosis('invalid_image', image, message),
    diseaseName: INVALID_LEAF_MESSAGE,
    diseaseNameTamil: 'தவறான படம் – சரியான தாவர இலையின் படத்தை பதிவேற்றவும்.',
    isPlantOrVegetable: false,
    isLeaf: false,
    isClear: true,
  };
}

function unsuitableImageDiagnosis(
  status: 'invalid_image' | 'low_quality',
  message: string
): DiseaseDiagnosis {
  return {
    ...makeBaseDiagnosis(status, '', message),
    diseaseName: status === 'invalid_image' ? 'Invalid or corrupted image' : 'Image quality is insufficient',
    diseaseNameTamil: status === 'invalid_image' ? 'தவறான அல்லது சேதமடைந்த படம்' : 'படத்தின் தரம் போதுமானதாக இல்லை',
    isPlantOrVegetable: null,
    isLeaf: null,
    isClear: false,
  };
}

function uncertainDiagnosis(image: string, warning: string, status: DiseasePredictionStatus): DiseaseDiagnosis {
  return {
    ...makeBaseDiagnosis(status, image, warning),
    diseaseName: 'Unable to identify the disease reliably',
    diseaseNameTamil: 'நோயை நம்பகமாக அடையாளம் காண முடியவில்லை',
    severity: null,
    severityTamil: null,
    immediateActions: ['Upload a sharper, close-up image or consult an agricultural expert.'],
    immediateActionsTamil: ['தெளிவான நெருக்கமான படத்தை பதிவேற்றவும் அல்லது வேளாண் நிபுணரை அணுகவும்.'],
  };
}

function getModelPrompt(cropHint?: string): string {
  const cropList = Object.keys(SUPPORTED_CROPS).join(', ');
  return `You are a cautious agricultural image triage assistant. Inspect the uploaded image itself; never infer a crop or disease from its filename or the user hint.
First determine whether the main subject is a plant LEAF. A fruit, crop field, person, animal, tool, or other object is not a leaf. Reject non-leaf images.
Then judge image clarity, identify the crop only if visually supported, and assess visible symptoms. Supported crop codes: ${cropList}. Use "unsupported" for other known crops and "unknown" when crop identity is uncertain.
Return uncertain when evidence is insufficient. Do not invent a disease, pathogen, symptom, severity, or confidence. Use healthStatus "healthy" only when a clear supported leaf has no visible disease symptoms; "disease" only for visible, recognizable symptoms; otherwise "uncertain".
The confidence fields are your subjective estimates from 0 to 1, NOT calibrated probabilities or validated accuracy. Severity must be "unknown" unless you have clear visual evidence. Do not give pesticide, chemical, dosage, or spray advice. Recommendations must be low-risk cultural practices and state that diagnosis requires expert confirmation.
${cropHint ? `The user suggests crop "${cropHint}". Treat this only as a hint and reject it if the image does not support it.` : ''}
Return only JSON matching the supplied schema. Use concise, evidence-based descriptions in English and natural Tamil.`;
}

function modelSchema() {
  return {
    type: 'OBJECT',
    properties: {
      isLeaf: { type: 'BOOLEAN' },
      imageClear: { type: 'BOOLEAN' },
      cropCode: { type: 'STRING', enum: [...Object.keys(SUPPORTED_CROPS), 'unsupported', 'unknown'] },
      cropConfidence: { type: 'NUMBER' },
      healthStatus: { type: 'STRING', enum: ['healthy', 'disease', 'uncertain'] },
      diseaseName: { type: 'STRING' },
      diseaseNameTamil: { type: 'STRING' },
      scientificName: { type: 'STRING' },
      diseaseType: { type: 'STRING', enum: ['fungal', 'bacterial', 'viral', 'pest_damage', 'deficiency', 'unknown'] },
      diseaseConfidence: { type: 'NUMBER' },
      severity: { type: 'STRING', enum: ['mild', 'moderate', 'severe', 'unknown'] },
      symptoms: { type: 'ARRAY', items: { type: 'STRING' } },
      symptomsTamil: { type: 'ARRAY', items: { type: 'STRING' } },
      possibleCauses: { type: 'ARRAY', items: { type: 'STRING' } },
      possibleCausesTamil: { type: 'ARRAY', items: { type: 'STRING' } },
      prevention: { type: 'ARRAY', items: { type: 'STRING' } },
      preventionTamil: { type: 'ARRAY', items: { type: 'STRING' } },
      nonChemicalPractices: { type: 'ARRAY', items: { type: 'STRING' } },
      nonChemicalPracticesTamil: { type: 'ARRAY', items: { type: 'STRING' } },
    },
    required: [
      'isLeaf',
      'imageClear',
      'cropCode',
      'cropConfidence',
      'healthStatus',
      'diseaseName',
      'diseaseNameTamil',
      'scientificName',
      'diseaseType',
      'diseaseConfidence',
      'severity',
      'symptoms',
      'symptomsTamil',
      'possibleCauses',
      'possibleCausesTamil',
      'prevention',
      'preventionTamil',
      'nonChemicalPractices',
      'nonChemicalPracticesTamil',
    ],
  };
}

function getModelUrl(): string {
  const model = process.env.GEMINI_VISION_MODEL || 'gemini-2.5-flash';
  if (!/^[a-zA-Z0-9._-]+$/.test(model)) {
    throw new Error('GEMINI_VISION_MODEL contains invalid characters.');
  }
  return `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`;
}

async function requestModelPrediction(
  imageBase64: string,
  cropHint: string | undefined,
  apiKey: string,
  fetcher: typeof fetch
): Promise<ModelPrediction> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 30_000);
  try {
    const response = await fetcher(getModelUrl(), {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-goog-api-key': apiKey,
      },
      body: JSON.stringify({
        contents: [
          {
            parts: [
              { text: getModelPrompt(cropHint) },
              { inline_data: { mime_type: 'image/jpeg', data: imageBase64 } },
            ],
          },
        ],
        generationConfig: {
          responseMimeType: 'application/json',
          responseSchema: modelSchema(),
          temperature: 0,
        },
      }),
      signal: controller.signal,
    });

    if (!response.ok) {
      if (response.status === 401 || response.status === 403) {
        throw new PlantModelResponseError(
          'The configured Gemini API key is invalid or lacks access to the selected model.',
          502
        );
      }
      if (response.status === 429) {
        throw new PlantModelResponseError(
          'The Gemini API rate limit was reached. Please wait and try again.',
          429
        );
      }
      if (response.status >= 500) {
        throw new PlantModelResponseError(
          'The Gemini vision service is temporarily unavailable.',
          503
        );
      }
      throw new PlantModelResponseError(
        `Plant vision provider returned HTTP ${response.status}.`,
        response.status
      );
    }

    const payload: unknown = await response.json();
    const text =
      payload &&
      typeof payload === 'object' &&
      'candidates' in payload &&
      Array.isArray(payload.candidates) &&
      payload.candidates[0] &&
      typeof payload.candidates[0] === 'object' &&
      'content' in payload.candidates[0] &&
      payload.candidates[0].content &&
      typeof payload.candidates[0].content === 'object' &&
      'parts' in payload.candidates[0].content &&
      Array.isArray(payload.candidates[0].content.parts) &&
      payload.candidates[0].content.parts[0] &&
      typeof payload.candidates[0].content.parts[0] === 'object' &&
      'text' in payload.candidates[0].content.parts[0] &&
      typeof payload.candidates[0].content.parts[0].text === 'string'
        ? payload.candidates[0].content.parts[0].text
        : null;

    if (!text) throw new PlantModelResponseError('Plant vision provider returned no prediction.');

    let parsed: unknown;
    try {
      parsed = JSON.parse(text);
    } catch {
      throw new PlantModelResponseError('Plant vision provider returned malformed JSON.');
    }

    if (!isModelPrediction(parsed)) {
      throw new PlantModelResponseError('Plant vision provider returned an invalid prediction schema.');
    }
    if (
      parsed.cropConfidence < 0 ||
      parsed.cropConfidence > 1 ||
      parsed.diseaseConfidence < 0 ||
      parsed.diseaseConfidence > 1
    ) {
      throw new PlantModelResponseError('Plant vision provider returned out-of-range confidence values.');
    }
    return parsed;
  } catch (error) {
    if (error instanceof PlantModelResponseError) throw error;
    if (controller.signal.aborted) {
      throw new PlantModelResponseError('Plant vision provider timed out after 30 seconds.');
    }
    throw new PlantModelResponseError('Could not reach the configured plant vision provider.');
  } finally {
    clearTimeout(timeout);
  }
}

function mapPrediction(
  prediction: ModelPrediction,
  image: string,
  modelName: string
): DiseaseDiagnosis {
  if (!prediction.isLeaf) {
    return {
      ...unavailableLeafDiagnosis(image, INVALID_LEAF_MESSAGE),
      aiModelUsed: modelName,
    };
  }

  if (!prediction.imageClear) {
    return uncertainDiagnosis(
      image,
      'Image is blurry, dark, or unsuitable. Please upload a clearer plant-leaf photo.',
      'low_quality'
    );
  }

  const crop = SUPPORTED_CROPS[prediction.cropCode];
  if (!crop || prediction.cropConfidence < getThreshold(CROP_CONFIDENCE_ENV, 0.75)) {
    return {
      ...uncertainDiagnosis(
        image,
        'Crop identity is uncertain or unsupported. Please confirm the crop with an agricultural expert.',
        prediction.cropCode === 'unsupported' ? 'unsupported_crop' : 'uncertain'
      ),
      isPlantOrVegetable: true,
      isLeaf: true,
      isClear: true,
      crop: prediction.cropCode === 'unsupported' ? 'Unsupported crop' : 'Unknown crop',
      cropTamil: prediction.cropCode === 'unsupported' ? 'ஆதரிக்கப்படாத பயிர்' : 'பயிர் அடையாளம் தெரியவில்லை',
      cropConfidence: prediction.cropConfidence,
    };
  }

  const base = {
    ...makeBaseDiagnosis('uncertain', image, MODEL_UNCERTAIN_MESSAGE),
    crop: crop.en,
    cropTamil: crop.ta,
    cropConfidence: prediction.cropConfidence,
    isPlantOrVegetable: true,
    isLeaf: true,
    isClear: true,
    aiModelUsed: process.env.GEMINI_VISION_MODEL || 'gemini-2.5-flash',
  };

  if (prediction.healthStatus === 'healthy') {
    if (prediction.diseaseConfidence < getThreshold(DISEASE_CONFIDENCE_ENV, 0.8)) {
      return {
        ...base,
        ...uncertainDiagnosis(image, MODEL_UNCERTAIN_MESSAGE, 'uncertain'),
        crop: crop.en,
        cropTamil: crop.ta,
        cropConfidence: prediction.cropConfidence,
        isPlantOrVegetable: true,
        isLeaf: true,
        isClear: true,
      };
    }

    return {
      ...base,
      predictionStatus: 'healthy',
      diseaseName: 'No visible disease detected',
      diseaseNameTamil: 'நோய் அறிகுறிகள் தென்படவில்லை',
      confidence: Math.round(prediction.diseaseConfidence * 1000) / 10,
      severity: null,
      severityTamil: null,
      symptoms: prediction.symptoms,
      symptomsTamil: prediction.symptomsTamil,
      warningMessage: 'No visible symptoms were identified. This does not guarantee the plant is disease-free.',
      warningMessageTamil: 'காணக்கூடிய அறிகுறிகள் இல்லை. இதனால் பயிர் நோயற்றது என்று உறுதியாகக் கூற முடியாது.',
    };
  }

  if (
    prediction.healthStatus !== 'disease' ||
    prediction.diseaseType === 'unknown' ||
    prediction.diseaseName.trim().length === 0 ||
    prediction.diseaseNameTamil.trim().length === 0 ||
    prediction.symptoms.length === 0 ||
    prediction.symptomsTamil.length === 0 ||
    prediction.diseaseConfidence < getThreshold(DISEASE_CONFIDENCE_ENV, 0.8)
  ) {
    return {
      ...base,
      ...uncertainDiagnosis(image, MODEL_UNCERTAIN_MESSAGE, 'uncertain'),
      crop: crop.en,
      cropTamil: crop.ta,
      cropConfidence: prediction.cropConfidence,
      isPlantOrVegetable: true,
      isLeaf: true,
      isClear: true,
    };
  }

  const recommendationLists = [
    prediction.possibleCauses,
    prediction.prevention,
    prediction.nonChemicalPractices,
  ];
  if (recommendationLists.some(hasUnsafeChemicalAdvice)) {
    throw new PlantModelResponseError(
      'Prediction withheld because the generated guidance included unverified chemical advice.'
    );
  }

  const severityTamil: Record<
    'mild' | 'moderate' | 'severe',
    'லேசானது' | 'மிதமானது' | 'தீவிரமானது'
  > = {
    mild: 'லேசானது',
    moderate: 'மிதமானது',
    severe: 'தீவிரமானது',
  };
  return {
    ...base,
    predictionStatus: 'disease_detected',
    diseaseName: prediction.diseaseName,
    diseaseNameTamil: prediction.diseaseNameTamil,
    pathogenName: prediction.scientificName || undefined,
    diseaseType: prediction.diseaseType,
    confidence: Math.round(prediction.diseaseConfidence * 1000) / 10,
    severity: prediction.severity === 'unknown' ? null : prediction.severity,
    severityTamil: prediction.severity === 'unknown' ? null : severityTamil[prediction.severity],
    severityExplanation: 'AI-generated visual assessment; confirm with an agricultural expert.',
    severityExplanationTamil: 'AI பட மதிப்பீடு; வேளாண் நிபுணரிடம் உறுதிப்படுத்தவும்.',
    symptoms: prediction.symptoms,
    symptomsTamil: prediction.symptomsTamil,
    causes: prediction.possibleCauses,
    causesTamil: prediction.possibleCausesTamil,
    prevention: prediction.prevention,
    preventionTamil: prediction.preventionTamil,
    immediateActions: prediction.nonChemicalPractices,
    immediateActionsTamil: prediction.nonChemicalPracticesTamil,
    organicTreatment: prediction.nonChemicalPractices,
    organicTreatmentTamil: prediction.nonChemicalPracticesTamil,
    chemicalTreatment: [],
    chemicalTreatmentTamil: [],
    warningMessage:
      'AI assessment only—not a confirmed diagnosis. Verify with a local agricultural expert before treatment.',
    warningMessageTamil:
      'இது AI மதிப்பீடு மட்டுமே; உறுதியான நோயறிதல் அல்ல. சிகிச்சைக்கு முன் உள்ளூர் வேளாண் நிபுணரிடம் உறுதிப்படுத்தவும்.',
  };
}

export async function analyzePlantImage(
  image: unknown,
  cropHint: unknown,
  options: { apiKey?: string; fetcher?: typeof fetch } = {}
): Promise<DiseaseDiagnosis> {
  const preparation = await preparePlantImage(image);
  if (preparation.status === 'invalid_image') {
    return unsuitableImageDiagnosis('invalid_image', preparation.message);
  }
  if (preparation.status === 'low_quality') {
    return unsuitableImageDiagnosis('low_quality', preparation.message);
  }

  const apiKey =
    options.apiKey ||
    process.env.GEMINI_API_KEY;
  if (!apiKey?.trim()) throw new PlantModelUnavailableError();

  const hint = typeof cropHint === 'string' ? cropHint.trim().slice(0, 80) : undefined;
  const modelName = process.env.GEMINI_VISION_MODEL || 'gemini-2.5-flash';
  const prediction = await requestModelPrediction(
    preparation.base64,
    hint,
    apiKey.trim(),
    options.fetcher || fetch
  );
  return mapPrediction(prediction, '', modelName);
}

export function getMaxRequestBytes(): number {
  return MAX_REQUEST_BYTES;
}
