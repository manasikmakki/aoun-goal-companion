# Aoun Goal Companion

Create a professional, modern and fully responsive AI web application named AOUN AI.

The application is an autonomous intelligent assistant that helps users understand requests, plan tasks, access digital services and accomplish everyday activities.

Main requirements:

Support Arabic and English languages with a language switcher.

Arabic must use a complete right-to-left layout.

Create a beautiful homepage with the AOUN AI logo and the slogan "Your Intelligent Partner in Everyday Life."

Build an AI chat interface with a message box and conversation history.

Create a smart task management dashboard.

Allow users to describe goals and receive organized step-by-step action plans.

Include task progress tracking.

Create a clean navigation menu with Home, AI Assistant, My Tasks, Services and Settings.

Use dark emerald green, white and elegant gold accents.

Make the mobile experience excellent and easy to navigate.

Build a working frontend with realistic demo data. Organize the application so that real AI API integrations and autonomous agents can be added later. Do not display fake claims that integrations are already active.

This project was built with [Lovable](https://lovable.dev).

**Live app**: https://aoun-goal-companion.lovable.app

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/40d4232f-d3f4-4637-824c-fce210cf1222).

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev.

```

Phase 3: Real AI Assistant Integration

Developing AOUN AI into a fully functional intelligent assistant.

Key Features

- Secure server-side Gemini API integration using the free-tier `gemini-2.5-flash` model.
- Real Arabic and English AI conversations.
- Automatic language detection.
- Personalized goal planning.
- Smart task suggestions.
- Intelligent task management.
- Preserve all existing features and four task sections.
- Maintain the emerald green and gold design.
- Secure API keys and prevent frontend exposure.
- Keep Gemini credentials in deployment secrets as `GEMINI_API_KEY`; never commit or expose them in browser code.
- Do not fall back to paid providers when the free-tier key or quota is unavailable.
- No mock or predefined AI responses.

Expected Outcome

A functional bilingual AI assistant that understands user goals, generates personalized plans, and provides intelligent task recommendations. A real deployment requires a Google AI Studio free-tier API key configured as the server-side `GEMINI_API_KEY` secret; free-tier quotas apply.

## Vercel deployment

The Nitro build is configured for Vercel in `vite.config.ts`. Add `GEMINI_API_KEY` as a Vercel server environment variable for Production and Preview deployments. Gemini is the default provider; set `AOUN_AI_PROVIDER=lovable` only when an existing Lovable AI credential is intentionally configured.

Never add API keys to `VITE_*` variables, source files, logs, or committed `.env` files.

Project: AOUN AI – Your Intelligent Partner in Everyday Life.
...
Project Founder

AOUN AI – Intelligent Assistant

Founded and Created by: Manasik Makki Abdalla Albagr

All project rights are reserved by its founder.
