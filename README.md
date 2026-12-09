# Clearpage

An image transcription workspace for ordering document pages, reviewing extracted text and exporting the edited result.

![Clearpage displaying a synthetic workshop notice and its scripted transcription](docs/screenshot.webp)

## Run locally

With Node.js 20 or newer, run `cd clearpage && npm ci && npm run demo`. Open http://127.0.0.1:5333 and follow the [scripted demo instructions](clearpage/README.md#scripted-offline-demonstration-and-ocr-evaluation). The screenshot uses this fixture. Live Groq and OpenAI requests require user-supplied keys. See the [application README](clearpage/README.md) for privacy details and provider limits.

Run `npm run check && npm test` from `clearpage` for syntax and API regression checks.
