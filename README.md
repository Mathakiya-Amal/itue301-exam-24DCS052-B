# SwiftParcel Courier Booking & Tracking System

ITUE301 · Open-Book Practical Examination (Set A) · CSPIT, CHARUSAT

## Project Structure

- `/frontend` — React + Vite client application
- `/backend` — Express.js + Mongoose REST API (upcoming)

## Setup & Run Instructions

### 1. MongoDB Setup
Ensure MongoDB is running locally on `mongodb://localhost:27017/`.

### 2. Backend Setup
> To be added in Task 3–5.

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

- Richardson Maturity Model level (Task 3): *Pending*
- Cache response-time table (Task 5): *Pending*
- Scaling analysis (Task 5): *Pending*
