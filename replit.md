# Simplify — STEM Learning Platform

## Overview
"Simplify" is a premium gamified STEM learning app for Year 10 students (ages 14-16). Nordic Dark aesthetic inspired by Brilliant.org. Features Socratic AI tutoring via Groq API, a companion mascot called Pip, Knowledge Points/leveling, and Mastery Sprints with global leaderboard.

## Architecture
- **Frontend**: React + Vite at `artifacts/nexuslearn/` (previewPath `/`)
- **Backend**: Express 5 + Drizzle ORM at `artifacts/api-server/` (port 8080)
- **Database**: PostgreSQL via `@workspace/db`
- **AI**: Groq SDK (`llama-3.3-70b-versatile`) with JSON response format
- **API Client**: Generated via orval from OpenAPI spec at `lib/api-spec/openapi.yaml`

## Visual Identity
- **Background**: `#1A1A1B` (Nordic Dark / Matte Charcoal)
- **Logo font**: Dancing Script (cursive) — class `.logo-script`
- **Body font**: Inter
- **Primary accent**: Mint `hsl(158 60% 60%)`
- **Secondary**: Electric Blue `hsl(191 85% 55%)`
- **Design system**: Glassmorphism — `.glass` class: `rgba(255,255,255,0.04)` bg, `blur(10px)`, `rgba(255,255,255,0.07)` border
- **Elevation buttons**: `.btn-elevate` CSS class with layered box-shadows
- **Page transitions**: 300ms AnimatePresence fade via Framer Motion in App.tsx

## Key Features
- **Pip Mascot**: Floating pebble avatar in bottom-right. Powered by `/api/pip/chat`. Glassmorphism speech bubbles. Auto-shows contextual message on dashboard.
- **Socratic Study**: 3 attempts per question. Wrong answers trigger Pip hints (via Groq AI). After 3 fails → Breakdown Mode shows full explanation. "Ask Pip" input for free questions.
- **Bottom Nav**: Dashboard / Library / Sprints — fixed bottom with glassmorphism and active indicator animation.
- **Mastery Sprints**: (formerly Boss Challenges) 10 questions, 3-minute timer, global rank.
- **Knowledge Points**: (formerly XP) `difficulty × 30 + speed bonus`. Level = `floor(sqrt(KP/100)) + 1`.
- **Organic Audio**: Wooden 'tink' (correct), muted 'thud' (wrong), paper 'flick' (navigation).

## Pages
- `/` — Landing (script logo, glassmorphism cards)
- `/login` — Sign in (glassmorphism card)
- `/register` — Create account (topic chip selection)
- `/dashboard` — Zen layout: greeting, KP bar, Module Cards, Focus Session CTA, stats toggle, weak spots
- `/study` — Socratic puzzles with Pip hints and Ask Pip input
- `/boss` — Mastery Sprint (10Q, 3min timer)
- `/leaderboard` — Global rankings
- `/library` — Topic library with subject filter and search

## API Routes
- `POST /api/auth/register` + `POST /api/auth/login` + `GET /api/auth/me`
- `POST /api/questions/generate` — Groq-powered visual logic puzzles
- `POST /api/questions/hint` — Socratic hint generation
- `POST /api/progress/record` — Record answer + award KP
- `GET /api/progress` + `GET /api/progress/topics` + `GET /api/progress/weak-spots`
- `POST /api/boss/generate` + `POST /api/boss/submit`
- `GET /api/leaderboard`
- `POST /api/pip/chat` — Pip AI companion responses

## Environment Secrets
- `GROQ_API_KEY` — Groq API key
- `SESSION_SECRET` — Express session secret
- `DATABASE_URL` — PostgreSQL connection (auto-provided)

## Naming
- XP → **Knowledge Points (KP)**
- Boss Challenge → **Mastery Sprint**
- No arcade/gamey language — calm, focused tone
