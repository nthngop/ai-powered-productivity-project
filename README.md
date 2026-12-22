# CreatorFlow — AI Creator Assistant

CreatorFlow is an early-stage AI content assistant for independent video and social-media creators. It is designed to turn a detailed creator brief into platform-specific drafts that better reflect the creator's voice.

## Current development status

Version 0.3 improves the prompt system and creator brief. The browser sends the brief to a Node.js backend, which calls Gemini using a private environment variable.

The owner has locally tested all five generation tasks in the previous version. This upgraded prompt and form version still needs to be tested locally. There is no hosted public service.

## What's included

- Five task-specific workflows: YouTube titles/hooks, YouTube descriptions/tags, Shorts/Reels concepts, video scripts, and Instagram captions/hashtags.
- A richer brief: niche, audience, unique angle, creator voice, goal, platform, tone, and language.
- Task-specific output structures rather than one generic instruction for every content type.
- Stronger anti-cliché, anti-repetition and factual-accuracy instructions.
- Explicit handling of missing source material: the app should not pretend to have watched a video or invent footage, facts or timestamps.
- Copy generated content.
- Server-side Gemini API call, request validation, security headers and rate limiting.

## Run locally

1. Install Node.js 22 or later.
2. Download or clone this repository.
3. Open a terminal in the project folder and run `npm install`.
4. Copy `.env.example` to a new file named `.env`.
5. Add your Gemini API key to `.env`. Never commit or share this file.
6. Run `npm start`.
7. Open http://localhost:3000. Do not open `index.html` directly.

## Configuration

- `GEMINI_API_KEY`: required, private server environment variable.
- `GEMINI_MODEL`: optional; defaults to `gemini-3.8-flash`.
- `PORT`: optional; defaults to `3000`.

## Limitations

- Prompt improvements do not guarantee excellent output; compare results across real creator briefs and iterate.
- The app does not independently verify factual claims.
- It does not yet analyze uploaded videos, browse sources, save user history, or publish directly to social platforms.
- Model access, quotas and pricing depend on Google's current offering and the user's account.
- No public deployment or production-readiness claim is made.

## Project motivation

Independent creators often need to move between tools to plan titles, scripts, descriptions and short-form ideas. CreatorFlow explores a focused workflow that uses the creator's actual angle and voice instead of producing generic one-size-fits-all copy.

## License

MIT
