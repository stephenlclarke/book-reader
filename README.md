<!-- markdownlint-disable MD013 -->

# Storysprout

[![Prototype checks][checks-badge]][checks]
[![AWS cost analysis][cost-badge]][cost]
[![AWS deployment][deploy-badge]][deploy]
[![CodeQL][codeql-badge]][codeql]

Storysprout is a tablet reading prototype with one original story, *The Lantern in the Rain*. [Open the prototype](https://main.d26dpqhg1uorva.amplifyapp.com/).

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

The story and the definitions are original. The built-in image generation tool produced the [rainy woodland illustration](public/media/lantern.webp) and the [bridge scene](public/media/bridge.webp). The first brief placed Maya in a yellow raincoat with a lantern, a rabbit and a footbridge. The follow-up placed the lantern on a stone as the rabbit hopped towards the ferns. The [scene video](public/media/maya-and-the-rabbit.mp4) pans across the two illustrations with synthesised narration and an [English caption track](public/media/maya-and-the-rabbit.vtt).

[checks-badge]: https://github.com/stephenlclarke/book-reader/actions/workflows/validate.yml/badge.svg?branch=main
[checks]: https://github.com/stephenlclarke/book-reader/actions/workflows/validate.yml?query=branch%3Amain
[cost-badge]: https://github.com/stephenlclarke/book-reader/actions/workflows/infracost.yml/badge.svg?branch=main
[cost]: https://github.com/stephenlclarke/book-reader/actions/workflows/infracost.yml?query=branch%3Amain
[deploy-badge]: https://github.com/stephenlclarke/book-reader/actions/workflows/deploy.yml/badge.svg?branch=main
[deploy]: https://github.com/stephenlclarke/book-reader/actions/workflows/deploy.yml?query=branch%3Amain
[codeql-badge]: https://github.com/stephenlclarke/book-reader/actions/workflows/codeql.yml/badge.svg?branch=main
[codeql]: https://github.com/stephenlclarke/book-reader/actions/workflows/codeql.yml?query=branch%3Amain
