# NoiseWatch Backend (Phase 1)

Express + MongoDB API scaffold for the existing NoiseWatch React frontend.

## Requirements
- Node.js 20+
- MongoDB local service or MongoDB Atlas database

## Setup
1. Open a terminal in the `backend` folder.
2. Run `npm install`.
3. Copy `.env.example` to `.env`.
4. Set `MONGODB_URI`, a long random `JWT_SECRET`, and `CLIENT_ORIGIN` in `.env`.
5. Run `npm run dev`.
6. Open `http://localhost:5000/api/health`.

## API routes
- `GET /api/health` — health check
- `POST /api/auth/register` — create a user
- `POST /api/auth/login` — login and receive JWT
- `GET /api/auth/me` — current authenticated user
- `/api/locations` — GET, POST; `/:id` PATCH, DELETE
- `/api/devices` — GET, POST; `/:id` PATCH, DELETE
- `/api/readings` — GET, POST
- `/api/alerts` — GET; `/:id/read` PATCH; `/read-all` PATCH
- `GET /api/dashboard/summary` — summary counts

Protected routes require `Authorization: Bearer <token>`.

## Measurement note
Browser microphone readings are uncalibrated relative estimates. The API stores the unit as `relative-estimate` by default; it does not certify dB SPL or dB(A). IoT ingestion and Socket.IO are not implemented in this phase.
