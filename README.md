# SongFinder

An AI-powered music discovery and playlist management web application built with **Next.js 16**, **TypeScript**, **Tailwind CSS v4**, **Prisma + SQLite**, and **Google Gemini** (with a built-in keyword & scoring fallback when no API key is configured).

## Features

- **AI Mood & Vibe Discovery (`/`)**
  - Describe what you want to hear in plain English (e.g., *"80s rock classics"*, *"new 2024 pop hits"*, *"calm lo-fi for studying"*).
  - Optional filters for **Genre**, **Language**, **Energy**, and **Decade**.
  - **Browse All Genres**: 20 interactive genre category tiles (Pop, Bollywood, Rock, Hip-Hop & Rap, R&B & Soul, Indie & Alt, EDM & Dance, Punjabi, K-Pop, J-Pop, Latin & Reggaeton, Jazz & Blues, Classical, Folk & Acoustic, Afrobeats & Reggae, Metal & Punk, Country, Lo-Fi & Ambient, Sufi & Soundtrack, Golden Oldies).
  - **Explore by Era (Old & New)**: Switch between `All Eras`, `2020s New Hits`, `2010s Hits`, `2000s`, `90s Nostalgia`, `80s Retro`, and `Golden Oldies (<1980)`.
  - Dedicated **New & Trending Hits** and **Timeless Classics & Oldies** sections.
- **Full Catalog Search (`/search`)**
  - Search by song title, artist, or album across **148 seeded tracks** spanning the 1950s through 2025.
  - Filter by genre, mood, language, era/decade, energy, tempo, clean/explicit, and sort order with pagination.
- **Track Details & Listening Links**
  - Click any track card to view full metadata (album, year, duration, popularity, genres, moods, energy, tempo) and open the track on **Spotify** or **YouTube Music**.
- **User Accounts, Favorites & Playlists (`/login`, `/register`, `/favorites`, `/playlists`)**
  - JWT + HTTP-only cookie authentication with bcrypt password hashing.
  - Save favorite tracks, submit like/dislike feedback to personalize recommendations, and create/reorder custom playlists.

## Tech Stack

- **Framework**: Next.js 16.4.6 (App Router, Turbopack), React 19, TypeScript
- **Styling & UI**: Tailwind CSS v4, Radix UI (`dialog`, `dropdown-menu`, `toast`), Lucide icons
- **Database**: Prisma ORM (`@prisma/client` 6.19.3) with SQLite (`file:./dev.db`)
- **Validation & AI**: Zod v4, Google Generative AI (`@google/generative-ai`)

## Getting Started

### 1. Install dependencies

```bash
cd songfinder
npm install --legacy-peer-deps
```

### 2. Configure environment variables

Copy `.env.example` to `.env` and `.env.local`:

```bash
cp .env.example .env
cp .env.example .env.local
```

> `GEMINI_API_KEY` is optional—if left empty, `/api/recommend` automatically uses the built-in keyword and scoring fallback.

### 3. Set up and seed the SQLite database

```bash
npx prisma generate
npx prisma db push
npx tsx prisma/seed.ts
```

This creates the local SQLite database (`prisma/dev.db`) and seeds **148 songs**, a demo account, and a sample playlist (`My Workout Mix`).

### 4. Run the development server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

### Demo Account

- **Email**: `demo@songfinder.app`
- **Password**: `demo1234`

You can also click **Try Demo Account** on `/login`.

## Available Scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Start the Next.js development server |
| `npm run build` | Build the production application |
| `npm run start` | Start the production server |
| `npm run lint` | Run ESLint |
| `npx tsc --noEmit` | Run TypeScript typechecking |

## API Endpoints

- `GET /api/songs` — Query, filter, sort, and paginate catalog tracks
- `POST /api/recommend` — Natural-language AI/fallback song recommendations
- `POST /api/auth/register` · `POST /api/auth/login` · `POST/GET /api/auth/logout` — Authentication
- `GET/POST /api/favorites` · `DELETE /api/favorites/[songId]` — User favorites
- `GET/POST /api/playlists` · `GET/PATCH/DELETE /api/playlists/[id]` · `POST/DELETE /api/playlists/[id]/songs` — Playlist management
- `POST /api/feedback` — Like / dislike recommendation feedback
