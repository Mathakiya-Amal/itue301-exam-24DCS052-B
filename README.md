# SwiftParcel Courier Booking & Tracking System

ITUE301 · Open-Book Practical Examination (Set A) · CSPIT, CHARUSAT

## Project Structure

- `/frontend` — React + Vite client application
- `/backend` — Express.js + Mongoose REST API (upcoming)

## Setup & Run Instructions

### 1. MongoDB Setup
Ensure MongoDB is running locally on `mongodb://localhost:27017/` (e.g., via MongoDB Compass or the `mongod` service).

### 2. Backend Setup
```bash
cd backend
cp .env.example .env   # configure MONGO_URI, JWT_SECRET, PORT
npm install
npm run seed           # seeds 3 hubs (including 1 non-operational hub)
npm start              # runs: node server.js
```
> The Express server listens on `PORT` (default `5000`) and exposes endpoints under `/api/v1/`.

### 3. Frontend Setup
```bash
cd frontend
cp .env.example .env   # sets VITE_API_URL=http://localhost:5000/api/v1
npm install
npm run dev
```

## Measurements & Analysis

### Task 2: Lazy Loading Bundle Size Comparison (`npm run build`)

| Build State | Main JS Bundle | Gzip Size | Separate `AgentPanel` Chunk |
| --- | --- | --- | --- |
| Before lazy loading (Task 1 eager import, 40 modules) | `dist/assets/index-CO4eVAya.js` (`174.55 kB`) | `56.70 kB` | None (bundled in main chunk) |
| After lazy loading (`React.lazy` + `Suspense` + API client, 42 modules) | `dist/assets/index-DzfXmnXR.js` (`179.26 kB`) | `58.32 kB` | `dist/assets/AgentPanel-CMuWi671.js` (`0.62 kB`, gzip `0.37 kB`) |

> Note: Wrapping `AgentPanel` in `React.lazy(() => import('./pages/AgentPanel.jsx'))` and `<Suspense>` splits `AgentPanel` out into its own `AgentPanel-CMuWi671.js` chunk so customer routes (`/`, `/book`, `/my-parcels`) do not download agent UI code until `/agent` is navigated to.

### Task 3: Richardson Maturity Model Level

**Level 2 (HTTP Verbs & Status Codes over Resource URIs)**

The API exposes distinct resource-oriented endpoints (`/api/v1/auth/...`, `/api/v1/hubs`, `/api/v1/parcels/...`) and uses standard HTTP methods (`GET`, `POST`, `PATCH`) along with semantic HTTP status codes (`200`, `201`, `400`, `401`, `403`, `404`, `409`, `500`) to represent operation outcomes. It does not embed hypermedia control links (HATEOAS) in JSON responses, so it stops at Level 2 rather than Level 3.

- Cache response-time table (Task 5): *Pending*
- Scaling analysis (Task 5): *Pending*
