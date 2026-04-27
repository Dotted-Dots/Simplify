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
- `/dashboard` — Zen layout: greeting, KP bar, Module Cards (with **Complete** check button), Focus Session CTA, stats toggle, weak spots
- `/study` — Socratic puzzles with Pip hints and Ask Pip input — STEM + English subject themes
- `/boss` — Mastery Sprint (10Q, 3min timer)
- `/leaderboard` — Global rankings
- `/library` — Topic library: STEM (Bio/Chem/Physics/Maths) + **English** with Language/Literature picker
- `/settings` — Profile / change password / sign out

## Subjects
- **STEM**: Biology, Chemistry, Physics, Maths — visual logic puzzles, optional diagrams (atom/wave/forces/molecule).
- **English**: Topic strings prefixed with `English Language: <skill>` (8 skills: Reading & Inference, Language Techniques, Structural Analysis, Writers' Methods & Effect, Comparing Two Sources, Descriptive/Narrative/Persuasive Writing) or `English Literature: <text>` / `English Literature: <text> — <focus>` (12 set texts incl. Macbeth, An Inspector Calls, Jekyll & Hyde, Power & Conflict Poetry; focuses: Themes, Characters, Quote Analysis, Context, Writer's Methods, Full mix). Question generator detects the prefix and swaps to a literature/inference prompt — embeds short extracts for Language, real quotations only for Literature, no diagrams.

## API Routes
- `POST /api/auth/register` + `POST /api/auth/login` + `GET /api/auth/me` + `PATCH /api/auth/me` + `POST /api/auth/change-password`
- `POST /api/questions/generate` — Groq-powered (STEM puzzles or English inference/literature questions based on topic prefix)
- `POST /api/questions/hint` + `POST /api/questions/verify-text`
- `POST /api/progress` — Record answer + award KP
- `GET /api/progress` + `GET /api/progress/topics` + `GET /api/progress/weak-spots`
- `POST /api/progress/complete-topic` + `POST /api/progress/uncomplete-topic` — Hide/restore a topic on the dashboard
- `POST /api/progress/set-topic`
- `POST /api/boss/generate` + `POST /api/boss/submit`
- `GET /api/leaderboard`
- `POST /api/pip/chat` — Pip AI companion responses

## Schema notes
- `users.completed_topics text[]` — topic strings the user has marked complete; excluded from `/progress/topics` and `/progress/weak-spots`. Completing a topic that matches the user's `weeklyTopic` also clears `weeklyTopic`.

## Environment Secrets
- `GROQ_API_KEY` — Groq API key
- `SESSION_SECRET` — Express session secret
- `DATABASE_URL` — PostgreSQL connection (auto-provided)

## Naming
- XP → **Knowledge Points (KP)**
- Boss Challenge → **Mastery Sprint**
- No arcade/gamey language — calm, focused tone
