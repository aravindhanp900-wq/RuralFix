# RuralFix frontend

The frontend is a Next.js 15 App Router application. Pages, layouts, and the existing same-origin API routes live under `src/app`; shared UI, context, service, utility, style, and type modules are grouped under `src/`.

## Run

From the repository root:

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). Create `frontend/.env.local` from the root `.env.example` and fill in the Firebase web configuration. Set the server-only `GEMINI_API_KEY` there to enable the disease-assessment endpoint. If the provider is not configured, the endpoint returns an unavailable error rather than a fabricated local prediction.

Production commands:

```bash
npm run build
npm run start
```

The `/api/*` endpoints are Next.js Route Handlers and use relative same-origin URLs, so the browser does not need a separate API base URL or CORS configuration.

Run disease pipeline tests from the repository root with `npm test`. The current model confidence gates have not been calibrated against an independent agricultural test dataset; see [../docs/ARCHITECTURE.md](../docs/ARCHITECTURE.md).

## Voice features

The global navbar provides a voice assistant and voice navigation. Speech recognition uses the browser Web Speech API (`SpeechRecognition` or `webkitSpeechRecognition`); browsers without it can still use the assistant's text input. Speech output uses `speechSynthesis` and selects a matching Tamil or English voice when available. Voice gender and naturalness cannot be guaranteed from browser metadata, and no paid cloud TTS provider or API key is configured. Microphone access requires browser permission and a secure context (HTTPS, or localhost).

Voice questions use the same-origin `/api/chat` handler and the existing deterministic AgroBot service; this is not a live generative AI service. Dashboard briefings read complaint counts and the farmer profile available in app state. Live weather and mandi feeds are not connected, so the assistant explicitly says their current values cannot be confirmed.
