# Architecture & Developer Handover Map

**Project:** Student Dossier & Roll-Number Lookup Portal  
**Repository:** `College-project-`  
**Stack:** React 19 + Vite (TypeScript) · Node.js + Express (TypeScript) · Supabase (PostgreSQL 17)

---

## 1. Architectural Boundaries & Data Flow

```text
+-------------------------------+       HTTP / JSON       +--------------------------------+       Service Role Key       +-----------------------------+
|  client/ (React + Vite)       | ----------------------> |  server/ (Express + Zod)       | --------------------------> |  Supabase (PostgreSQL)      |
|  - Submits & recalls dossiers |   VITE_API_BASE_URL     |  - Normalizes & validates data |   SUPABASE_SERVICE_ROLE_KEY |  - public.students table    |
|  - Zero Supabase secrets      | <---------------------- |  - Maps DB errors to HTTP codes| <-------------------------- |  - RLS enabled (fail-closed)|
+-------------------------------+   200 / 201 / 4xx       +--------------------------------+   Typed Row / PG Error      +-----------------------------+
```

- **Key Isolation Rule:** Browser code in `client/` communicates **only** with the Express API (`VITE_API_BASE_URL`). `SUPABASE_SERVICE_ROLE_KEY` lives exclusively inside `server/.env` and is consumed only by `server/src/lib/supabase.ts`.
- **Single Source of Truth for Types:** `server/src/types/database.ts` is generated directly from Supabase via MCP (`generate_typescript_types`).

---

## 2. Repository Directory Tree

```text
College-project-/
├── .env                                 # Local combined env template (gitignored; never commit)
├── .env.example                         # Documented root environment variable template
├── .gitignore                           # Excludes node_modules, dist caches, and all local .env files
├── ARCHITECTURE.md                      # System map, DB schema, API contracts, and extension rules
├── LICENSE                              # Repository open-source license
├── README.md                            # Project overview, setup instructions, and screenshot slots
├── package.json                         # Root npm workspace manifest and concurrent dev/build scripts
├── package-lock.json                    # Locked dependency tree across root, client, and server workspaces
├── client/
│   ├── .env                             # Local Vite environment variables (gitignored)
│   ├── .env.example                     # Frontend env template documenting VITE_API_BASE_URL
│   ├── index.html                       # Vite HTML entry loading Inter & JetBrains Mono fonts
│   ├── package.json                     # Frontend dependencies (React, Lucide icons, Vite, TypeScript)
│   ├── tsconfig.app.json                # Strict TypeScript compiler config for client/src
│   ├── tsconfig.json                    # TypeScript project references root for client
│   ├── tsconfig.node.json               # TypeScript compiler config for vite.config.ts
│   ├── vite.config.ts                   # Vite dev server (port 5173) and React plugin configuration
│   └── src/
│       ├── App.tsx                      # Root portal shell coordinating health polling and Submit/Lookup state
│       ├── main.tsx                     # React DOM bootstrap importing design tokens and global stylesheet
│       ├── vite-env.d.ts                # Vite client ambient types and typed VITE_API_BASE_URL declaration
│       ├── components/
│       │   ├── DossierCard.tsx          # Student dossier view with verified label, timestamps, and edit trigger
│       │   ├── Header.tsx               # Editorial top bar displaying portal title and connection status text
│       │   ├── LookupView.tsx           # Roll-number search view handling 404 recall, dossier display, and edit toggle
│       │   ├── ModeTabs.tsx             # Underline tab switcher between Submit Student Record and Roll-Number Lookup
│       │   ├── StatusBanner.tsx         # Inline accessible feedback banner for success, 409 conflict, 404, and errors
│       │   └── StudentForm.tsx          # Shared create/edit dossier form with live skill chips and inline validation
│       ├── lib/
│       │   ├── api.ts                   # Typed fetch wrapper and ApiClientError parser for Express endpoints
│       │   └── validation.ts            # Client-side roll normalization, skill parsing, and form validation helpers
│       ├── styles/
│       │   ├── global.css               # Swiss-grid layout, hairline cards, segmented controls, and responsive rules
│       │   └── tokens.css               # Bespoke editorial dark CSS variables (#0A0A0B, #121215, #D97706, #10B981)
│       └── types/
│           └── student.ts               # Shared frontend interfaces, department list, and semester constants
└── server/
    ├── .env                             # Local Express secrets including SUPABASE_SERVICE_ROLE_KEY (gitignored)
    ├── .env.example                     # Backend env template documenting PORT, CLIENT_ORIGIN, and Supabase keys
    ├── package.json                     # Express API dependencies (Express, Supabase JS, Zod, Helmet, CORS, tsx)
    ├── tsconfig.json                    # Strict NodeNext TypeScript configuration for server/src
    └── src/
        ├── app.ts                       # Express app factory wiring Helmet, CORS, JSON parser, routes, and error handler
        ├── index.ts                     # HTTP server entrypoint binding configured PORT
        ├── config/
        │   └── env.ts                   # Loads server/.env reliably and exports validated runtime configuration
        ├── lib/
        │   └── supabase.ts              # Singleton service-role Supabase admin client and database health check
        ├── middleware/
        │   └── errorHandler.ts          # AppError class, Zod issue formatter, JSON parse guard, and 404/500 handlers
        ├── routes/
        │   ├── health.ts                # GET /api/health endpoint reporting API and Supabase connectivity state
        │   └── students.ts              # POST /api/students, GET /api/students/:rollNumber, PUT /api/students/:rollNumber
        ├── types/
        │   ├── database.ts              # Generated Supabase PostgreSQL TypeScript definitions (via Supabase MCP)
        │   └── student.ts               # Server-side StudentRecord aliases and structured ApiErrorBody contract
        └── validation/
            └── studentSchema.ts         # Zod schemas for roll-number normalization, URL checks, skills, and payloads
```

---

## 3. Database Schema & Row Level Security (`public.students`)

**Supabase Project ID:** `fbkjrptfxztgonkbilnv` (`ap-south-1`, PostgreSQL 17)  
**Migration Name:** `create_students_table`

### Columns & Constraints

| Column | Type | Nullable | Default | Constraints & Normalization |
| --- | --- | --- | --- | --- |
| `id` | `uuid` | `NO` | `gen_random_uuid()` | Primary key |
| `roll_number` | `text` | `NO` | — | `UNIQUE` (`students_roll_number_key`), `CHECK (roll_number = upper(btrim(roll_number)) AND roll_number ~ '^[A-Z0-9_-]{3,32}$')` |
| `full_name` | `text` | `NO` | — | `CHECK (char_length(btrim(full_name)) BETWEEN 2 AND 120)` |
| `email` | `text` | `NO` | — | `CHECK (email = lower(btrim(email)) AND email ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$')` |
| `department` | `text` | `NO` | — | `CHECK (char_length(btrim(department)) BETWEEN 2 AND 80)` |
| `semester` | `integer` | `NO` | — | `CHECK (semester BETWEEN 1 AND 6)` |
| `github_url` | `text` | `YES` | `NULL` | `CHECK (github_url IS NULL OR github_url ~* '^https?://')` |
| `portfolio_url` | `text` | `YES` | `NULL` | `CHECK (portfolio_url IS NULL OR portfolio_url ~* '^https?://')` |
| `skills` | `text[]` | `NO` | `'{}'::text[]` | Array of normalized technical skill tags |
| `bio_note` | `text` | `YES` | `NULL` | `CHECK (bio_note IS NULL OR char_length(bio_note) <= 1000)` |
| `created_at` | `timestamptz` | `NO` | `now()` | Immutable creation timestamp |
| `updated_at` | `timestamptz` | `NO` | `now()` | Auto-refreshed via `BEFORE UPDATE` trigger `trg_students_updated_at` |

### Indexes & Triggers

- `students_roll_number_idx`: Unique B-tree index on `public.students (roll_number)` backing `students_roll_number_key` (fast `O(log n)` lookups with zero duplicate-index overhead).
- `public.set_students_updated_at()`: `PL/pgSQL` trigger function with `SET search_path = ''` updating `NEW.updated_at = pg_catalog.now()`.

### RLS Policy Summary

- Row Level Security is enabled on `public.students` (`ALTER TABLE public.students ENABLE ROW LEVEL SECURITY`).
- Direct table privileges for `anon` and `authenticated` roles are revoked (`REVOKE ALL ON TABLE public.students FROM anon, authenticated`) so student emails and dossiers cannot be scraped directly via the public Data API.
- `GRANT ALL ON TABLE public.students TO service_role` with policy `"Service role manages student dossiers"` (`FOR ALL TO service_role USING (true) WITH CHECK (true)`). All reads and writes go through the Express backend.

---

## 4. API Contract Table

Base URL (local dev): `http://localhost:5000/api`

| Method | Route | Request Body / Params | Success Response | Error Status Codes |
| --- | --- | --- | --- | --- |
| `GET` | `/api/health` | None | `200 OK` `{ status, service, timestamp, database: { configured, status } }` | `500` Unexpected failure |
| `POST` | `/api/students` | JSON: `{ roll_number, full_name, email, department, semester, github_url?, portfolio_url?, skills?, bio_note? }` | `201 Created` `{ data: StudentRecord, message }` | `400` (`VALIDATION_ERROR` / `INVALID_JSON`), `409` (`DUPLICATE_ROLL_NUMBER`), `503` (`DATABASE_NOT_CONFIGURED`), `500` |
| `GET` | `/api/students/:rollNumber` | Path param: `:rollNumber` (case-insensitive, uppercase normalized) | `200 OK` `{ data: StudentRecord }` | `400` (`INVALID_ROLL_NUMBER`), `404` (`STUDENT_NOT_FOUND`), `503` (`DATABASE_NOT_CONFIGURED`), `500` |
| `PUT` | `/api/students/:rollNumber` | Path param: `:rollNumber`; JSON: `{ full_name, email, department, semester, github_url?, portfolio_url?, skills?, bio_note? }` | `200 OK` `{ data: StudentRecord, message }` | `400` (`VALIDATION_ERROR` / `INVALID_ROLL_NUMBER` / `ROLL_NUMBER_IMMUTABLE` / `INVALID_JSON`), `404` (`STUDENT_NOT_FOUND`), `503`, `500` |

### Error Payload Structure

```json
{
  "error": "Human-readable explanation",
  "code": "DUPLICATE_ROLL_NUMBER",
  "roll_number": "24DCE042",
  "details": [{ "field": "email", "message": "Enter a valid email address." }]
}
```

---

## 5. UI Design Tokens (Editorial Dark)

Defined in `client/src/styles/tokens.css`:

- **Canvas:** `#0A0A0B` | **Card Surface:** `#121215` with `1px solid #222226` hairline
- **Input Surface:** `#18181C` with `#2E2E34` border and `#E4E4E7` focus ring
- **Text:** `#F4F4F5` primary, `#A1A1AA` secondary, `#71717A` tertiary
- **Accents:** `#D97706` (hover `#B45309`) primary action amber; `#10B981` emerald for verified lookup/API status
- **Fonts:** `Inter` (UI) and `JetBrains Mono` (roll numbers, endpoints, badges, timestamps)

---

## 6. Local Run Commands

Run from `College-project-/`:

```bash
# 1. Install dependencies across root, client, and server workspaces
npm install

# 2. Configure secrets (paste SUPABASE_SERVICE_ROLE_KEY into server/.env)
#    client/.env already defaults VITE_API_BASE_URL=http://localhost:5000/api

# 3. Start both Express API (:5000) and Vite React client (:5173)
npm run dev

# 4. Run full TypeScript checks and production builds
npm run typecheck
npm run build
```

---

## 7. Extension Guide for Developers & AI Agents

1. **Adding a Database Column:**
   - Apply DDL via Supabase migration (`apply_migration`), preserving `CHECK` constraints and keeping `public.students` locked under RLS.
   - Re-run `generate_typescript_types` into `server/src/types/database.ts` immediately.
   - Update `server/src/validation/studentSchema.ts`, `client/src/types/student.ts`, `client/src/lib/validation.ts`, `StudentForm.tsx`, and `DossierCard.tsx` together so validation stays symmetrical.
2. **Adding an API Endpoint:**
   - Mount new routers in `server/src/app.ts` under `/api/...`, throw `AppError` for structured `4xx` errors, and update the API Contract Table in this file.
3. **Security Guardrails:**
   - Never import Supabase client libraries into `client/` with a secret key.
   - Never commit `.env`, `server/.env`, or `client/.env`. Always keep `.env.example` files synced when adding new environment variables.
4. **UI Aesthetic Guardrails:**
   - Reuse tokens from `client/src/styles/tokens.css`. Avoid neon gradients, glassmorphism blur cards, emoji headings, or browser `alert()` dialogs.
