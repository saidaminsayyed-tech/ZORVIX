# ZORVIX — AI-Powered Learning & Career Development Platform

**Tagline:** *Discover Your Interest. Develop Your Skills. Build Your Future.*

## Architecture

- **Frontend (`frontend/`)**: React 18, TypeScript, Vite, Tailwind CSS, React Router DOM, Framer Motion, Recharts, Axios, React Hook Form + Zod, Lucide React, i18next (UZB default, RUS, ENG), jsPDF.
- **Backend (`backend/`)**: NestJS, TypeScript, MongoDB + Mongoose, JWT Access/Refresh Auth, Google OAuth 2.0, Swagger (`/api/docs`), Socket.IO (`/ws`), OpenAI API (Chat, Whisper STT, TTS) with structured development mocks, Cloudinary with local storage fallback, Redis with in-memory fallback.

## Quick Start

### 1. Environment Variables
Copy `.env.example` to `.env` in both `backend/` and `frontend/`:
```bash
cp backend/.env.example backend/.env
cp frontend/.env.example frontend/.env
```
Set `MONGODB_URI`, `JWT_ACCESS_SECRET`, `JWT_REFRESH_SECRET`, and optionally `OPENAI_API_KEY`, `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `CLOUDINARY_*`, `REDIS_URL`, and `ADMIN_EMAIL` / `ADMIN_PASSWORD`.

### 2. Install & Run
```bash
# Backend
cd backend
npm install
npm run start:dev

# Frontend (in another terminal)
cd frontend
npm install
npm run dev
```

### 3. Build & Test
```bash
# Backend build & integration tests
cd backend
npm run build
npm test

# Frontend TypeScript & Vite production build
cd frontend
npm run build
```

## Deploy on Vercel

The root `vercel.json` configures separate `backend` (NestJS) and `frontend` (Vite) services. The frontend calls the backend through the same deployment origin at `/api`; Vite proxies this path to the local backend during development.

Configure the backend environment variables in Vercel before deploying:

- Backend: `MONGODB_URI`, `JWT_ACCESS_SECRET`, and `JWT_REFRESH_SECRET`. If Google OAuth is enabled, set `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET`; the app derives callback and frontend URLs from Vercel's production domain when `GOOGLE_CALLBACK_URL` and `FRONTEND_URL` are unset. Enable Vercel system environment variables and register `https://<your-vercel-domain>/api/auth/google/callback` with Google.
- Backend features: `OPENAI_API_KEY` as needed, and `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, and `CLOUDINARY_API_SECRET` for persistent avatar/project uploads. The local uploads fallback is not persistent deployment storage.
- Frontend: `VITE_API_URL=/api`.

The deployment uses same-origin API requests, so the browser does not need a service binding. No server-to-server calls between the frontend and backend services were found.
