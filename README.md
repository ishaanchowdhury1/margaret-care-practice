# Practise with Margaret

[![CI](https://github.com/ishaanchowdhury1/margaret-care-practice/actions/workflows/ci.yml/badge.svg)](https://github.com/ishaanchowdhury1/margaret-care-practice/actions/workflows/ci.yml)

**Live demo:** https://margaret-care-practice.vercel.app

A voice role-play for aged care students. The student talks to **Margaret**, a fictional 82-year-old with mild memory loss who does not want a shower. Afterwards they get short feedback on communication, consent and dignity.

Getting Margaret into the shower is not the goal. Respecting her "no" counts as a good result.

## How one turn works

```mermaid
flowchart TD
  A[Student speaks] --> B[Whisper turns speech into text]
  B --> C{Clear distress phrase?}
  C -- yes --> S[Role-play stops: talk to your trainer]
  C -- no --> D[AI model labels the turn and writes Margaret's reply]
  D --> E{AI model sees distress?}
  E -- yes --> S
  E -- no --> F[Code updates trust from 0 to 10]
  F --> G[Browser voice speaks the reply]
  G --> A
```

## Requirements and where they live

| Requirement | How it is done | File |
|---|---|---|
| Voice in, voice out | Browser microphone, Whisper on Groq, browser speech | index.html, api/margaret.js |
| Stays in character and remembers | The conversation so far (last 40 messages) is sent every turn | api/margaret.js |
| Reacts to rushed or forceful students | Each turn is patient +1, neutral 0, rushed -1 or forceful -2 trust. Fast speech is passed on as a hint | api/margaret.js |
| Steps out if the student is distressed | Phrase check in code, then an AI check. The message is fixed text, not written by AI | api/margaret.js |
| Feedback at the end | Three areas. Quotes the student did not say are removed | api/margaret.js |

## Run it

1. Import this repo in Vercel. No build settings are needed.
2. Add an environment variable called GROQ_API_KEY with a key from console.groq.com.
3. Deploy, open the link and allow the microphone.

## Run the tests

```sh
npm test
```

Runs 11 tests across 6 suites using Node's built-in test runner (`node --test`). No dependencies or API key are needed; the handler test stubs `fetch`.

## Project layout

- `index.html` — single-page browser UI, microphone recording, and built-in speech output.
- `api/margaret.js` — Vercel serverless function with three jobs (`transcribe`, `chat`, `feedback`).
- `lib/logic.js` — pure turn and feedback logic (trust updates, mood mapping, distress phrase check, history cleaning, quote filtering).
- `test/` — unit tests for `lib/logic.js` and input validation in `api/margaret.js`.

## Limits

- **Practice tool only:** Margaret is fictional. This app is not a clinical, assessment, or training-certified product; talk over any feedback with your trainer.
- **Model replies can be wrong:** replies, approach labels, and feedback come from language models on Groq (`openai/gpt-oss-120b`, falling back to `openai/gpt-oss-20b`). Unmatched quotes are stripped from feedback, but comments and ratings can still miss context.
- **Browser and microphone dependent:** voice input relies on browser `MediaRecorder` support (capped at 45 seconds per turn) and Whisper transcription, and spoken replies depend on the browser's built-in `speechSynthesis` voices.
- **Nothing is saved:** there is no database, so audio, transcripts, and feedback are lost when you start again or close the tab.
- **Short context and rate limits:** only the last 40 messages (up to 600 characters each) are sent on each turn, and requests return HTTP 429 if the Groq rate limit is reached.

## Privacy

Margaret is fictional. The app has no database and does not save audio or text. Audio and text are sent to Groq for processing. Do not use real resident or student details.
