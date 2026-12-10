# Lost & Found Detective

An AI-powered campus Lost & Found investigation board built with **Next.js (App Router)**, **TypeScript**, **Tailwind CSS**, JSON file storage, and a **five-stage workflow with Gemini-assisted vision and matching**.

## Architecture

- **Storage (`lib/storage.ts`, `lib/seed.ts`)**: JSON file store (`data/store.json`) pre-seeded with 12 lost reports and 12 found evidence submissions (6 true pairs + 6 distractors per side across 8 categories) and 6 campus zones with adjacency scoring.
- **Shared Gemini Helper (`lib/llm.ts`)**: `callLLM(systemPrompt, userPrompt, imageBase64?)` invokes `gemini-2.5-flash`, strips markdown fences, parses JSON, and cleanly falls back when `GEMINI_API_KEY` is absent or unreachable.
- **Multi-Agent Pipeline (`lib/agents/`)**:
  1. **Vision Agent** (`vision.ts`): Extracts category, title, color, brand, redacted `public_description`, sealed `private_details`, and PII flag from photo + text.
  2. **Matcher Agent** (`matcher.ts`): Scores open found items out of 100 (`25` category, `40` text similarity, `20` campus zone closeness, `15` time gap), picks top 3, and generates honest reasons + doubts.
  3. **Verifier Agent** (`verifier.ts`): Generates 3 non-revealing ownership questions from `private_details` and grades each answer against its assigned clue (accepting minor typos; `>= 2/3` required).
  4. **Fraud Guard** (`fraudGuard.ts`): Deterministic rule engine (no LLM) flagging repeated failures on the same item (`>= 2`), high-frequency claiming (`> 3/hour`), and public-description-only echoing.
  5. **Notifier Agent** (`notifier.ts`): Issues a 6-character pickup code and Campus Help Desk pickup window without exposing personal contact info.

## Setup & Running Locally

1. Install dependencies:
   ```bash
   npm install
   ```
2. Add your API keys to `.env`:
   ```env
   GEMINI_API_KEY=your_gemini_key_here
   JEV_API_KEY=your_typesafe_jev_key_here
   LFD_SESSION_SECRET=replace_with_a_random_secret_of_at_least_32_characters
   ```
   *(If `GEMINI_API_KEY` is omitted, agents fall back locally; if `JEV_API_KEY` is omitted or times out, regular found-item search stays active and the UI shows `"Match suggestions unavailable."`)*
3. Start the dev server:
   ```bash
   npm run dev -- --webpack
   ```
4. Open [http://localhost:3000](http://localhost:3000).

---

## 2-Minute Demo Script

1. **0:00 – 0:25 | Case Board & Privacy (`/`)**
   - Show the dark "detective case file" board with **12 Lost Reports** and **12 Found Evidence** submissions.
   - Point out the **ID Blurred** privacy shield on student ID cards (`L-06`, `F-06`, `F-09`) and explain that `private_details` are never exposed in public APIs or cards.
   - Open the **Agent Log** drawer to see public activity counts and agent names.

2. **0:25 – 0:55 | One-Click Demo Story (`Run Demo Story` on `/`)**
   - Click **Run Demo Story** to execute the prepared scenario: a student loses a black Tommy Hilfiger wallet near the **Library**, where `F-07` is already logged.
   - Walk through the 4-stage timeline card: **Vision Agent** extraction -> **Matcher Agent** pairing with `F-07` -> **Verifier & FraudGuard** (`3/3` clues matched, `0` flags) -> **Notifier Agent** issuing the 6-character Campus Help Desk pickup code.

3. **0:55 – 1:35 | Live Report, Match & Interactive Quiz (`/report`, `/matches`, `/verify/[matchId]`)**
   - Sign in first. New reports are linked to the account that submits them. Seed reports remain browseable and the demo uses a separate in-memory seed store.
   - Click **Report Lost Item** and submit a photo/description (e.g., Hydro Flask navy bottle near Library) to show **Vision Agent Extraction** appearing in real time with PII scrubbing.
   - Click **Inspect Matches & Claim** to inspect the side-by-side Lost vs Found cards, circular confidence gauge, reason chips, and muted doubts.
   - Click **Claim & Verify** and step through the 1-by-1 ownership challenge questions (`Question 1 of 3` -> `2 of 3` -> `3 of 3`) to show either the teal **Pickup Pass** or **Fraud Guard** red flags if public text is echoed.

4. **1:35 – 2:00 | Campus Loss Heatmap (`/insights`)**
   - Open **Insights** to show the **Campus Zone × Time Window Matrix** and **Category Frequency** bars, highlighting peak loss hotspots across Library, Canteen, and Sports Ground.

## Help desk pickup

Set LFD_STAFF_USER_IDS to the designated staff members’ Supabase user IDs. Staff can sign in and open /pickup to record a handover using the match ID and code. Passes expire after 48 hours. The JSON store supports a single server process.

## Vercel storage

Apply the SQL migration in supabase/migrations before deploying. Set NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SECRET_KEY in the Vercel Production environment. Keep the storage key server-only. The first request initializes the database with synthetic seed data. Existing local reports are kept in the local file and require a separate migration if they should be copied to production. For local database testing, set LFD_STORE_BACKEND=supabase.
