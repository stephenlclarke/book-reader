<!-- markdownlint-disable MD013 -->

# Storysprout

[![Prototype checks][checks-badge]][checks]
[![AWS cost analysis][cost-badge]][cost]
[![AWS deployment][deploy-badge]][deploy]
[![CodeQL][codeql-badge]][codeql]

Storysprout is a tablet reading prototype with one original story, *The Lantern in the Rain*. [Open the prototype](https://read.xyzzy.engineering/).

- Read aloud and follow the highlighted word as the browser recognises speech.
- Tap a word for its pronunciation and a short spoken definition.
- Finish the story and answer three questions to unlock a fully animated, narrated version of the story.

## Run locally

Use Node.js 20.19+ or 22.12+.

```sh
npm ci
npm run dev
```

Open <http://localhost:5173/> on the Mac. For an iPad, open the HTTPS site in Safari. Allow microphone access when prompted. Siri must be enabled for Safari speech recognition. **Read without a mic** advances the highlight with **Next word**.

The reader follows the browser transcript in story order. It accepts repetitions, self-corrections and a few sound-alike spellings. If the browser misses a word or reports a different one, the reader keeps the word highlighted and offers another try. Tap it to hear an example. This is a transcript check. It cannot assess individual speech sounds or tell whether the reader or the speech service made a mistake.

**Resume reading** continues at the highlighted word after a pause, word help or a microphone interruption. If the browser has only supplied a partial transcript, the reader bookmarks the matched words and waits for a final match on the last word before unlocking the quiz. **Start over** clears the bookmark. The manual controls remain available throughout.

The only reading data the app saves is the word count in the current tab’s session storage. This lets the reader reload the page without losing their place. If storage is blocked, the bookmark lasts until the page closes or reloads. The app has no account, analytics, recording store or app server. The browser may use a remote service for speech recognition. Evaluate that service and test recognition with an adult on the target tablet before a classroom trial.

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
