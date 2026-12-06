# ChatInsight

AI-powered customer feedback analytics platform for a final-year B.Tech CSE project.

**Stack:** React + Vite · Tailwind CSS · Node.js + Express · MongoDB · Google Gemini · Recharts

Turn **customer feedback into business intelligence** with dashboards, CSV import, monthly reports, and model evaluation. Demo seed data is always labelled separately from live **Gemini** analysis.

## Prerequisites

- Node.js 18+
- npm
- Optional: MongoDB (Docker Compose included) — or `USE_MEMORY_DB=true` for local demos
- Optional: [Google Gemini API key](https://aistudio.google.com/apikey) for AI analysis, insights, reports, and evaluation

## Quick start

### 0. Optional persistent MongoDB

```bash
docker compose up -d
```

Then in `backend/.env` set:

```env
MONGODB_URI=mongodb://127.0.0.1:27017/chatinsight
USE_MEMORY_DB=false
```

If Docker is unavailable, leave `USE_MEMORY_DB=true` (data resets when the API process stops).

### 1. Backend

```bash
cd backend
cp .env.example .env
npm install
npm run dev
```

API base: [http://localhost:5001/api](http://localhost:5001/api)  
Health check: [http://localhost:5001/api/health](http://localhost:5001/api/health)

With `SEED_ON_START=true` (default in `.env.example`), the API seeds:

- ~1,000 demo feedback rows (`isDemo` / `analysisSource: demo`)
- ~50 pending rows for live Gemini testing
- Admin user: **admin@chatinsight.local** / **Admin@123**

Manual re-seed (wipes/rebuilds depending on script options):

```bash
cd backend && npm run seed
```

### 2. Frontend

```bash
cd frontend
npm install
npm run dev
```

App: [http://localhost:5173](http://localhost:5173)

Vite proxies `/api` → `http://localhost:5001` (see `frontend/vite.config.js`).

From the repo root you can also run `npm run dev:backend` / `npm run dev:frontend`.

### 3. Sign in

Open the app → **Sign in** with the seed admin (or **Register** a new analyst account).

Analytics routes require JWT; the frontend stores the token in `localStorage` and attaches `Authorization: Bearer …` on each request.

### 4. Sample CSV import

Use `backend/src/data/sample-feedback.csv` on the **Import Dataset** page to verify preprocessing (duplicates + short/invalid rows).

## Environment variables

### Backend (`backend/.env`)

| Variable | Purpose |
|---|---|
| `PORT` | API port (default `5001`) |
| `MONGODB_URI` | MongoDB connection string (leave empty if using memory DB) |
| `USE_MEMORY_DB` | `true` to use mongodb-memory-server when URI is empty |
| `GEMINI_API_KEY` | Enables Gemini sentiment/topics, insights, reports, evaluation |
| `JWT_SECRET` | Signing secret for auth tokens |
| `JWT_EXPIRES_IN` | Token TTL (e.g. `7d`) |
| `SEED_ON_START` | Seed demo user + feedback on startup |
| `BATCH_SIZE` / `GEMINI_CONCURRENCY` | Import / batch analysis tuning |

### Frontend (`frontend/.env` optional)

| Variable | Purpose |
|---|---|
| `VITE_API_BASE_URL` | Override API base (default `/api` via Vite proxy) |

## Gemini configuration

Without `GEMINI_API_KEY`, the UI still works for:

- Demo-labelled analytics
- Feedback browse/import
- Health and settings

Endpoints that need Gemini return **503** with `code: GEMINI_NOT_CONFIGURED`. The UI shows a clear configuration banner — it never fakes Gemini output.

After adding the key, restart the backend and use **Re-analyse**, **AI Insights**, **Monthly Reports**, or **Model Evaluation → Run**.

## API overview (prefix `/api`)

| Area | Endpoints |
|---|---|
| Auth | `POST /auth/register`, `POST /auth/login`, `GET /auth/me` |
| Health | `GET /health` |
| Feedback | `GET /feedback`, `GET /feedback/:id`, `POST /feedback`, `DELETE /feedback/:id`, `POST /feedback/:id/analyze` |
| Import | `POST /import/csv`, `GET /import/:jobId/status`, `POST /import/:jobId/start-analysis` |
| Analytics | `GET /analytics/overview`, `sentiment`, `topics`, `channels`, `trends` (JWT) |
| AI | `POST /ai/analyze`, `POST /ai/analyze-batch`, `POST /ai/generate-insights` |
| Reports | `POST /reports/generate`, `GET /reports`, `GET /reports/:id`, `GET /reports/:id/pdf` |
| Evaluation | `GET /evaluation/benchmarks`, `POST/GET /evaluation/samples`, `POST /evaluation/run` |

Query params for feedback: `search`, `sentiment`, `topic`, `channel`, `from`, `to`, `status`, `page`, `limit`, `sort`.

Analytics: `range` (`7d`, `30d`, `90d`, `180d`, `365d`) or `from` / `to`, optional `channel`.

## Frontend routes

| Route | Page |
|---|---|
| `/login`, `/register` | Auth (public) |
| `/` | Overview |
| `/feedback` | Feedback Explorer |
| `/sentiment` | Sentiment Analysis |
| `/topics` | Topic Analysis |
| `/insights` | AI Insights |
| `/reports` | Monthly Reports |
| `/import` | Import Dataset |
| `/evaluation` | Model Evaluation |
| `/about` | Case study |
| `/settings` | Health, account, env docs |

## Folder structure

```text
ChatInsight/
├── frontend/
│   └── src/
│       ├── components/   # layout, auth, ui
│       ├── context/      # Auth + Toast
│       ├── pages/        # Overview, Explorer, Sentiment, Topics, Insights, Reports, …
│       ├── services/     # axios API client
│       └── hooks/
├── backend/
│   └── src/
│       ├── config/       # db, gemini, constants
│       ├── controllers/
│       ├── models/       # Feedback, User, Report, AnalysisJob, EvaluationSample
│       ├── routes/
│       ├── services/     # gemini, analytics, import, reports, jobs
│       ├── middleware/   # auth, upload, rate limit helpers
│       ├── data/         # seedDemo.js, sample-feedback.csv
│       └── server.js
├── docker-compose.yml
└── README.md
```

## Testing checklist

1. Sign in as admin → Overview charts load from Mongo aggregations.
2. Feedback Explorer → search/filter/paginate; open detail.
3. Import `sample-feedback.csv` → duplicates/invalid rejected; pending analysis count rises.
4. Without `GEMINI_API_KEY` → Re-analyse / Insights / Reports show `GEMINI_NOT_CONFIGURED` (no fake AI).
5. With key set → reanalyse one feedback; generate insights; generate monthly PDF.
6. Model Evaluation → benchmarks labelled as case-study; run only works with Gemini.
7. About page → case-study narrative for viva/demo.

## Deploy (Render API + Vercel frontend)

### 1. Atlas
In MongoDB Atlas → **Network Access**, allow `0.0.0.0/0` (required for cloud hosts).

### 2. Backend on Render
1. Open [Render Blueprints](https://dashboard.render.com/blueprints/new) and connect `arhamwho/ChatInsight`.
2. Use the repo `render.yaml`.
3. Set secret env vars: `MONGODB_URI`, `GEMINI_API_KEY`, and later `FRONTEND_ORIGIN` (your Vercel URL).
4. Deploy → copy the API URL (e.g. `https://chatinsight-api.onrender.com`).

### 3. Frontend on Vercel
```bash
cd frontend
npx vercel --prod
```
Set env var:
```env
VITE_API_BASE_URL=https://YOUR-RENDER-API.onrender.com/api
```
Then set Render `FRONTEND_ORIGIN` to your Vercel URL and redeploy the API if needed.

### Build locally

```bash
cd frontend && npm run build
cd backend && npm start
```

## Design notes

- Light SaaS theme, Plus Jakarta Sans, Recharts visualisations
- `DataSourceBadge` distinguishes **demo** vs **Gemini** analysis
- Loading skeletons, empty/error states, toast notifications

## License / academic use

Capstone / educational project — adapt credentials and secrets before any public deployment.