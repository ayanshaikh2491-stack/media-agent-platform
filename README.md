# MediaAgent Platform

**"Chat your media to life"** - AI-powered media editing via natural language, with manual tools backup.

## Features

- **Hybrid Editor**: Chat with AI or use manual tools
- **Image Editing**: Resize, crop, rotate, filters, background removal
- **Video Processing**: Trim, cut, speed control, format conversion, thumbnail
- **Audio Editing**: Trim, volume, fade effects
- **Natural Language**: Just describe what you want - "resize to 800x600"
- **Manual Tools**: If you prefer, use buttons - [Resize] [Crop] [FX]

## Tech Stack

| Layer | Technology |
|-------|------------|
| Frontend | Next.js 14 + Vercel |
| Backend | Supabase Edge Functions |
| Storage | Supabase Storage |
| Auth | Supabase Auth |
| AI Agent | Hermes CLI (OpenClaw) |
| AI Model | GLM (local NVIDIA GPU) |

## Quick Start

```bash
# Clone & Install
cd web
npm install

# Setup Environment
cp .env.example .env.local
# Add your Supabase credentials

# Run Dev
npm run dev
```

## Live Deployment

**Frontend:** https://web-qitl3p5ye-ayanshaikh2491-stacks-projects.vercel.app

## Architecture

```
Vercel Frontend → Supabase (Storage/Auth) → Hermes Agent (GLM on GPU)
```

## License

MIT