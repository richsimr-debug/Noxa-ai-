# NEXA AI

React + TypeScript + Tailwind frontend, Express backend. The backend streams from the Anthropic API; the key never reaches the browser.

## Deploy without a computer (Render, Railway, or similar)
1. Put this folder in a private GitHub repo (the GitHub website lets you upload files).
2. Create a **Web Service** from the repo.
   - Build command: `npm install && npm run build`
   - Start command: `npm start`
3. Add environment variable `ANTHROPIC_API_KEY` in the host's dashboard (never in the repo). Optional: `NEXA_MODELS`, `NEXA_SYSTEM`.
4. Open the service URL. Settings shows the live API connection status.

## Run locally
`cp .env.example .env`, add your key, then `npm install && npm run dev` (app on :5173).

## Configure models
`NEXA_MODELS` is a comma-separated list; the first is the default (`claude-fable-5-2`). Add any model your key can access.

## Notes
- Chats are saved in the browser's localStorage. Add a database + login before sharing the URL publicly, otherwise anyone with the link can spend your API credits.
