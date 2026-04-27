# UniPlatform | Campus Radar

UniPlatform is a real-time campus community platform built for students of FSM (Faculté des Sciences de Monastir). It combines a social feed, incident reporting, messaging, freelance opportunities, moderation tools, and an AI assistant in one student-focused app.

## Features

### Core Identity

- Secure email/password authentication with Supabase Auth.
- Student profiles with full name, username, field, level, avatar, cover image, XP, badges, and verification state.
- Role-based access for regular users and admins.
- Ban/suspension support with reason and expiration date.

### Campus Community

- Real-time global feed for posts, questions, resources, images, and PDFs.
- Upvotes/downvotes, comments, reposts, and profile activity.
- Suggested users and friendship requests.
- Direct one-to-one messaging with unread indicators.

### Campus Radar

- Incident reporting for hardware failures, teacher absence, campus issues, and other problems.
- Community verification votes with yes/no progress.
- Admin dashboard for reviewing and deleting reports.

### Freelance Space

- Student job board for freelance missions.
- Client-side job posting and application review.
- Professional hub with posts, votes, reposts, and talent suggestions.

### Admin Command Center

- User management and suspension tools.
- Verification request approval/rejection.
- Release notes management for update announcements.
- Freelance/admin monitoring panels.

### AI Assistant

- Supabase Edge Function powered chat assistant.
- Daily AI credit handling.
- Campus-aware context from recent Radar reports.

### Desktop App

- Electron desktop shell.
- Custom frameless title bar.
- Splash/update window.
- Electron auto-update support.

## Tech Stack

- Frontend: React, Vite, React Router
- Styling: Tailwind CSS, custom CSS variables, dark/light theme
- Animation: Framer Motion, Lenis
- Backend: Supabase PostgreSQL, Auth, Storage, Realtime, Edge Functions
- Desktop: Electron, electron-builder, electron-updater
- AI: Groq-compatible chat completions through a Supabase Edge Function

## Project Structure

```text
src/
  components/      Reusable UI and feature components
  context/         Auth and theme providers
  layouts/         Shared route layouts
  pages/           Main app pages
  constants/       Badge and app constants
electron/          Electron main/preload process files
public/            Static assets and splash page
supabase/          Supabase config and Edge Functions
docs/              Project documentation
```

## Database Documentation

The inferred Supabase schema is documented in:

```text
docs/database-schema.md
```

The project currently uses a hosted Supabase database. SQL migrations are not yet committed, so the schema document is based on the application code and should be verified against the Supabase dashboard before production handoff.

## Getting Started

### Prerequisites

- Node.js and npm
- A Supabase project
- Supabase URL and anon key

### Installation

```bash
npm install
```

Create a local environment file:

```bash
cp .env.example .env.local
```

Then set:

```text
VITE_SUPABASE_URL=your_supabase_project_url
VITE_SUPABASE_ANON_KEY=your_supabase_anon_key
```

### Development

Run the web app:

```bash
npm run dev
```

Run the Electron app in development:

```bash
npm run electron:dev
```

### Build

Build the web app:

```bash
npm run build
```

Build the Electron app:

```bash
npm run electron:build
```

## Roadmap

- [x] Sprint 1: UI setup and database schema initialization
- [x] Sprint 2: Authentication, user profiles, and RLS security
- [x] Sprint 3: Real-time feed, Campus Radar, and admin dashboard
- [x] Freelance Space: student job board and professional hub
- [x] AI assistant with campus context
- [ ] Supabase migrations committed under `supabase/migrations/`
- [ ] Final lint cleanup and presentation polish

## Notes

- Keep `.env.local`, `.env.production`, Supabase local temp files, and Electron release builds out of Git.
- Before final delivery, review security-sensitive code and make sure no private keys or access tokens are shipped in the Electron bundle.
