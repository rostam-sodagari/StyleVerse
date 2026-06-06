# ZYMIX — StyleVerse

A social shopping app that lets you video-call a friend while trying on clothes together in real time. Built for VibeHack London 2026.

## What it does

- **Video call with a friend** — FaceTime-style call powered by [Daily.co](https://daily.co)
- **AI virtual try-on** — Tap any outfit and [Lucy AI](https://fal.ai) changes what you're wearing in real time, over your video feed
- **Shop together** — Both of you can browse the same brand, react, and hit "Buy now" when you both love an outfit
- **Built for mobile** — PWA, installable on iOS/Android, designed as a floating phone frame on desktop

## Demo

[Open the app](https://styleverse-ntw6.onrender.com) on two devices. Pick a brand, share the room code, and start shopping together.

## Tech stack

- React 18 + Vite 6
- PWA via `vite-plugin-pwa`
- **Daily.co** — WebRTC video calls
- **fal.ai Lucy** — Real-time virtual try-on via WebRTC
- **Lucy endpoint**: `decart/lucy2-vton/realtime`

## Running locally

```bash
# Install dependencies
npm install

# Add your API keys to .env
cp .env.example .env
# Edit .env — add VITE_DAILY_API_KEY and VITE_FAL_KEY

# Start dev server
npm run dev
```

## Deploying

The app is a static frontend. Set these environment variables on your host (Render, Vercel, etc.) so Vite can embed them at build time:

- `VITE_DAILY_API_KEY` — from [daily.co/developers](https://dashboard.daily.co/developers)
- `VITE_FAL_KEY` — from [fal.ai/dashboard/keys](https://fal.ai/dashboard/keys)

## How it works

1. User creates a room → Daily.co generates a short-lived URL
2. Both users join via camera + mic
3. One user taps an outfit → the garment image is uploaded to fal.ai
4. A WebRTC connection opens to Lucy AI with the camera stream + garment reference
5. Lucy returns a transformed video stream that replaces the user's local video
6. The other person sees the outfit change live, can react with emojis, and both can hit "love it" to trigger a purchase

## Project structure

```
src/
  components/       — UI components (call, video, shelf, chat, etc.)
  data/products.js  — Outfit catalogs for each brand
  services/
    daily.js        — Room creation, video call, messaging
    fal.js          — Lucy AI connection, image upload
  styles/
    global.css      — Theme, animations, phone frame
```

## Known limits

- Lucy AI is real-time but resolution is capped by the model's architecture
- Audio output switching is limited by browser support (`setSinkId` availability)
- iOS Safari doesn't allow programmatic speaker/earpiece switching — use the native iOS audio picker

## License

MIT — built for VibeHack London 2026.
