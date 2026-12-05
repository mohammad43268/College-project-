# Student Dossier & Roll-Number Lookup Portal

A utility-first academic registry and student dossier portal built with **React + Vite (TypeScript)**, **Node.js + Express (TypeScript)**, and **Supabase (PostgreSQL)**. Students submit a structured academic dossier once using their unique roll number (e.g., `24DCE042`) and can recall or update their record at any time via instant roll-number lookup.

---

## Tech Stack

- **Frontend:** React 19, Vite 6, TypeScript, Lucide Icons, custom CSS design-token system (`Inter` + `JetBrains Mono`)
- **Backend:** Node.js, Express 4, TypeScript, Zod validation, Helmet, CORS
- **Database:** Supabase PostgreSQL 17 with Row Level Security (RLS), `CHECK` constraints, and `updated_at` trigger

---

## Core Features

- **Mode 1 — Submit Student Record (`POST /api/students`):**
  - Captures `roll_number` (uppercase-normalized unique key), `full_name`, `email`, `department`, `semester` (`1–6`), optional `github_url` and `portfolio_url`, comma-separated `skills` (`text[]` with live chip preview), and `bio_note`.
  - Gracefully handles `409 Conflict` duplicate roll numbers with a one-click jump to Lookup & Edit, and highlights `400 Bad Request` field validation errors inline.
- **Mode 2 — Roll-Number Lookup & Instant Recall (`GET` / `PUT /api/students/:rollNumber`):**
  - Normalizes queries to uppercase and renders a verified **Student Dossier Card** with timestamps (`created_at`, `updated_at`) and inline dossier editing.
  - Handles `404 Not Found` cleanly with a quick action to register the missing roll number.
- **Strict Secret Isolation:**
  - `SUPABASE_SERVICE_ROLE_KEY` is stored and used exclusively in `server/`. Browser code never touches privileged database credentials.

---

## Project Setup

### 1. Prerequisites

- Node.js `v20+` (verified with `v24.18.0`) and `npm`
- A Supabase project with the `students` migration applied (already provisioned on `fbkjrptfxztgonkbilnv`)

### 2. Install Dependencies

From the repository root (`College-project-/`):

```bash
npm install
```

### 3. Configure Environment Variables

Local `.env` templates exist in root, `server/`, and `client/` (all gitignored):

- **`server/.env`** (copy from `server/.env.example`):
  ```env
  PORT=5000
  CLIENT_ORIGIN=http://localhost:5173
  SUPABASE_URL=https://your-project-ref.supabase.co
  SUPABASE_ANON_KEY=your-anon-key
  SUPABASE_SERVICE_ROLE_KEY=your-service-role-key
  ```
- **`client/.env`** (copy from `client/.env.example`):
  ```env
  VITE_API_BASE_URL=http://localhost:5000/api
  ```

> Never commit `.env`, `server/.env`, or `client/.env` to Git.

### 4. Run Locally

```bash
# Start both Express backend (:5000) and Vite React frontend (:5173)
npm run dev
```

Or run each workspace separately:

```bash
npm run dev:server
npm run dev:client
```

### 5. Typecheck & Production Build

```bash
npm run typecheck
npm run build
```

---

## API Endpoints

| Method | Endpoint | Purpose |
| --- | --- | --- |
| `GET` | `/api/health` | Server & Supabase connectivity status |
| `POST` | `/api/students` | Register a new student dossier (`201`, `400`, `409`) |
| `GET` | `/api/students/:rollNumber` | Lookup student dossier by roll number (`200`, `400`, `404`) |
| `PUT` | `/api/students/:rollNumber` | Update an existing student dossier (`200`, `400`, `404`) |

See [`ARCHITECTURE.md`](./ARCHITECTURE.md) for the complete file map, PostgreSQL schema, RLS policies, and extension guide.

---

## Screenshots

| View | Screenshot Placeholder |
| --- | --- |
| **Submit Student Record (Mode 1)** | `![Submit Student Record](./docs/screenshots/submit-mode.png)` *(Add screenshot)* |
| **Roll-Number Lookup & Dossier Card (Mode 2)** | `![Student Dossier Card](./docs/screenshots/lookup-dossier.png)` *(Add screenshot)* |
| **Duplicate Roll-Number Conflict (`409`)** | `![Conflict Handling](./docs/screenshots/conflict-state.png)` *(Add screenshot)* |
