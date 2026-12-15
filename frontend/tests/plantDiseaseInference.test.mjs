import assert from 'node:assert/strict';
import { after, test } from 'node:test';
import { readFile, rm, writeFile } from 'node:fs/promises';
import { fileURLToPath, pathToFileURL } from 'node:url';
import sharp from 'sharp';
import typescript from 'typescript';

const sourcePath = new URL('../src/services/plantDiseaseInference.ts', import.meta.url);
const compiledPath = fileURLToPath(new URL('.plantDiseaseInference.test-build.mjs', import.meta.url));
const source = await readFile(sourcePath, 'utf8');
const compiled = typescript.transpileModule(source, {
  compilerOptions: {
    module: typescript.ModuleKind.ESNext,
    target: typescript.ScriptTarget.ES2022,
  },
});
await writeFile(compiledPath, compiled.outputText);
after(() => rm(compiledPath, { force: true }));

const { analyzePlantImage, PlantModelResponseError } = await import(pathToFileURL(compiledPath).href);

async function createImage({ dark = false, blurred = false } = {}) {
  const width = 256;
  const height = 256;
  const pixels = Buffer.alloc(width * height * 3);

  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const value = dark ? 0 : (x * 23 + y * 67 + x * y) % 256;
      const offset = (y * width + x) * 3;
      pixels[offset] = value;
      pixels[offset + 1] = value;
      pixels[offset + 2] = value;
    }
  }

  const image = sharp(pixels, { raw: { width, height, channels: 3 } });
  if (blurred) image.blur(10);
  const buffer = await image.png().toBuffer();
  return `data:image/png;base64,${buffer.toString('base64')}`;
}

function modelPrediction(overrides = {}) {
  return {
    isLeaf: true,
    imageClear: true,
    cropCode: 'tomato',
    cropConfidence: 0.95,
    healthStatus: 'disease',
    diseaseName: 'Early blight',
    diseaseNameTamil: 'முன்கூட்டிய இலைக்கருகல் நோய்',
    scientificName: 'Alternaria solani',
    diseaseType: 'fungal',
    diseaseConfidence: 0.9,
    severity: 'moderate',
    symptoms: ['Concentric brown lesions'],
    symptomsTamil: ['வட்ட வடிவ பழுப்பு புள்ளிகள்'],
    possibleCauses: ['Fungal infection'],
    possibleCausesTamil: ['பூஞ்சை தொற்று'],
    prevention: ['Avoid overhead irrigation'],
    preventionTamil: ['மேலிருந்து நீர் பாய்ச்சுவதைத் தவிர்க்கவும்'],
    nonChemicalPractices: ['Remove affected leaves'],
    nonChemicalPracticesTamil: ['பாதிக்கப்பட்ட இலைகளை அகற்றவும்'],
    ...overrides,
  };
}

function providerFor(prediction) {
  return async () =>
    new Response(
      JSON.stringify({
        candidates: [{ content: { parts: [{ text: JSON.stringify(prediction) }] } }],
      }),
      { status: 200, headers: { 'Content-Type': 'application/json' } }
    );
}

test('rejects corrupted and MIME-mismatched image data before inference', async () => {
  const corrupted = await analyzePlantImage('data:image/png;base64,YWJjZGVmZ2hpamtsbW5vcA==', undefined);
  assert.equal(corrupted.predictionStatus, 'invalid_image');

  const png = await createImage();
  const mismatched = await analyzePlantImage(png.replace('image/png', 'image/jpeg'), undefined);
  assert.equal(mismatched.predictionStatus, 'invalid_image');
});

test('abstains on dark images without calling the model', async () => {
  const result = await analyzePlantImage(await createImage({ dark: true }), undefined, {
    apiKey: 'test-key',
    fetcher: () => assert.fail('provider should not be called for unsuitable images'),
  });
  assert.equal(result.predictionStatus, 'low_quality');
  assert.equal(result.confidence, null);
  assert.ok(result.warningMessageTamil);
});

test('abstains on blurred images without calling the model', async () => {
  const result = await analyzePlantImage(await createImage({ blurred: true }), undefined, {
    apiKey: 'test-key',
    fetcher: () => assert.fail('provider should not be called for unsuitable images'),
  });
  assert.equal(result.predictionStatus, 'low_quality');
});

test('rejects non-leaf provider classifications with the required message', async () => {
  const result = await analyzePlantImage(await createImage(), undefined, {
    apiKey: 'test-key',
    fetcher: providerFor(modelPrediction({ isLeaf: false })),
  });
  assert.equal(result.predictionStatus, 'invalid_image');
  assert.equal(result.diseaseName, 'Invalid Image – Please upload a valid plant leaf image.');
});

test('marks unsupported crops and low-confidence predictions as uncertain', async () => {
  const image = await createImage();
  const unsupported = await analyzePlantImage(
    image,
    undefined,
    {
      apiKey: 'test-key',
      fetcher: providerFor(modelPrediction({ cropCode: 'unsupported' })),
    }
  );
  assert.equal(unsupported.predictionStatus, 'unsupported_crop');

  const lowConfidence = await analyzePlantImage(
    image,
    undefined,
    {
      apiKey: 'test-key',
      fetcher: providerFor(modelPrediction({ diseaseConfidence: 0.5 })),
    }
  );
  assert.equal(lowConfidence.predictionStatus, 'uncertain');
  assert.deepEqual(lowConfidence.organicTreatment, []);
});

test('abstains on healthy labels below the configured confidence threshold', async () => {
  const result = await analyzePlantImage(
    await createImage(),
    undefined,
    {
      apiKey: 'test-key',
      fetcher: providerFor(modelPrediction({ healthStatus: 'healthy', diseaseConfidence: 0.5 })),
    }
  );
  assert.equal(result.predictionStatus, 'uncertain');
});

test('returns high-confidence disease results with no chemical advice', async () => {
  const result = await analyzePlantImage(await createImage(), undefined, {
    apiKey: 'test-key',
    fetcher: providerFor(modelPrediction()),
  });
  assert.equal(result.predictionStatus, 'disease_detected');
  assert.equal(result.diseaseNameTamil, 'முன்கூட்டிய இலைக்கருகல் நோய்');
  assert.equal(result.confidence, 90);
  assert.equal(result.severity, 'moderate');
  assert.deepEqual(result.chemicalTreatment, []);
});

test('rejects malformed provider output and disease labels without symptom evidence', async () => {
  await assert.rejects(
    analyzePlantImage(await createImage(), undefined, {
      apiKey: 'test-key',
      fetcher: async () =>
        new Response(JSON.stringify({ candidates: [{ content: { parts: [{ text: '{bad json' }] } }] })),
    }),
    PlantModelResponseError
  );

  const noSymptoms = await analyzePlantImage(
    await createImage(),
    undefined,
    {
      apiKey: 'test-key',
      fetcher: providerFor(modelPrediction({ symptoms: [], symptomsTamil: [] })),
    }
  );
  assert.equal(noSymptoms.predictionStatus, 'uncertain');
  assert.deepEqual(noSymptoms.organicTreatment, []);
});

test('returns structured provider errors for authentication and rate limits', async () => {
  await assert.rejects(
    analyzePlantImage(await createImage(), undefined, {
      apiKey: 'test-key',
      fetcher: async () => new Response('{}', { status: 401 }),
    }),
    (error) => error instanceof PlantModelResponseError &&
      error.message.includes('API key') &&
      error.statusCode === 502
  );

  await assert.rejects(
    analyzePlantImage(await createImage(), undefined, {
      apiKey: 'test-key',
      fetcher: async () => new Response('{}', { status: 429 }),
    }),
    (error) => error instanceof PlantModelResponseError &&
      error.message.includes('rate limit') &&
      error.statusCode === 429
  );
});
