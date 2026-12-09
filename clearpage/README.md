# Clearpage

An installable web app for ordered, reviewable image transcription. It processes up to 50 JPEG, PNG, or WebP pictures sequentially with Qwen vision on Groq, with an optional second visual verification pass. An optional OpenAI-powered assistant works on extracted text. Review results manually: AI can miss, alter, or hallucinate text, especially with small or unclear writing.

## Run
Requires Node.js 20 or newer. From this folder run `npm start`, then open http://localhost:3000 in Chrome. For installation on another device, deploy the app to a server with HTTPS. Use Chrome's Install icon or menu > Install app. Extraction and the assistant require an internet connection even when installed.

## API keys & privacy
Enter your Groq key and optional OpenAI key in Settings. They are held only in the browser tab's memory, sent with each request to this app's server, and forwarded to the corresponding provider. They are not intentionally written to disk or logged by this app. For a hosted installation, use HTTPS, trust the server operator, and don't deploy a shared unauthenticated instance with shared credentials. Provider data policies, rate limits and charges apply. Groq receives images and drafts; OpenAI receives document text and your question when the assistant is used. Keys, images and text are lost when the tab is reloaded or closed: download your work first. Avoid using sensitive images without reviewing provider policies.

The model IDs are configurable in Settings because providers can change availability. The default Groq vision model is `qwen/qwen3.8-27b`; the OpenAI default is `gpt-4.1-mini`. Your API account needs access to the chosen models.

The app processes one image at a time to avoid overwhelming rate limits, and preserves page order even if you move or reprocess pages. A verification pass makes a second vision call and costs extra; it can still introduce errors. Images are sent at original resolution (max 15 MB each); providers can have their own size limits. For best results use clear, upright, high-resolution photos with good lighting.

## Scripted offline demonstration and OCR evaluation

Run `npm run demo` and open http://127.0.0.1:5333. Download
[the synthetic workshop image](public/demo/workshop.png) from `/demo/workshop.png`,
upload it, enter `demo-only` in Settings, and extract its text. The demo binds to
localhost and uses scripted responses for that image. It makes zero provider calls.
Use `npm test` for request, provider error and timeout checks.

The four-line reference is in [expected.txt](public/demo/expected.txt). The mock test
checks exact equality against this reference, including line breaks. This checks
application transport and rendering inputs. It provides no measure of actual model
accuracy. For a future provider evaluation, save the returned transcription with
provider/model, date, verification toggle and latency. Compare case-sensitive
character edit distance against the reference after normalizing line endings. Report
that ratio and any wrong dates or room numbers. Add skewed and low-contrast synthetic
samples before drawing conclusions beyond this single clean image.

When a verification pass times out or reaches its output limit, Clearpage keeps
the first transcription and explains what happened. Check it against the source
image before export.

## Workspace controls

Use the page selector to switch documents. Each page has separate move and
remove buttons, and selection is available with the keyboard. On phones, open
the writing assistant or API settings from the top toolbar. The export uses
your edited text. The offline demonstration continues to use scripted provider
responses.

## Vercel

Use `clearpage` as the project root, select the Other framework preset and
leave the build command empty. The repository configuration serves `public`
and exposes the existing OCR and assistant handlers as Node functions.
Vercel applies its own request body limit before calling a function. If a
document upload exceeds that limit, reduce the image size and retry. Provider
credentials are supplied by the user through Settings.
