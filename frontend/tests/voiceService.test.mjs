import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import test from 'node:test';
import ts from 'typescript';

const servicePath = fileURLToPath(new URL('../src/services/voiceService.ts', import.meta.url));
const source = readFileSync(servicePath, 'utf8');
const javascript = ts.transpile(source, {
  module: ts.ModuleKind.CommonJS,
  target: ts.ScriptTarget.ES2020,
});
const serviceModule = { exports: {} };
const require = createRequire(import.meta.url);
new Function('exports', 'require', 'module', '__filename', '__dirname', javascript)(
  serviceModule.exports,
  require,
  serviceModule,
  servicePath,
  path.dirname(servicePath)
);

const {
  createDashboardBriefing,
  cleanTextForSpeech,
  processVoiceCommand,
  selectBestVoice,
  splitSpeechText,
} = serviceModule.exports;

test('maps English and Tamil navigation phrases to existing routes', () => {
  const cases = [
    ['Go to dashboard', '/'],
    ['Open AI Leaf Doctor', '/agro/disease-detect'],
    ['Show farmer weather', '/agro'],
    ['Open mandi prices', '/agro/market'],
    ['Open government schemes', '/agro/schemes'],
    ['Report a problem', '/ruralfix'],
    ['Open help', '/ai-assistant'],
    ['முகப்பு பக்கத்திற்கு செல்', '/'],
    ['AI இலை மருத்துவரை திற', '/agro/disease-detect'],
    ['விவசாய வானிலையை காட்டு', '/agro'],
    ['மண்டி விலைகளை காட்டு', '/agro/market'],
    ['அரசு திட்டங்களை திற', '/agro/schemes'],
    ['புகார் பதிவு செய்', '/ruralfix'],
    ['உதவியை திற', '/ai-assistant'],
  ];

  for (const [phrase, route] of cases) {
    assert.equal(processVoiceCommand(phrase)?.route, route, phrase);
  }
  assert.equal(processVoiceCommand('go somewhere'), null);
});

test('prefers a recognizable female-named voice over a regional default', () => {
  const voices = [
    { name: 'Microsoft David', lang: 'en-IN' },
    { name: 'Microsoft Jenny', lang: 'en-US' },
  ];
  assert.equal(selectBestVoice(voices, 'en')?.name, 'Microsoft Jenny');
  assert.equal(
    selectBestVoice(
      [
        { name: 'Tamil voice', lang: 'ta-IN' },
        { name: 'Heera', lang: 'ta-IN' },
      ],
      'ta'
    )?.name,
    'Heera'
  );
});

test('cleans markup and keeps speech chunks within the configured limit', () => {
  assert.equal(cleanTextForSpeech('## Hello **farmer** <b>today</b>'), 'Hello farmer today');
  const chunks = splitSpeechText('A'.repeat(500));
  assert.deepEqual(chunks.map((chunk) => chunk.length), [220, 220, 60]);
  assert.deepEqual(splitSpeechText('word', 0), ['w', 'o', 'r', 'd']);
});

test('dashboard briefing reports available counts without claiming live weather or prices', () => {
  const briefing = createDashboardBriefing(
    [{ status: 'reported' }, { status: 'verified' }],
    'Rice',
    'en'
  );
  assert.match(briefing, /2 complaint records/);
  assert.match(briefing, /Rice as the primary crop/);
  assert.match(briefing, /Live weather and mandi feeds are not connected/);
});
