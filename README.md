# ALICE

**Every voice deserves to be heard.**

*AI Language & Inclusive Communication Experience*

---

## 1. Project Overview

**ALICE** is a responsive, mobile-first, voice-first multilingual communication web application built to bridge communication gaps. It provides two dedicated workspaces in a calm, high-contrast interface:

- **Accessible Communication**: Helps people with speech difficulties compose messages by typing, tapping categorized phrases or urgent shortcuts, using optional voice-to-text, showing large high-contrast text on screen, speaking aloud via browser speech synthesis, and optionally translating messages.
- **Travel & Translation**: Helps travellers and local speakers hold two-way conversations across English and Indian regional languages with speaker-direction switching, speech input/output, editable previews, and an offline fallback to send original messages.

ALICE starts immediately from source or Docker **without requiring any API keys or secrets**—only live AI translation requires a server-side `GEMINI_API_KEY`.

---

## 2. Problem Statement

Communication barriers affect both people who cannot speak (or experience situational/temporary speech loss) and travellers navigating regions with diverse scripts and languages. Existing tools are often fragmented, cluttered, inaccessible to screen readers or mobile keyboards, or completely unusable when internet connectivity or API credentials are unavailable.

ALICE unifies AAC (Augmentative and Alternative Communication) workflows and multilingual travel translation into a single accessible interface that gracefully degrades offline and keeps core communication usable at all times.

---

## 3. Target Users

- **People with speech or vocal disabilities**: Individuals needing a fast, dignified tap-or-type-to-speak tool with emergency shortcuts, large display cards for nearby listeners, and keyboard/screen-reader accessibility.
- **Travellers & commuters**: People navigating multilingual regions—especially across India—who need quick two-way conversations with local speakers.
- **Caregivers, medical responders & hosts**: Listeners reading high-contrast screen previews or replying in their own native language in Travel & Translation mode.

---

## 4. Features

- **Symbol-First Home Hub**: Calm visual launcher featuring `"Every voice deserves to be heard."`, 5 large mode cards (**Speak & Communicate**, **Sign to Text** experimental, **Travel & Translation**, **Quick Phrases**, **Emergency**), quick symbol phrases, and persistent 11-language selection.
- **Accessible Communication**:
  - **Visual Communication Builder** (`[ I ] + [ Need ] + [ Water ]` -> `"I need water."`) with add, remove, undo, clear, and live editable output.
  - Large message composer with character counter, Copy, and Clear controls.
  - High-contrast **Screen display preview** card for showing messages to someone nearby.
  - **Emergency shortcuts** (`Help me`, `Doctor`, `Call`, `Emergency`).
  - Searchable **Visual Phrasebook** with **6 India-focused categories** (**Basic Needs**, **Medical**, **Travel**, **Food**, **Everyday**, **Emergency**) and per-card **Speak** buttons (available offline).
  - Browser-native **Text-to-Speech (`Speak`, `Stop Speaking`, `Replay`, `Test Voice`)** with speech speed control (`Slow` / `Normal` / `Fast`), locale-aware voice matching (never substituting unrelated languages), and voice selector.
  - Optional **Speech-to-Text** voice dictation (`Start Listening` / `Stop Listening`) with duplicate-session protection and friendly error guidance.
  - Optional **Translate message** panel with language swap, editable output, copy-to-clipboard, and translation playback.
- **Sign to Text Camera (ISL & ASL · Isolated Sign Recognition)**:
  - Prominent selector between **🇮🇳 Indian Sign Language (ISL)** (default, 1 & 2 hands) and **🇺🇸 American Sign Language (ASL)** (1 hand), with separate recognition configurations and vocabularies.
  - Local browser-based 21-point 3D hand landmark extraction via **MediaPipe HandLandmarker** (`@mediapipe/tasks-vision`, WASM + `hand_landmarker.task` bundled locally).
  - Live hand detection status, recognition status, confidence meter, **Pause/Resume recognition**, `"Sign not recognized"` fallback for uncertain shapes, sentence builder (`Add word`, `Undo`, `Clear`, manual edit), and independent spoken output across all 11 languages.
- **Travel & Translation**:
  - Two-way conversation timeline with speaker toggle (`You` vs `Other`), `Switch direction`, and language swap.
  - `Preview translation`, `Translate & Send`, and offline/unconfigured fallback (`Send original only`).
  - Per-message `Speak` / `Stop` playback in the target language.
- **Theme & Accessibility**:
  - Persistent **Light & Dark** mode toggle with calm, accessible contrast tokens.
  - Skip-to-main-content link, semantic `<main>` landmarks, `aria-live` announcements, `focus-visible` outlines, 44px+ touch targets, text-scaling support, and mobile virtual-keyboard focus management.
  - Offline detection banner (`Offline mode`) and session-state preservation across refreshes.

---

## 5. Supported Languages

| Language | Native Name | Locale Code |
| --- | --- | --- |
| English | English | `en-IN` |
| Telugu | తెలుగు | `te-IN` |
| Hindi | हिन्दी | `hi-IN` |
| Tamil | தமிழ் | `ta-IN` |
| Kannada | ಕನ್ನಡ | `kn-IN` |
| Malayalam | മലയാളം | `ml-IN` |
| Bengali | বাংলা | `bn-IN` |
| Marathi | मराठी | `mr-IN` |
| Gujarati | ગુજરાતી | `gu-IN` |
| Punjabi | ਪੰਜਾਬੀ | `pa-IN` |
| Odia | ଓଡ଼ିଆ | `or-IN` |

---

## 6. Technology Stack

- **Frontend**: React 19, Vite 8, JavaScript (`.jsx` / `.js`), Tailwind CSS v4, Lucide React
- **Backend**: Node.js 22, Express 4 (`server.ts`, TypeScript)
- **AI Translation**: Google Gemini (`gemini-4-hydrogen`) via `@google/genai` (server-side proxy at `/api/translate`)
- **Voice APIs**: Browser-native Web Speech API (`SpeechSynthesis` & `SpeechRecognition` / `webkitSpeechRecognition`)
- **Containerization**: Docker multi-stage build + Docker Compose

---

## 7. Screenshots

> Replace the placeholders below with screenshots captured from your running app.

| Screen | Placeholder |
| --- | --- |
| Home Screen | `![ALICE Home Screen](docs/screenshots/home.png)` |
| Accessible Communication | `![Accessible Communication](docs/screenshots/communication.png)` |
| Travel & Translation | `![Travel & Translation](docs/screenshots/travel-translation.png)` |
| Mobile View | `![Mobile Responsive View](docs/screenshots/mobile.png)` |

---

## 8. Installation & Running ALICE

### Option A — Local Development (Recommended for development)

Requires **Node.js 22+** and **npm**.

```bash
npm install
npm run dev
```

Open **http://localhost:3000** in your browser.

To build and run the production bundle locally:

```bash
npm run build
NODE_ENV=production npm start
```

### Option B — Docker Compose (One-command judge & demo startup)

Requires **Docker** and **Docker Compose**. No `.env` file or API keys are required to start.

```bash
docker compose up --build
```

Open **http://localhost:3000** in your browser.

To pass an optional Gemini API key to Docker Compose:

```bash
GEMINI_API_KEY="your-api-key" docker compose up --build
```

*(Or copy `.env.example` to `.env` and fill in `GEMINI_API_KEY` before running `docker compose up --build`.)*

---

## 9. Environment Variable Setup

ALICE uses `.env.example` as a template. Never commit `.env` files with real secrets (`.gitignore` excludes `.env*` while preserving `.env.example`).

```bash
cp .env.example .env
```

| Variable | Required | Default | Description |
| --- | --- | --- | --- |
| `PORT` | No | `3000` | Port for Express + Vite/static server |
| `GEMINI_API_KEY` | Optional | `""` | Server-side Google Gemini API key for `/api/translate` |
| `TRANSLATION_PROVIDER` | No | `gemini` | Active backend translation provider (`gemini`) |
| `APP_URL` | No | `http://localhost:3000` | Public base URL when deployed |

---

## 10. Translation Provider Setup

- **Provider**: Google Gemini (`gemini-4-hydrogen`) via `@google/genai`, executed strictly on the Express backend (`server/providers/geminiProvider.ts`).
- **Why Gemini**: Strong fluency across English and all 7 supported Indian scripts, context-aware translation for medical/emergency/travel phrases, and structured JSON responses.
- **Pluggable Architecture**: `server/translationService.ts` defines a `TranslationProvider` interface so alternative providers (such as Bhashini, Sarvam AI, or Google Cloud Translation) can be added without modifying the React frontend.
- **Configuration**: Obtain an API key from Google AI Studio and set `GEMINI_API_KEY` in `.env` (locally) or in your hosting provider's environment secrets.

---

## 11. Features That Work Without API Credentials

ALICE is designed so missing credentials **never crash or block** core usage:

- Full navigation across Home, Accessible Communication, and Travel & Translation.
- Typing, editing, clearing, and displaying messages in the high-contrast Screen Display Preview.
- All **36 categorized phrases**, **3 urgent shortcuts**, and instant phrase search.
- Browser-native **Text-to-Speech** (`Speak`, `Stop Speaking`, `Replay`, `Test Voice`, voice picker).
- Browser-native **Speech-to-Text** voice dictation (where supported by the user's browser).
- Travel & Translation composer and **Send original only** conversation mode.
- Clear status notices explaining that live AI translation requires `GEMINI_API_KEY` on the server.

---

## 12. Known Limitations

- **Browser Voice & Speech Support**: `SpeechSynthesis` voice availability (especially Indian regional voices such as `te-IN`, `kn-IN`, `ml-IN`, `gu-IN`, `pa-IN`, `or-IN`) and `SpeechRecognition` vary by OS, browser, and installed device TTS packs.
- **Sign Language Scope (ISL & ASL)**: Sign to Text performs isolated static sign/word recognition (10 ISL signs, 12 ASL signs) using MediaPipe 3D hand landmarks; continuous dynamic/motion sign-language grammar translation is not yet supported.
- **Online Requirement for Custom AI Translation**: Custom text translation via `/api/translate` requires internet connectivity and a valid `GEMINI_API_KEY`; 30 core preset phrases work offline/without an API key.
- **Session-Only History**: Draft messages and Travel conversations persist in `sessionStorage` for the active browser tab only; there is no persistent database.
- **Machine Translation Accuracy**: Automated translations may contain nuances or errors—always review urgent or medical messages before speaking them aloud.

---

## 13. Privacy Considerations

- **API keys stay server-side**: `GEMINI_API_KEY` is never bundled into Vite client code or prefixed with `VITE_`.
- **No audio uploaded to translation APIs**: Speech-to-text runs via the browser's speech engine; `/api/translate` receives only the text string when the user explicitly requests translation.
- **No permanent data storage**: ALICE does not maintain a user database or store personal transcripts or voice recordings.

---

## 14. Project Structure

```text
├── Dockerfile
├── docker-compose.yml
├── .dockerignore
├── .env.example
├── index.html
├── package.json
├── server.ts                       # Express server (API routes + Vite dev / production dist SPA)
├── server/
│   ├── languages.ts                # Supported language metadata & locale normalization
│   ├── translationService.ts       # Pluggable translation service & input validation
│   └── providers/
│       └── geminiProvider.ts       # Server-side @google/genai provider
└── src/
    ├── App.jsx                     # Root navigation, session persistence & offline banner
    ├── index.css                   # Tailwind CSS v4 & accessible focus/mobile scroll rules
    ├── main.jsx                    # ErrorBoundary + React entry point
    ├── components/                 # Reusable accessible UI controls & SymbolBuilder
    ├── data/                       # 11 languages, Lucide symbols, phrases & preset translations
    ├── hooks/                      # TTS, STT, sign recognition, translation, theme & focus hooks
    ├── pages/                      # Home, Communication, SignToText & Translation views
    ├── recognition/                # MediaPipe HandLandmarker engine + separate ISL & ASL modules
    ├── services/                   # Frontend /api/translate client & preset fallback
    └── utils/                      # Error sanitization & mobile focus helpers
```

---

## 15. Deployment Preparation

ALICE is ready to deploy as a unified Node.js + Express web service:

1. **Easiest hosting options**:
   - **Docker-based PaaS (Render, Railway, Fly.io, or Google Cloud Run)**: Deploy directly from this repository using the included `Dockerfile`. Set `PORT` (automatically injected on most platforms, defaults to `3000`) and optionally add `GEMINI_API_KEY` in the platform's secret environment variables.
   - **Node.js build/start hosting**: Build command `npm run build`, start command `NODE_ENV=production npm start`.
2. **SPA & API routing**: `server.ts` serves static assets from `dist/`, handles `/api/health`, `/api/translation/status`, and `/api/translate`, returns JSON `404` for unknown `/api/*` paths, and falls back to `dist/index.html` for client navigation.

---

## 16. Future Roadmap

- Offline/on-device translation packs and downloadable phrase audio caches for zero-connectivity travel.
- Custom user-editable phrasebooks and saved quick-reply boards.
- Full UI localization so interface labels themselves can also switch between regional languages.
- Progressive Web App (PWA) installability and automated end-to-end browser test suite.
