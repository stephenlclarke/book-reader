<!-- markdownlint-disable MD013 -->

# Storysprout

[![Prototype checks][checks-badge]][checks]
[![AWS cost analysis][cost-badge]][cost]
[![AWS deployment][deploy-badge]][deploy]
[![CodeQL][codeql-badge]][codeql]

Storysprout is a tablet reading prototype with one original story, *The Lantern in the Rain*. [Open the prototype](https://read.xyzzy.engineering/).

- Read aloud and follow the highlighted word as the browser recognises speech.
- Tap a word for its pronunciation and a short spoken definition.
- Finish the story and answer three questions to unlock a narrated, captioned scene.

## Run locally

Use Node.js 20.19+ or 22.12+.

```sh
npm ci
npm run dev
```

Open <http://localhost:5173/> on the Mac. For an iPad, open the HTTPS site in Safari. Allow microphone access when prompted. Siri must be enabled for Safari speech recognition. **Read without a mic** advances the highlight with **Next word**.

The reader matches browser transcripts to the known story in order. Interim results can move the highlight while confirmed results set the completed position. The tracker can recover one missed word when the next two recognised words match. It measures progress through the story. A child can pause or switch to manual mode at any point.

The app keeps progress in the open page and has no account, analytics, recording store or app server. The browser may use a remote service for speech recognition. Evaluate that service and test recognition with an adult on the target tablet before a classroom trial.

## Checks and deployment

```sh
npm test
npm audit --audit-level=high
npm run build
```

GitHub Actions checks the app and the Terraform configuration. Infracost compares infrastructure changes on same-repository pull requests and records a baseline for main. The AWS deployment workflow runs validation and Infracost before it publishes. CodeQL scans JavaScript and GitHub Actions.

[Hosting and security](infra/README.md) covers AWS setup, permissions and live checks.

## Story assets

The story and the definitions are original. The 32-second [scene video](public/media/maya-and-the-rabbit.mp4) uses three illustrations, Bella’s US English narration and an [English caption track](public/media/maya-and-the-rabbit.vtt). It ends with Maya smiling, picking up her lantern and walking home.

Bella (`af_bella`) is generated locally with Kokoro. The site serves the finished video. Word help still uses the browser’s speech service.

To rebuild the video, install FFmpeg and use a Python 3.12 virtual environment with `kokoro-onnx==0.6.1`. Download `kokoro-v1.0.onnx` and `voices-v1.0.bin` from the [Kokoro ONNX release](https://github.com/thewh1teagle/kokoro-onnx/releases/tag/model-files-v1.0) into a directory outside the repository. With the environment active, run `node scripts/render-scene.js /path/to/models` from the repository root.

The renderer checks the model files against their SHA-256 hashes. It reads all nine sentences from `src/story.js` and uses the same text for narration and captions. It stops if a sentence exceeds its time slot. Run `npm test` to check the captions against the complete story.

The built-in image generator produced the [rainy woodland](public/media/lantern.webp), the [bridge scene](public/media/bridge.webp) and the [walk home](public/media/home.webp). The first two illustrations provided the references for the last one.

### Illustration prompt for the walk home

Paint the final spread of this same picture book. Use both reference illustrations for character and style continuity. Maya smiles and walks home, holding her glowing brass lantern by its handle. Same little girl, dark curls, warm brown complexion, hooded yellow raincoat and green wellies. Show her full length, mid-stride in three-quarter profile on the left, facing right along a puddled woodland path towards a cosy cottage with golden windows on the right. Rain easing, twilight blue forest, purple foxgloves and warm reflections, same rich hand-painted gouache texture. No rabbit, bridge, text or border. Wide landscape 16:9, keep head and boots comfortably in frame with room for subtitles.

[checks-badge]: https://github.com/stephenlclarke/book-reader/actions/workflows/validate.yml/badge.svg?branch=main
[checks]: https://github.com/stephenlclarke/book-reader/actions/workflows/validate.yml?query=branch%3Amain
[cost-badge]: https://github.com/stephenlclarke/book-reader/actions/workflows/infracost.yml/badge.svg?branch=main
[cost]: https://github.com/stephenlclarke/book-reader/actions/workflows/infracost.yml?query=branch%3Amain
[deploy-badge]: https://github.com/stephenlclarke/book-reader/actions/workflows/deploy.yml/badge.svg?branch=main
[deploy]: https://github.com/stephenlclarke/book-reader/actions/workflows/deploy.yml?query=branch%3Amain
[codeql-badge]: https://github.com/stephenlclarke/book-reader/actions/workflows/codeql.yml/badge.svg?branch=main
[codeql]: https://github.com/stephenlclarke/book-reader/actions/workflows/codeql.yml?query=branch%3Amain
