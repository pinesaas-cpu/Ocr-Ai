# PROJECT SPECIFICATION: AI Travel Growth Toolkit (SaaS)

## 1. Project Overview
We are building a B2B SaaS application tailored for Student Visa and Travel Agencies. The core value proposition is automating manual passport/document data entry using AI (OpenAI GPT-4o Vision) with 100% accuracy, alongside an AI marketing content generator.

## 2. Tech Stack Requirements
DO NOT deviate from this stack without explicit permission.
* **Monorepo Structure:** Recommended (e.g., Turborepo or npm workspaces) with `/apps/web` and `/apps/api`.
* **Frontend:** Next.js (App Router), React, TailwindCSS, Zustand (State Management), Lucide React (Icons), PapaParse (CSV Export).
* **Backend:** NestJS (TypeScript).
* **Database & Auth:** Supabase (PostgreSQL, Supabase Auth, Supabase Storage).
* **Queue System:** BullMQ backed by Upstash Redis.
* **Real-time:** Server-Sent Events (SSE) or Redis Pub/Sub for job progress.
* **AI:** OpenAI API (`gpt-4o` for structured vision extraction, `gpt-4o-mini` for text generation).
* **Payments:** Stripe.

---

## 3. Database Schema (Supabase PostgreSQL)
Initialize the database with the following structure:

1.  `users`: id (UUID, PK), email, agency_name, stripe_customer_id, created_at.
2.  `subscriptions`: user_id (FK), tier (enum: 'free', 'pro', 'agency'), credits_used (int), credits_limit (int), status (string), current_period_end (timestamp).
3.  `documents`: id (UUID, PK), user_id (FK), status (enum: 'pending', 'processing', 'completed', 'failed'), extracted_data (JSONB), original_file_url (text), created_at.
4.  `marketing_logs`: id (UUID, PK), user_id (FK), prompt_type, generated_content (text), created_at.

*Note: Enforce Row Level Security (RLS) so users can only access their own agency's data.*

---

## 4. Backend Architecture (NestJS - `/apps/api`)

### Core Modules to Generate:
1.  **AuthModule:** Global guard verifying Supabase JWT tokens via `@supabase/supabase-js`.
2.  **StripeModule:** Webhook listener (`/stripe/webhook`) to update `subscriptions` table upon successful payment or renewal.
3.  **QueueModule:** BullMQ setup connecting to `REDIS_URL`.
4.  **DocumentModule:**
    * `POST /documents/upload`: Accepts file, uploads to Supabase Storage (temp bucket), creates `documents` DB row, adds job to BullMQ, returns `jobId`.
    * `GET /documents/status/:id`: SSE endpoint streaming job progress to frontend.
    * **DocumentProcessor (BullMQ Worker):** Downloads image URL, sends to OpenAI, updates DB with JSONB result, triggers SSE completion, deletes file from Supabase Storage (Ephemeral storage rule).
5.  **MarketingModule:** `POST /marketing/generate` -> Calls `gpt-4o-mini`, saves to `marketing_logs`, returns text.

### OpenAI Structured Output Schema (CRITICAL):
When the BullMQ worker calls OpenAI `gpt-4o` for passport extraction, it MUST use `strict: true` and `response_format: { type: "json_schema" }` with this exact schema:
{
  "name": "passport_extraction",
  "strict": true,
  "schema": {
    "type": "object",
    "properties": {
      "document_type": { "type": "string" },
      "document_number": { "type": ["string", "null"] },
      "surname": { "type": ["string", "null"] },
      "given_names": { "type": ["string", "null"] },
      "date_of_birth": { "type": ["string", "null"], "description": "YYYY-MM-DD" },
      "date_of_expiry": { "type": ["string", "null"], "description": "YYYY-MM-DD" },
      "mrz_code": { "type": ["string", "null"] },
      "confidence_score": { "type": "number" },
      "requires_human_review": { "type": "boolean", "description": "True if any field is null or unclear" }
    },
    "required": ["document_type", "document_number", "surname", "given_names", "date_of_birth", "date_of_expiry", "mrz_code", "confidence_score", "requires_human_review"],
    "additionalProperties": false
  }
}

---

## 5. Frontend Architecture (Next.js - `/apps/web`)

### State Management (Zustand):
Create `useDocumentStore` to hold:
- `currentJobId`, `status` (uploading, processing, review, done).
- `extractedData` (mapped to the JSON schema above).
- `updateField(key, value)` action for real-time edits.

### Key UI Components to Generate:
1.  **Dashboard Layout:** Sidebar with Navigation and a Credit Usage Progress Bar.
2.  **Upload Dropzone:** Drag & drop UI restricting to images/PDFs < 5MB.
3.  **VerificationScreen (Split UI):**
    * *Left Pane:* Image viewer displaying the uploaded document (implement zoom/pan if possible).
    * *Right Pane:* Form inputs mapped to `extractedData`. If `requires_human_review` is true, display a warning banner. Highlight any input field that is `null` in red.
    * *Sticky Footer:* "Approve & Export CSV" button that triggers PapaParse to download a `.csv` file.

---

## 6. Execution Steps for Claude Code
Please execute the build in the following order. Do not proceed to the next step until the current step is fully functional and confirmed by the user.

* **Step 1:** Scaffold the Monorepo, Next.js, and NestJS environments. Setup ESLint and Prettier.
* **Step 2:** Generate the Supabase SQL migration file for the database schema and RLS policies.
* **Step 3:** Implement the NestJS Auth Guard and Next.js Login/Register pages using Supabase Auth.
* **Step 4:** Implement the NestJS DocumentModule (File Upload API, Supabase Storage integration).
* **Step 5:** Implement the BullMQ Redis queue and the OpenAI integration worker in NestJS.
* **Step 6:** Build the Next.js Frontend Upload UI and the Zustand State store.
* **Step 7:** Build the Split-Screen Verification UI and CSV Export logic.
* **Step 8:** Implement the AI Marketing Generator UI and API endpoint.
* **Step 9:** Implement Stripe Subscriptions and the backend Credit-checking guard logic.