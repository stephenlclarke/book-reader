<!-- markdownlint-disable MD013 -->

# Storysprout

[![Prototype checks][checks-badge]][checks]
[![AWS cost analysis][cost-badge]][cost]
[![AWS deployment][deploy-badge]][deploy]
[![CodeQL][codeql-badge]][codeql]

Storysprout is a tablet reading prototype with one original story, *The Lantern in the Rain*. [Open the prototype](https://read.xyzzy.engineering/).

- Read aloud and follow the highlighted word with pronunciation checks when available.
- Tap a word for its pronunciation and a short spoken definition.
- Finish the story and answer three questions to unlock a fully animated, narrated version of the story.

## Run locally

Use Node.js 20.19+ or 22.12+.

```sh
npm ci
npm run dev
```

Open <http://localhost:5173/> on the Mac. For an iPad, open the HTTPS site in Safari. Allow microphone access when prompted. Siri must be enabled for Safari speech recognition. **Read without a mic** advances the highlight with **Next word**.

## Reading aloud

**Start reading** uses Microsoft Azure Speech Pronunciation Assessment when the free resource is available. An underline follows tentative words. Only the scored words turn green. If Azure flags a mispronunciation or scores a word below 60 out of 100, the reader stops at that word and offers help. Tap the word to hear an example. The threshold is a practice cue. Test it with different accents and ages before a classroom trial.

If the resource is missing, busy, out of quota or disconnected, browser recognition continues from the last scored word. The status below the controls identifies the active mode. Browser recognition follows the transcript in order and accepts repetitions, self-corrections and a few sound-alike spellings. It can detect a different or missing word but cannot check individual sounds.

**Resume reading** continues from the bookmark after a pause, word help or microphone interruption. Browser mode can bookmark a partial match. Both modes require a final result on the last word to unlock the quiz. **Start over** clears the bookmark. The manual controls remain available throughout.

The app saves only the word count in the current tab’s session storage. Azure mode streams microphone audio and the remaining story text directly to Microsoft in UK South. Browser recognition may send audio to the browser’s speech provider. The AWS token service receives no audio or transcripts. Storysprout does not save recordings or scores. Check microphone permissions and the speech providers’ data handling before using the reader with children.

Local builds use browser recognition unless `VITE_SPEECH_TOKEN_URL` is supplied. This is a public endpoint URL. Never put an Azure key or token in a build variable. The production endpoint accepts browser requests only from the live site.

## Checks and deployment

```sh
npm test
npm audit --audit-level=high
npm run build
```

GitHub Actions checks the app and the Terraform configuration. Infracost compares infrastructure changes on same-repository pull requests and records a baseline for main. The AWS deployment workflow runs validation and Infracost before it publishes. CodeQL scans JavaScript and GitHub Actions.

[Hosting and security](infra/README.md) covers AWS setup, permissions and live checks.

## Story assets

The story and the definitions are original. The 32-second [animated story](public/media/maya-and-the-rabbit.mp4) follows all 66 words with Bella’s US English narration and [English captions](public/media/maya-and-the-rabbit.vtt). The [animation code](scripts/film) draws Maya, the rabbit, the bridge and the weather at 24 frames per second. The [poster](public/media/bridge.webp) comes from the film at 13 seconds.

Bella (`af_bella`) is generated locally with Kokoro. The site serves the finished video. Word help still uses the browser’s speech service.

To rebuild the video, run `npm ci`, install FFmpeg with H.264 support and use a Python 3.12 virtual environment with `kokoro-onnx==0.6.1`. Download `kokoro-v1.0.onnx` and `voices-v1.0.bin` from the [Kokoro ONNX release](https://github.com/thewh1teagle/kokoro-onnx/releases/tag/model-files-v1.0) into a directory outside the repository. With the environment active, run `node scripts/render-scene.js /path/to/models` from the repository root.

The renderer checks the model files against their SHA-256 hashes. It reads all nine sentences from `src/story.js` and uses the same text for narration and captions. It stops if a sentence exceeds its time slot. Run `npm test` to check the captions against the complete story.

The built-in image generator produced the [reader illustration](public/media/lantern.webp) and the [film backgrounds](scripts/film/art/README.md). The renderer uses the backgrounds as scenery and draws the characters, expressions, light and movement for each frame.

[checks-badge]: https://github.com/stephenlclarke/book-reader/actions/workflows/validate.yml/badge.svg?branch=main
[checks]: https://github.com/stephenlclarke/book-reader/actions/workflows/validate.yml?query=branch%3Amain
[cost-badge]: https://github.com/stephenlclarke/book-reader/actions/workflows/infracost.yml/badge.svg?branch=main
[cost]: https://github.com/stephenlclarke/book-reader/actions/workflows/infracost.yml?query=branch%3Amain
[deploy-badge]: https://github.com/stephenlclarke/book-reader/actions/workflows/deploy.yml/badge.svg?branch=main
[deploy]: https://github.com/stephenlclarke/book-reader/actions/workflows/deploy.yml?query=branch%3Amain
[codeql-badge]: https://github.com/stephenlclarke/book-reader/actions/workflows/codeql.yml/badge.svg?branch=main
[codeql]: https://github.com/stephenlclarke/book-reader/actions/workflows/codeql.yml?query=branch%3Amain
