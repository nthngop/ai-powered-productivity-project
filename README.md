# CreatorFlow — AI Creator Assistant

CreatorFlow is an early-stage content assistant for independent video and social-media creators. It helps turn a short brief into YouTube and social content.

## Current development status

Version 0.2 adds a Node.js backend and a Gemini API integration path. The browser sends a brief to the local/server backend; the backend calls Gemini using a private environment variable and returns generated text.

**Important:** This repository contains the integration code, not a working hosted service. The app has not yet been run end-to-end with a real API key. Do not describe the AI generation as tested or production-ready until the local setup and test steps below have been completed successfully.

## Features in this version

- Generate YouTube titles and hooks, descriptions and SEO tags, Shorts/Reels ideas, video scripts, and Instagram captions.
- Choose platform, tone, target audience, and language (Hinglish, English, Hindi).
- Copy generated content.
- Server-side Gemini API call; the API key is not included in browser code.
- Basic request validation, JSON size limit, security headers, and API rate limiting.

## Requirements

- Node.js 22 or later
- A Gemini API key from Google AI Studio

## Run locally

1. Download or clone this repository.
2. Open a terminal in the project folder.
3. Install dependencies:

   ```bash
   npm install
   ```

4. Copy `.env.example` to a new file named `.env`.
5. Open `.env` and replace the placeholder with your own Gemini API key. Never commit or share this file.
6. Start the server:

   ```bash
   npm start
   ```

7. Open http://localhost:3000 in your browser. Do not open `index.html` directly; the backend must be running.

## Configuration

- `GEMINI_API_KEY`: required, private server environment variable.
- `GEMINI_MODEL`: optional; defaults to `gemini-3.8-flash`.
- `PORT`: optional; defaults to `3000`.

## Security notes

- Keep `.env` private. It is excluded by `.gitignore`.
- Never put the API key in `app.js`, `index.html`, screenshots, public issues, or commits.
- For public deployment, configure the key in the hosting provider's server-side environment settings and add appropriate abuse protection and usage monitoring.

## Known limitations

- No user accounts, saved history, file/video analysis, or payments.
- The app does not verify factual claims in generated content.
- The API model and free-tier availability, quotas, and pricing depend on Google's current offering and the user's account.
- End-to-end testing with a real API key is still required.

## Project motivation

Independent creators often need to move between tools to plan titles, scripts, descriptions, and short-form ideas. CreatorFlow explores a simple guided workflow for those recurring tasks.

## License

MIT
