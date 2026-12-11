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

