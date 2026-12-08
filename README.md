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
npm run seed           # seeds hubs (1 non-operational), 3 role accounts, and sample parcels
npm start              # runs: node server.js
```
> The Express server listens on `PORT` (default `5000`) and exposes endpoints under `/api/v1/`.

### Seeded Database Collections & Test Accounts
MongoDB database `swiftparcel` contains the three collections (`customers`, `hubs`, `parcels`):

| Role | Email | Password |
| --- | --- | --- |
| `customer` | `customer@swiftparcel.com` | `Customer@123` |
| `agent` (Agent 1 — Riya Shah) | `agent@swiftparcel.com` | `Agent@123` |
| `agent` (Agent 2 — Karan Verma) | `agent2@swiftparcel.com` | `Agent@123` |
| `admin` (Admin — Vikram Mehta) | `admin@swiftparcel.com` | `Admin@123` |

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
| After lazy loading (`React.lazy` + `Suspense`, 43 modules) | `dist/assets/index-dpD3-edn.js` (`198.96 kB`) | `62.09 kB` | `dist/assets/AgentPanel-9cvWXn_o.js` (`7.15 kB`, gzip `2.38 kB`) |

> Note: Wrapping `AgentPanel` in `React.lazy(() => import('./pages/AgentPanel.jsx'))` and `<Suspense>` splits `AgentPanel` out into its own `AgentPanel-9cvWXn_o.js` chunk so customer routes (`/`, `/book`, `/my-parcels`) do not download agent UI code until `/agent` is navigated to.

### Task 3: Richardson Maturity Model Level

**Level 2 (HTTP Verbs & Status Codes over Resource URIs)**

The API exposes distinct resource-oriented endpoints (`/api/v1/auth/...`, `/api/v1/hubs`, `/api/v1/parcels/...`) and uses standard HTTP methods (`GET`, `POST`, `PATCH`) along with semantic HTTP status codes (`200`, `201`, `400`, `401`, `403`, `404`, `409`, `500`) to represent operation outcomes. It does not embed hypermedia control links (HATEOAS) in JSON responses, so it stops at Level 2 rather than Level 3.

### Task 5: Cache Response-Time Comparison (`GET /api/v1/hubs`)

Measured against local MongoDB (`mongodb://localhost:27017/swiftparcel`) across 3 cache `MISS` requests (after cache invalidation via `PATCH /api/v1/hubs/:id`) and 3 `HIT` requests:

| Request # | `X-Cache: MISS` (ms) | `X-Cache: HIT` (ms) |
| --- | --- | --- |
| 1 | 47.98 ms | 5.26 ms |
| 2 | 3.89 ms | 2.59 ms |
| 3 | 4.10 ms | 2.09 ms |
| **Average** | **18.66 ms** | **3.31 ms** |

**Interpretation:** Cache `HIT` responses are roughly 5–6× faster on average (3.31 ms vs 18.66 ms) because `node-cache` serves the serialized hub list directly from RAM without performing a MongoDB network round-trip and query execution.

### Task 5: Multi-Instance Scaling Analysis

When running 3 SwiftParcel backend instances behind a load balancer, an in-memory `node-cache` becomes inconsistent across instances (invalidating `'hubs:all'` on Instance A leaves stale hub data cached on Instances B and C until TTL expiry), and an in-process `EventEmitter` ties background notification work to a single Node process (if an instance restarts or crashes before the 2-second job finishes, the event is lost, and scaling consumers independently is impossible). To preserve stateless service design—where any instance can handle any request identically without holding local state—replace `node-cache` with an external distributed cache such as **Redis** (so cache reads and invalidations are shared across all instances), and replace the in-process `EventEmitter` with a durable message broker / job queue such as **BullMQ (Redis)**, **RabbitMQ**, or **Kafka** processed by dedicated worker services.
