# StudyAI — AI-Powered Study Recommendation System

A production-ready, fully serverless SaaS application built with **Next.js 14 App Router**, **Clerk**, **Prisma + PostgreSQL**, **Recharts**, and **Framer Motion**. Deployable to Vercel in minutes.

---

## 📸 Features

| Feature | Details |
|---|---|
| 🔐 **Authentication** | Clerk (sign-in / sign-up / session handling) |
| 📊 **Marks Entry** | Manual entry or CSV drag-and-drop upload |
| 🤖 **AI Analysis** | Rule-based engine: Weak (<50%), Average (50–75%), Strong (>75%) |
| 💡 **Recommendations** | Prioritized action cards with curated resources |
| 📅 **Study Plan** | Auto-generated weekly schedule from your scores |
| 📈 **Progress Tracking** | Week-over-week improvement charts |
| 🌙 **Dark / Light Mode** | Toggleable theme via next-themes |
| ✨ **Premium UI** | Framer Motion animations, Recharts, shadcn/ui |

---

## 🗂 Project Structure

```
studyai/
├── app/
│   ├── api/
│   │   ├── marks/route.ts          # POST: submit marks, GET: fetch history
│   │   ├── analysis/route.ts       # GET: analysis summary + charts data
│   │   ├── recommendations/route.ts # GET: fetch recs, PATCH: mark complete
│   │   └── auth/sync/route.ts      # POST: sync Clerk user to DB
│   ├── dashboard/
│   │   ├── layout.tsx              # Sidebar + auth guard
│   │   ├── page.tsx                # Overview dashboard
│   │   ├── upload/page.tsx         # Marks entry form
│   │   ├── analysis/page.tsx       # Detailed subject breakdown
│   │   ├── recommendations/page.tsx # Prioritized recommendations
│   │   ├── progress/page.tsx       # Weekly progress tracker
│   │   └── study-plan/page.tsx     # Auto-generated study plan
│   ├── sign-in/[[...sign-in]]/page.tsx
│   ├── sign-up/[[...sign-up]]/page.tsx
│   ├── layout.tsx                  # Root layout (Clerk + ThemeProvider)
│   ├── page.tsx                    # Landing page
│   └── globals.css                 # Design tokens & CSS variables
├── components/
│   ├── ui/                         # shadcn/ui primitives
│   ├── layout/
│   │   ├── sidebar.tsx             # Collapsible animated sidebar
│   │   └── header.tsx              # Sticky header + theme toggle
│   ├── dashboard/
│   │   ├── stats-card.tsx          # Animated metric card
│   │   ├── marks-form.tsx          # Manual + CSV entry form
│   │   └── recommendation-card.tsx # Actionable recommendation card
│   └── charts/
│       ├── performance-chart.tsx   # Subject bar chart (Recharts)
│       └── weekly-chart.tsx        # Progress area chart (Recharts)
├── lib/
│   ├── prisma.ts                   # Prisma singleton
│   ├── analysis.ts                 # Classification + recommendation engine
│   └── utils.ts                   # Helpers (cn, CSV parse, grade calc)
├── types/index.ts                  # TypeScript types
├── prisma/schema.prisma            # Database schema
├── middleware.ts                   # Clerk auth middleware
├── vercel.json                     # Vercel deployment config
└── .env.example                    # Environment variable template
```

---

## ⚡ Quick Start (Local)

### 1. Clone and install

```bash
git clone <your-repo>
cd studyai
npm install
```

### 2. Set up environment variables

```bash
cp .env.example .env.local
```

Fill in **all** the values (see section below).

### 3. Set up the database

Push the Prisma schema to your database:

```bash
npx prisma generate
npx prisma db push
```

Optionally open Prisma Studio:

```bash
npx prisma studio
```

### 4. Run the dev server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

---

## 🔑 Environment Variables

Create `.env.local` with the following:

```env
# ── PostgreSQL (Neon recommended) ──────────────────────────
DATABASE_URL="postgresql://user:password@host:5432/studyai?sslmode=require"

# ── Clerk Authentication ────────────────────────────────────
NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY="pk_test_..."
CLERK_SECRET_KEY="sk_test_..."
NEXT_PUBLIC_CLERK_SIGN_IN_URL="/sign-in"
NEXT_PUBLIC_CLERK_SIGN_UP_URL="/sign-up"
NEXT_PUBLIC_CLERK_AFTER_SIGN_IN_URL="/dashboard"
NEXT_PUBLIC_CLERK_AFTER_SIGN_UP_URL="/dashboard"

# ── App URL ─────────────────────────────────────────────────
NEXT_PUBLIC_APP_URL="http://localhost:3000"
```

### Where to get these:

| Variable | Source |
|---|---|
| `DATABASE_URL` | [neon.tech](https://neon.tech) → Create project → Connection string |
| `CLERK_*` | [clerk.com](https://clerk.com) → Create app → API Keys |

---

## 🚀 Deploy to Vercel

### Option A: One-click (via Vercel CLI)

```bash
npm i -g vercel
vercel
```

Follow the prompts. When asked about environment variables, add them one by one.

### Option B: GitHub integration (recommended)

1. Push your code to GitHub
2. Go to [vercel.com/new](https://vercel.com/new)
3. Import your GitHub repository
4. Add all environment variables in the Vercel dashboard
5. Set the **Build Command** to: `prisma generate && next build`
6. Click **Deploy**

### Post-deploy: Push DB schema

After your first deploy, run:

```bash
# With Vercel CLI + env vars loaded:
npx vercel env pull .env.local
npx prisma db push
```

Or use the Neon dashboard to run migrations directly.

---

## 🗄 Database Setup (Neon — Recommended)

1. Go to [neon.tech](https://neon.tech) and create a free account
2. Create a new project → copy the **connection string**
3. Paste it as `DATABASE_URL` in your `.env.local`
4. Run `npx prisma db push` to create all tables

**Neon is serverless PostgreSQL** — perfect for Vercel since it scales to zero and has no cold-start issues on the DB side.

---

## 🔐 Clerk Setup

1. Go to [clerk.com](https://clerk.com) → Create application
2. Choose sign-in methods (Email, Google, GitHub, etc.)
3. Copy **Publishable Key** and **Secret Key**
4. In Clerk dashboard → **Paths**, configure:
   - Sign-in URL: `/sign-in`
   - Sign-up URL: `/sign-up`
   - After sign-in: `/dashboard`
   - After sign-up: `/dashboard`

---

## 📋 CSV Upload Format

The CSV file must follow this format:

```csv
Subject,Marks,Max Marks
Mathematics,72,100
Physics,45,100
Chemistry,83,100
English,65,100
History,55,100
```

- **Subject**: Name of the subject (string)
- **Marks**: Score obtained (number)
- **Max Marks**: Maximum possible score (optional, defaults to 100)

Download the template from the Upload page inside the app.

---

## 🤖 Analysis Engine

The recommendation engine in `lib/analysis.ts` classifies each subject:

| Category | Percentage Range | Priority |
|---|---|---|
| 🔴 Weak | < 50% | High — immediate attention |
| 🟡 Average | 50% – 75% | Medium — room for growth |
| 🟢 Strong | > 75% | Low — maintenance mode |

For each category, the engine generates:
- **Weak**: 4 recommendations (fundamentals, daily practice, concept maps, assessments)
- **Average**: 3 recommendations (advanced problems, targeted reading, exam strategy)
- **Strong**: 2 recommendations (competition problems, advanced topics)

Each recommendation includes curated resource links for 7+ subjects (Math, Physics, Chemistry, Biology, English, History, CS) with generic fallbacks.

---

## 🎨 Design System

| Token | Value |
|---|---|
| Font | DM Sans (body) + Instrument Serif (display) |
| Primary color | Brand blue `#4c6ef5` |
| Border radius | 10px |
| Animation | Framer Motion (spring/ease curves) |
| Charts | Recharts with custom tooltips |
| Theme | CSS variables (dark/light) |

---

## 🔌 API Reference

### `POST /api/marks`
Submit marks for analysis.

**Body:**
```json
{
  "subjects": [
    { "subject": "Mathematics", "marks": 72, "maxMarks": 100 }
  ],
  "exam": "Mid-term",
  "semester": "Semester 1"
}
```

**Response:**
```json
{
  "success": true,
  "data": [...marksEntries],
  "message": "Analyzed 5 subjects successfully"
}
```

### `GET /api/marks`
Fetch authenticated user's marks history.

### `GET /api/analysis`
Full analysis summary including chart data, study plan, and weekly progress.

### `GET /api/recommendations`
Fetch all recommendations. Supports `?priority=HIGH&completed=false` filters.

### `PATCH /api/recommendations`
Mark a recommendation as complete/incomplete.

**Body:** `{ "id": "rec_id", "completed": true }`

---

## 🧩 Optional: ML Service (FastAPI)

You can extend the rule-based engine with a real ML model hosted on Render or Railway.

**`ml-service/main.py` (FastAPI example):**

```python
from fastapi import FastAPI
from pydantic import BaseModel
import numpy as np

app = FastAPI()

class MarksInput(BaseModel):
    subjects: list[dict]

@app.post("/predict")
def predict(data: MarksInput):
    # Your ML model logic here
    # e.g., sklearn model, weighted scoring, neural net
    results = []
    for s in data.subjects:
        pct = (s["marks"] / s.get("maxMarks", 100)) * 100
        results.append({
            "subject": s["subject"],
            "percentage": pct,
            "confidence": 0.92,
            "priority_hours": max(1, int((75 - pct) / 10)) if pct < 75 else 1
        })
    return {"predictions": results}
```

Deploy to [render.com](https://render.com), then add `ML_SERVICE_URL` to your `.env.local` and call it from `/api/analysis`.

---

## 🏗 Architecture Diagram

```
Browser
  │
  ├── Next.js App Router (Vercel Edge/Serverless)
  │     ├── /app/dashboard/* (Server Components — SSR)
  │     ├── /app/api/*       (Serverless Functions)
  │     └── Clerk Middleware  (Edge Function)
  │
  ├── Clerk (Auth SaaS)
  │
  └── Neon PostgreSQL (Serverless DB)
        └── Prisma ORM
```

**No long-running servers. No Express. 100% Vercel-compatible.**

---

## 📦 Tech Stack Summary

| Layer | Technology |
|---|---|
| Framework | Next.js 14 (App Router) |
| Language | TypeScript |
| Styling | Tailwind CSS + shadcn/ui |
| Animations | Framer Motion |
| Charts | Recharts |
| Auth | Clerk |
| Database | PostgreSQL (Neon) |
| ORM | Prisma |
| Deployment | Vercel |
| Fonts | DM Sans + Instrument Serif |

---

## 📄 License

MIT — free to use and modify.
